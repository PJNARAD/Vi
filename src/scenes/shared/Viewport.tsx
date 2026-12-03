/**
 * Shared 3D viewport: renderer selection (WebGPU → WebGL2 fallback), camera rig, axes, lights,
 * diagnostics, screenshot registration, context-loss recovery and graceful unsupported states.
 */
import { Component, type ReactNode, Suspense, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { AlertTriangle, Loader2, RotateCcw } from 'lucide-react';
import { useSettingsStore, qualityProfile } from '../../store/useSettingsStore';
import { useRuntimeStore } from '../../store/useRuntimeStore';
import { CameraRig } from './CameraRig';
import { Axes, type AxesConfig } from './Axes';
import { type AxisMapping, type Bounds, type CameraPreset, type V3, defaultPresets, mappingRotation, worldToMath } from './mapping';
import { createRenderer, runCapabilityCheck, shouldUseWebGPU } from './renderer';
import { registerCapture } from './capture';
import { useRoute } from '../../app/routes';
import { AxisGizmo, type GizmoHandle } from './AxisGizmo';
import { AXIS_COLORS } from './colors';

export interface ViewportProps {
  /** Device clipping currently uses the WebGL material clipping path; other modules stay automatic. */
  rendererMode?: 'auto' | 'webgl';
  mapping: AxisMapping;
  bounds: Bounds;
  presets?: CameraPreset[];
  axes?: AxesConfig | null;
  follow?: (() => V3 | null) | null;
  children?: ReactNode;
  /** HTML overlays positioned over the canvas */
  overlay?: ReactNode;
  ariaLabel: string;
  /** label shown in the corner (e.g. for side-by-side comparison) */
  badge?: string;
  onPointerMissed?: () => void;
  /** primary viewports report diagnostics and drive adaptive quality */
  primary?: boolean;
  gizmoLabels?: { x?: string; y?: string; z?: string };
}

class CanvasBoundary extends Component<{ children: ReactNode; onError: (e: Error) => void; fallback: (e: Error) => ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error) {
    this.props.onError(error);
  }
  render() {
    return this.state.error ? this.props.fallback(this.state.error) : this.props.children;
  }
}

/** Reports frame statistics and adapts pixel ratio when the device struggles. */
function DiagnosticsProbe({ primary }: { primary: boolean }) {
  const gl = useThree((s) => s.gl);
  const viewportDpr = useThree((s) => s.viewport.dpr);
  const scene = useThree((s) => s.scene);
  const acc = useRef({ frames: 0, t0: performance.now(), slow: 0, fast: 0 });
  useFrame(() => {
    if (!primary) return;
    const a = acc.current;
    a.frames++;
    const now = performance.now();
    const elapsed = now - a.t0;
    if (elapsed < 600) return;
    const fps = (a.frames * 1000) / elapsed;
    a.frames = 0;
    a.t0 = now;
    const info = (gl as unknown as { info: { render: { triangles: number; calls: number; points: number; lines: number }; memory: { geometries: number; textures: number } } }).info;
    const rt = useRuntimeStore.getState();
    rt.setDiagnostics({
      fps,
      frameMs: 1000 / Math.max(fps, 1e-3),
      triangles: info?.render?.triangles ?? 0,
      points: info?.render?.points ?? 0,
      lines: info?.render?.lines ?? 0,
      calls: info?.render?.calls ?? 0,
      geometries: info?.memory?.geometries ?? 0,
      textures: info?.memory?.textures ?? 0,
      dpr: viewportDpr,
      vertices: countVertices(scene),
      width: gl.domElement.width,
      height: gl.domElement.height,
      scene: useRoute.getState().module,
      at: Date.now(),
    });
    // Adaptive quality (only in "auto" mode)
    if (useSettingsStore.getState().quality !== 'auto' || document.hidden) return;
    if (fps < 32) {
      a.slow++;
      a.fast = 0;
    } else if (fps > 56) {
      a.fast++;
      a.slow = 0;
    } else {
      a.slow = 0;
      a.fast = 0;
    }
    const maxDpr = Math.min(2, window.devicePixelRatio || 1);
    const cur = rt.adaptiveDpr ?? maxDpr;
    if (a.slow >= 3) {
      a.slow = 0;
      if (cur > 1) rt.setAdaptive({ adaptiveDpr: Math.max(1, cur - 0.5) });
      else if (rt.adaptiveScale > 0.6) rt.setAdaptive({ adaptiveScale: 0.6 });
    } else if (a.fast >= 8) {
      a.fast = 0;
      if (rt.adaptiveScale < 1) rt.setAdaptive({ adaptiveScale: 1 });
      else if (cur < maxDpr) rt.setAdaptive({ adaptiveDpr: Math.min(maxDpr, cur + 0.5) });
    }
  });
  return null;
}

