/**
 * Renderer capability detection and creation.
 * Preference order (setting "auto"): WebGPU when an adapter AND device can actually be obtained,
 * otherwise WebGL2. WebGPU is never reported as active unless WebGPURenderer initialised with its
 * WebGPU backend.
 */
import * as THREE from 'three';
import { useRuntimeStore } from '../../store/useRuntimeStore';
import type { RendererPreference } from '../../store/useSettingsStore';

let webgpuProbe: Promise<{ available: boolean; reason: string }> | null = null;

export function detectWebGL2(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    const ok = !!gl;
    (gl as WebGL2RenderingContext | null)?.getExtension('WEBGL_lose_context')?.loseContext();
    return ok;
  } catch {
    return false;
  }
}

export function detectWebGPU(): Promise<{ available: boolean; reason: string }> {
  if (webgpuProbe) return webgpuProbe;
  webgpuProbe = (async () => {
    const gpu = (navigator as Navigator & { gpu?: { requestAdapter: () => Promise<unknown> } }).gpu;
    if (!gpu) return { available: false, reason: 'navigator.gpu is not exposed by this browser' };
    try {
      const adapter = (await Promise.race([gpu.requestAdapter(), new Promise((r) => setTimeout(() => r('timeout'), 2500))])) as
        | { requestDevice: () => Promise<{ destroy: () => void }> }
        | null
        | 'timeout';
      if (adapter === 'timeout') return { available: false, reason: 'WebGPU adapter request timed out' };
      if (!adapter) return { available: false, reason: 'No WebGPU adapter available (GPU blocklisted or unsupported)' };
      const device = await adapter.requestDevice();
      device.destroy();
      return { available: true, reason: 'WebGPU adapter and device obtained' };
    } catch (err) {
      return { available: false, reason: `WebGPU probe failed: ${(err as Error).message ?? String(err)}` };
    }
  })();
  return webgpuProbe;
}

export async function runCapabilityCheck() {
  const store = useRuntimeStore.getState();
  if (store.renderer.checked) return;
  const webgl2Available = detectWebGL2();
  const gpu = await detectWebGPU();
  store.setRenderer({ checked: true, webgl2Available, webgpuAvailable: gpu.available, webgpuReason: gpu.reason });
}

export function shouldUseWebGPU(pref: RendererPreference): boolean {
  const r = useRuntimeStore.getState().renderer;
  if (r.forceWebGL || pref === 'webgl') return false;
  return r.webgpuAvailable;
}

interface CreateOptions {
  canvas: HTMLCanvasElement | OffscreenCanvas;
  antialias: boolean;
  useWebGPU: boolean;
}

export async function createRenderer({ canvas, antialias, useWebGPU }: CreateOptions): Promise<THREE.WebGLRenderer> {
  const store = useRuntimeStore.getState();
  if (useWebGPU) {
    try {
      const mod = await import('three/webgpu');
      const renderer = new mod.WebGPURenderer({ canvas: canvas as HTMLCanvasElement, antialias, alpha: false });
      await renderer.init();
      const backend = (renderer as unknown as { backend?: { isWebGPUBackend?: boolean; device?: { lost?: Promise<{ reason?: string; message?: string }> } } }).backend;
      store.setRenderer({ active: backend?.isWebGPUBackend ? 'WebGPU' : 'WebGL2 (WebGPURenderer fallback backend)', lastError: null });
      if (backend?.isWebGPUBackend) watchWebGPUHealth(backend.device?.lost);
      return renderer as unknown as THREE.WebGLRenderer;
    } catch (err) {
      const msg = `WebGPU initialisation failed, falling back to WebGL2: ${(err as Error).message ?? String(err)}`;
      store.setRenderer({ lastError: msg, forceWebGL: true });
      store.logRenderError(msg);
      // The canvas may already hold a WebGPU context; signal the viewport to remount with WebGL2.
      throw new Error(msg);
    }
  }
  const renderer = new THREE.WebGLRenderer({ canvas: canvas as HTMLCanvasElement, antialias, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  store.setRenderer({ active: 'WebGL2' });
  return renderer;
}

let healthInstalled = false;

/** Switch every viewport to WebGL2 after a WebGPU device loss / instance failure. */
function failOverToWebGL(reason: string) {
  const store = useRuntimeStore.getState();
  if (store.renderer.forceWebGL) return;
  const msg = `WebGPU device lost — switched to WebGL2: ${reason}`;
  store.setRenderer({ forceWebGL: true, lastError: msg });
  store.logRenderError(msg);
}

/**
 * A WebGPU device can be lost at any time (driver reset, GPU process crash, tab backgrounding on some
 * platforms). Viewports remount with WebGL2 when that happens instead of leaving a frozen canvas.
 * Deliberate destruction (viewport unmount → renderer.dispose) reports reason "destroyed" and is ignored.
 */
function watchWebGPUHealth(lost: Promise<{ reason?: string; message?: string }> | undefined) {
  lost?.then((info) => {
    if (info?.reason === 'destroyed') return;
    failOverToWebGL(info?.message || info?.reason || 'unknown reason');
  });
  if (healthInstalled || typeof window === 'undefined') return;
  healthInstalled = true;
  // Errors from a dead WebGPU instance surface as unhandled rejections inside three's backend.
  const GPU_FAILURE = /Instance dropped|external Instance reference|GPUDevice|GPUBuffer|popErrorScope/;
  const onRejection = (e: PromiseRejectionEvent) => {
    const m = String((e.reason as Error)?.message ?? e.reason ?? '');
    if (!GPU_FAILURE.test(m) || useRuntimeStore.getState().renderer.active !== 'WebGPU') return;
    e.preventDefault();
    failOverToWebGL(m);
  };
  const onError = (e: ErrorEvent) => {
    const m = String(e.message ?? '');
    if (!GPU_FAILURE.test(m) || useRuntimeStore.getState().renderer.active !== 'WebGPU') return;
    e.preventDefault();
    failOverToWebGL(m);
  };
  window.addEventListener('unhandledrejection', onRejection);
  window.addEventListener('error', onError);
}