/** Registers a screenshot function and context-loss listeners for this canvas. */
function CanvasServices({ id, onContextLost }: { id: string; onContextLost: () => void }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const getCamera = useThree((s) => s.get);
  useEffect(() => {
    const unregister = registerCapture(id, async () => {
      const cam = getCamera().camera;
      const r = gl as unknown as { renderAsync?: (s: THREE.Scene, c: THREE.Camera) => Promise<void>; render: (s: THREE.Scene, c: THREE.Camera) => void; backend?: { isWebGPUBackend?: boolean } };
      if (r.backend?.isWebGPUBackend) return captureWebGPU(gl as unknown as WebGPULike, scene, cam);
      if (typeof r.renderAsync === 'function') await r.renderAsync(scene, cam);
      else r.render(scene, cam);
      const src = gl.domElement as HTMLCanvasElement;
      // copy synchronously right after rendering so the drawing buffer is still valid
      const copy = document.createElement('canvas');
      copy.width = src.width;
      copy.height = src.height;
      copy.getContext('2d')?.drawImage(src, 0, 0);
      return copy;
    });
    const el = gl.domElement as HTMLCanvasElement;
    const lost = (e: Event) => {
      e.preventDefault();
      useRuntimeStore.getState().logRenderError('Rendering context was lost.');
      onContextLost();
    };
    el.addEventListener('webglcontextlost', lost);
    return () => {
      unregister();
      el.removeEventListener('webglcontextlost', lost);
    };
  }, [gl, scene, getCamera, id, onContextLost]);
  return null;
}

export function Viewport({ mapping, bounds, presets, axes, follow, children, overlay, ariaLabel, badge, onPointerMissed, primary = true, gizmoLabels, rendererMode = 'auto' }: ViewportProps) {
  const id = useId();
  const rendererPreference = useSettingsStore((s) => s.rendererPreference);
  const quality = useSettingsStore((s) => s.quality);
  const showGizmo = useSettingsStore((s) => s.showGizmo);
  const diagnostics = useSettingsStore((s) => s.diagnostics);
  const status = useRuntimeStore((s) => s.renderer);
  const adaptiveDpr = useRuntimeStore((s) => s.adaptiveDpr);
  const [attempt, setAttempt] = useState(0);
  const [lost, setLost] = useState(false);
  const gizmo = useRef<GizmoHandle>(null);

  useEffect(() => {
    void runCapabilityCheck();
  }, []);

  const profile = qualityProfile(quality === 'auto' ? 'high' : quality);
  const dpr: number | [number, number] = quality === 'auto' && adaptiveDpr ? adaptiveDpr : profile.dpr;
  const useWebGPU = rendererMode !== 'webgl' && status.checked && shouldUseWebGPU(rendererPreference);
  const allPresets = useMemo(() => presets ?? defaultPresets(mapping), [presets, mapping]);

  const glFactory = useCallback(
    (defaults: { canvas: HTMLCanvasElement | OffscreenCanvas }) => createRenderer({ canvas: defaults.canvas, antialias: profile.antialias, useWebGPU }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [useWebGPU, profile.antialias, attempt],
  );

  const onCameraFrame = useCallback((cam: THREE.Camera) => gizmo.current?.update(cam, mapping), [mapping]);
  const onContextLost = useCallback(() => setLost(true), []);

  if (!status.checked) {
    return (
      <div className="viewport viewport--state" role="status">
        <Loader2 className="spin" size={22} aria-hidden />
        <span>Detecting rendering capabilities…</span>
      </div>
    );
  }
  if (!status.webgl2Available && !status.webgpuAvailable) {
    return (
      <div className="viewport viewport--state" role="alert">
        <AlertTriangle size={22} aria-hidden />
        <strong>3D rendering is unavailable in this browser.</strong>
        <span>Neither WebGPU nor WebGL2 could be initialised (hardware acceleration may be disabled). All formulas, controls and numeric readouts still work.</span>
      </div>
    );
  }

  const key = `${useWebGPU ? 'gpu' : 'gl'}-${attempt}-${profile.antialias}`;

  return (
    <div className="viewport" aria-label={ariaLabel} role="img">
      <CanvasBoundary
        key={key}
        onError={(e) => {
          useRuntimeStore.getState().logRenderError(e.message);
          if (useWebGPU) {
            useRuntimeStore.getState().setRenderer({ forceWebGL: true });
            setAttempt((a) => a + 1);
          }
        }}
        fallback={(e) => (
          <div className="viewport--state" role="alert">
            <AlertTriangle size={22} aria-hidden />
            <strong>The 3D view hit a rendering error.</strong>
            <code className="error-detail">{e.message}</code>
            <button className="btn" onClick={() => setAttempt((a) => a + 1)}>
              <RotateCcw size={14} aria-hidden /> Retry
            </button>
          </div>
        )}
      >
        <Canvas
          className="viewport__canvas"
          gl={glFactory as never}
          dpr={dpr}
          flat
          frameloop="always"
          onPointerMissed={onPointerMissed}
          onCreated={({ gl }) => {
            // Reveal the shared CSS backdrop without drawing dots over the geometry.
            gl.setClearColor(new THREE.Color('#060A0D'), 0);
          }}
        >
          <Suspense fallback={null}>
            <CanvasServices id={id} onContextLost={onContextLost} />
            <DiagnosticsProbe primary={primary} />
            <CameraRig mapping={mapping} bounds={bounds} presets={allPresets} follow={follow} onFrame={showGizmo ? onCameraFrame : undefined} />
            <ambientLight intensity={0.55} />
            <directionalLight position={[6, 10, 8]} intensity={1.6} />
            <directionalLight position={[-8, -4, -6]} intensity={0.5} />
            <group rotation={mappingRotation(mapping)}>
              {axes && <Axes {...axes} />}
              {children}
            </group>
          </Suspense>
        </Canvas>
      </CanvasBoundary>
      {badge && <div className="viewport__badge">{badge}</div>}
      {showGizmo && <AxisGizmo ref={gizmo} labels={gizmoLabels} />}
      {overlay}
      {diagnostics && primary && <DiagnosticsOverlay />}
      {lost && (
        <div className="viewport--state viewport__lost" role="alert">
          <AlertTriangle size={22} aria-hidden />
          <strong>The graphics context was lost.</strong>
          <span>This can happen when the GPU is reset or too many tabs use 3D graphics.</span>
          <button
            className="btn"
            onClick={() => {
              setLost(false);
              setAttempt((a) => a + 1);
            }}
          >
            <RotateCcw size={14} aria-hidden /> Restore view
          </button>
        </div>
      )}
    </div>
  );
}

function DiagnosticsOverlay() {
  const d = useRuntimeStore((s) => s.diagnostics);
  const active = useRuntimeStore((s) => s.renderer.active);
  const scale = useRuntimeStore((s) => s.adaptiveScale);
  return (
    <div className="viewport__diag" aria-live="off">
      <div>{active}</div>
      <div>
        {d.fps.toFixed(0)} fps · {d.frameMs.toFixed(1)} ms
      </div>
      <div>
        {d.vertices.toLocaleString()} verts · {d.triangles.toLocaleString()} tris · {d.calls} calls
      </div>
      <div>
        {d.width}×{d.height}px
      </div>
      <div>
        {d.geometries} geo · {d.textures} tex · dpr {d.dpr.toFixed(2)} · samples ×{scale}
      </div>
    </div>
  );
}

/** Convert an R3F event's world point to math coordinates for this viewport's mapping. */
export function eventToMath(mapping: AxisMapping, p: THREE.Vector3): V3 {
  return worldToMath(mapping, [p.x, p.y, p.z]);
}

export { AXIS_COLORS };

/** Vertices of visible geometry (counted once per object; instanced meshes multiply by instance count). */
function countVertices(root: THREE.Object3D): number {
  let n = 0;
  root.traverseVisible((o) => {
    const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
    const pos = g?.attributes?.position;
    if (!pos) return;
    const inst = (o as THREE.InstancedMesh).isInstancedMesh ? (o as THREE.InstancedMesh).count : 1;
    const drawn = g.drawRange && Number.isFinite(g.drawRange.count) ? Math.min(pos.count, g.drawRange.count) : pos.count;
    n += drawn * inst;
  });
  return n;
}

interface WebGPULike {
  domElement: HTMLCanvasElement;
  getRenderTarget: () => THREE.RenderTarget | null;
  setRenderTarget: (rt: THREE.RenderTarget | null) => void;
  renderAsync: (s: THREE.Scene, c: THREE.Camera) => Promise<void>;
  readRenderTargetPixelsAsync: (rt: THREE.RenderTarget, x: number, y: number, w: number, h: number) => Promise<ArrayLike<number>>;
}

const toSrgb8 = (v: number) => {
  const c = v / 255;
  const s = c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  return Math.max(0, Math.min(255, Math.round(s * 255)));
};

/**
 * WebGPU canvases cannot be reliably copied with drawImage after presentation, so the scene is
 * re-rendered into an offscreen render target and read back. Render targets hold linear colour;
 * the viewport is rendered "flat" (no tone mapping), so a plain linear → sRGB encode reproduces
 * what is on screen.
 */
async function captureWebGPU(r: WebGPULike, scene: THREE.Scene, cam: THREE.Camera): Promise<HTMLCanvasElement> {
  const w = r.domElement.width;
  const h = r.domElement.height;
  const rt = new THREE.RenderTarget(w, h, { samples: 4 });
  const prev = r.getRenderTarget();
  try {
    r.setRenderTarget(rt);
    await r.renderAsync(scene, cam);
    const px = await r.readRenderTargetPixelsAsync(rt, 0, 0, w, h);
    const lut = new Uint8ClampedArray(256);
    for (let i = 0; i < 256; i++) lut[i] = toSrgb8(i);
    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const ctx = out.getContext('2d');
    if (!ctx) throw new Error('2D canvas unavailable');
    const img = ctx.createImageData(w, h);
    // WebGPU texture rows may be padded to 256 bytes; derive the stride from the returned length
    const stride = Math.round(px.length / h);
    for (let y = 0; y < h; y++) {
      // WebGPU render targets are top-down, matching canvas rows
      const src = y * stride;
      const dst = y * w * 4;
      for (let x = 0; x < w; x++) {
        const i = src + x * 4, o = dst + x * 4;
        img.data[o] = lut[px[i] as number];
        img.data[o + 1] = lut[px[i + 1] as number];
        img.data[o + 2] = lut[px[i + 2] as number];
        img.data[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return out;
  } finally {
    r.setRenderTarget(prev);
    rt.dispose();
  }
}
