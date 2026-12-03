import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import {
  BufferGeometry,
  CatmullRomCurve3,
  DoubleSide,
  LineBasicMaterial,
  Mesh as ThreeMesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import type { DataTexture, Group, Mesh, Plane } from 'three';

const DEFAULT_RAYCAST = ThreeMesh.prototype.raycast;
const NOOP_RAYCAST = () => {};
const CORTICAL_LAYER_IDS = ['frontal', 'parietal', 'temporal', 'occipital', 'cingulate', 'insula'] as const;
import { layers, structureById, structures } from '../../data/brain/structures';
import { networkById } from '../../data/brain/networks';
import {
  buildVolumeSliceTexture,
  centroidFor,
  intersectsSlice,
  loadBrainAsset,
  loadReferenceVolume,
  sampleVolumeAtWorld,
  slicePlane,
  type BrainAsset,
  type BrainLoadProgress,
  type ReferenceVolume,
} from '../../services/brain/brainModelLoader';
import { structureAppearance, useBrainStore } from '../../services/brain/brainSelectionService';
import { useRuntimeStore } from '../../store/useRuntimeStore';
import { prefersReducedMotion, qualityProfile, useSettingsStore } from '../../store/useSettingsStore';
import type { BrainStructure } from '../../types/brain';
import { BrainCamera } from './BrainCamera';

function anatomicalBaseColor(s: BrainStructure): string {
  const id = s.id;
  if (s.systemId === 'cortex') {
    return layers.find(l => l.id === s.layerId)!.color;
  }
  if (s.systemId === 'subcortex') {
    if (id.includes('thalamus')) return '#d89b6c';
    if (id.includes('caudate')) return '#7ebd9a';
    if (id.includes('putamen')) return '#cf8392';
    if (id.includes('pallidum')) return '#8f95cc';
    if (id.includes('hippocampus')) return '#d9b968';
    if (id.includes('amygdala')) return '#6dbfb8';
    if (id.includes('accumbens')) return '#df9e6e';
    if (id.includes('hypothalamus') || id.includes('mammillary')) return '#c9856e';
    if (id.includes('substantia-nigra')) return '#7a7488';
    if (id.includes('red-nucleus')) return '#c9716b';
    if (id.includes('subthalamic')) return '#b593c9';
    if (id.includes('habenula')) return '#d2a87c';
    if (id.includes('optic-chiasm')) return '#dfd2a5';
  }
  if (s.systemId === 'ventricles') {
    return id.includes('choroid') ? '#8ccbe6' : '#4fa8d6';
  }
  if (s.systemId === 'brainstem') {
    if (id === 'bs-midbrain') return '#c8ae96';
    if (id === 'bs-pons') return '#bfa38b';
    return '#b59780';
  }
  if (s.systemId === 'cerebellum') {
    if (id.includes('deep-nuclei')) return '#d4a373';
    if (id.includes('white-matter')) return '#cfc3b2';
    if (id.includes('flocculonodular')) return '#bfa37a';
    if (id.includes('vermis')) return '#b89c84';
    if (id.includes('anterior')) return '#ad947f';
    return '#9f8773';
  }
  if (s.systemId === 'pathways') {
    if (id.includes('wm-cc-') || id.includes('forceps') || id.includes('commissure')) return '#dcc68a';
    if (id.includes('corticospinal') || id.includes('radiation') || id === 'wm-mcp') return '#7da7d9';
    return '#7cc29e';
  }
  return layers.find(l => l.id === s.layerId)?.color ?? '#b8a098';
}

function anatomicalRoughness(s: BrainStructure): number {
  if (s.systemId === 'ventricles') return 0.35;
  if (s.systemId === 'pathways') return 0.52;
  if (s.systemId === 'subcortex') return 0.62;
  return 0.82;
}

class BrainRenderBoundary extends Component<{ children: ReactNode; retry(): void }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(error: Error) {
    return { error: error.message };
  }
  render() {
    return this.state.error ? (
      <div className="brain-state" role="alert">
        <strong>3D view unavailable</strong>
        <p>{this.state.error}</p>
        <button className="btn" onClick={this.props.retry}>
          Retry renderer
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}

function RendererLifecycle({ onLost }: { onLost(): void }) {
  const gl = useThree(s => s.gl);
  useEffect(() => {
    useRuntimeStore.getState().setRenderer({ active: 'WebGL2' });
    const canvas = gl.domElement;
    const lost = (event: Event) => {
      event.preventDefault();
      onLost();
    };
    canvas.addEventListener('webglcontextlost', lost);
    return () => canvas.removeEventListener('webglcontextlost', lost);
  }, [gl, onLost]);
  return null;
}

function Parcel({
  structure,
  mesh,
  plane,
  onHover,
}: {
  structure: BrainStructure;
  mesh: Mesh<BufferGeometry>;
  plane: Plane | null;
  onHover(text: string | null): void;
}) {
  const state = useBrainStore();
  const id = structure.id;
  const appearance = structureAppearance(id, state);
  const [hovered, setHovered] = useState(false);
  const baseColor = useMemo(() => anatomicalBaseColor(structure), [structure]);
  const roughness = useMemo(() => anatomicalRoughness(structure), [structure]);
  const material = useMemo(
    () => new MeshStandardMaterial({ roughness, metalness: structure.systemId === 'ventricles' ? 0.08 : 0, side: DoubleSide }),
    [roughness, structure.systemId],
  );
  useEffect(() => () => material.dispose(), [material]);

  material.color.set(
    appearance.selected
      ? '#ffd166'
      : appearance.highlighted
        ? '#50d9d4'
        : appearance.secondaryHighlighted
          ? '#f4978e'
          : hovered
            ? '#ead4c8'
            : baseColor,
  );
  material.emissive.set(
    appearance.selected
      ? '#5e3c10'
      : appearance.highlighted
        ? '#084b50'
        : appearance.secondaryHighlighted
          ? '#521b24'
          : '#000000',
  );
  material.emissiveIntensity = appearance.selected || appearance.highlighted || appearance.secondaryHighlighted ? 0.32 : 0.18;
  material.opacity = appearance.opacity;
  const transparent = appearance.opacity < 0.99;
  if (material.transparent !== transparent || !!material.clippingPlanes?.length !== !!plane) material.needsUpdate = true;
  material.transparent = transparent;
  // Render translucent shells without depthWrite so internal subcortical nuclei, ventricles, and tracts shine cleanly inside peeled cortex
  material.depthWrite = !transparent;
  material.clippingPlanes = plane ? [plane] : [];
  const renderOrder = transparent ? (structure.systemId === 'cortex' ? 3 : 2) : 1;

  const intactOpaqueShell =
    !state.isolated &&
    !plane &&
    !state.dimSurroundings &&
    CORTICAL_LAYER_IDS.every(lid => !state.layerHidden[lid] && (state.layerOpacity[lid] ?? 1) >= 0.99);

  const meshVisible =
    appearance.visible &&
    !(
      structure.systemId === 'pathways' &&
      intactOpaqueShell &&
      !appearance.selected &&
      !appearance.highlighted &&
      !appearance.secondaryHighlighted
    );

  const validHit = (event: ThreeEvent<PointerEvent | MouseEvent>) => {
    if (!meshVisible) return false;
    // When cortex is peeled translucent (< 0.45), let clicks pass right through to visible deep nuclei & pathways underneath if another hit exists!
    if (structure.systemId === 'cortex' && appearance.opacity < 0.42 && event.intersections.length > 1) {
      const deeperHit = event.intersections.find(hit => {
        const hitId = hit.object.userData?.structureId as string | undefined;
        if (!hitId || hitId === id) return false;
        const hitStruct = structureById[hitId];
        if (!hitStruct || hitStruct.systemId === 'cortex') return false;
        const hitApp = structureAppearance(hitId, state);
        return hitApp.visible && (!plane || plane.distanceToPoint(hit.point) >= 0);
      });
      if (deeperHit) return false;
    }
    return !plane || plane.distanceToPoint(event.point) >= 0;
  };

  return (
    <mesh
      name={id}
      renderOrder={renderOrder}
      userData={{ structureId: id }}
      geometry={mesh.geometry}
      material={material}
      raycast={meshVisible ? DEFAULT_RAYCAST : NOOP_RAYCAST}
      dispose={null}
      visible={meshVisible}
      onClick={event => {
        if (!validHit(event)) return;
        event.stopPropagation();
        state.selectStructure(id, state.multi || event.shiftKey || event.ctrlKey || event.metaKey);
      }}
      onPointerMove={event => {
        if (!validHit(event)) {
          if (hovered) setHovered(false);
          return;
        }
        event.stopPropagation();
        if (!hovered) setHovered(true);
        onHover(structure.name);
      }}
      onPointerOut={() => {
        if (hovered) {
          setHovered(false);
          onHover(null);
        }
      }}
    />
  );
}

function PathwayPulses() {
  const selected = useBrainStore(s => s.selected);
  const highlighted = useBrainStore(s => s.highlighted);
  const networkId = useBrainStore(s => s.networkId);
  const animate = useBrainStore(s => s.animatePathways);
  const layerHidden = useBrainStore(s => s.layerHidden);

  const activePathwayCurves = useMemo(() => {
    if (!animate || layerHidden.pathways) return [];
    const activeSet = new Set<string>();
    for (const id of [...selected, ...highlighted]) {
      if (structureById[id]?.systemId === 'pathways') activeSet.add(id);
    }
    if (networkId && networkById[networkId]?.pathwayIds) {
      for (const pid of networkById[networkId].pathwayIds!) activeSet.add(pid);
    }
    return [...activeSet]
      .map(id => structureById[id])
      .filter((s): s is BrainStructure => Boolean(s?.centerline && s.centerline.length >= 4))
      .map(s => ({
        id: s.id,
        curve: new CatmullRomCurve3(s.centerline!.map(p => new Vector3(p[0], p[1], p[2]))),
      }));
  }, [selected, highlighted, networkId, animate, layerHidden.pathways]);

  const activeEdgeCurves = useMemo(() => {
    if (!animate || !networkId) return [];
    const net = networkById[networkId];
    if (!net?.edges?.length || !net.nodes?.length) return [];
    return net.edges
      .map((e, idx) => {
        const fromNode = net.nodes!.find(n => n.id === e.from);
        const toNode = net.nodes!.find(n => n.id === e.to);
        const fromId = fromNode?.structureIds[0];
        const toId = toNode?.structureIds[0];
        if (!fromId || !toId || !structureById[fromId] || !structureById[toId]) return null;
        const a = centroidFor(fromId);
        const b = centroidFor(toId);
        const mid = a.clone().add(b).multiplyScalar(0.5);
        mid.y += a.distanceTo(b) * 0.14;
        const curve = new CatmullRomCurve3([a, mid, b]);
        return {
          key: `${e.from}-${e.to}-${idx}`,
          curve,
          bidirectional: Boolean(e.bidirectional),
          kind: e.kind,
        };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, [animate, networkId]);

  const sphereGeo = useMemo(() => new SphereGeometry(0.032, 10, 10), []);
  const pulseMat = useMemo(() => new MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.95 }), []);
  const edgeMat = useMemo(() => new LineBasicMaterial({ color: '#6ee7e0', transparent: true, opacity: 0.55 }), []);
  useEffect(
    () => () => {
      sphereGeo.dispose();
      pulseMat.dispose();
      edgeMat.dispose();
    },
    [sphereGeo, pulseMat, edgeMat],
  );

  const edgeGeos = useMemo(() => {
    return activeEdgeCurves.map(item => new TubeGeometry(item.curve, 20, 0.009, 6, false));
  }, [activeEdgeCurves]);

  useEffect(() => {
    return () => {
      edgeGeos.forEach(g => g.dispose());
    };
  }, [edgeGeos]);

  const pulseGroupRef = useRef<Group>(null);
  const allPulseTracks = useMemo(() => {
    const tracks: { curve: CatmullRomCurve3; offset: number }[] = [];
    activePathwayCurves.forEach((p, idx) => {
      tracks.push({ curve: p.curve, offset: (idx * 0.27) % 1 });
      tracks.push({ curve: p.curve, offset: (idx * 0.27 + 0.5) % 1 });
    });
    activeEdgeCurves.forEach((e, idx) => {
      tracks.push({ curve: e.curve, offset: (idx * 0.19) % 1 });
    });
    return tracks;
  }, [activePathwayCurves, activeEdgeCurves]);

  useFrame(({ clock }) => {
    if (!pulseGroupRef.current || !allPulseTracks.length) return;
    const reduced = prefersReducedMotion();
    const elapsed = clock.getElapsedTime();
    const children = pulseGroupRef.current.children;
    for (let i = 0; i < allPulseTracks.length; i++) {
      const child = children[i];
      if (!child) continue;
      const track = allPulseTracks[i];
      const u = reduced ? 0.5 : (elapsed * 0.34 + track.offset) % 1;
      track.curve.getPointAt(u, child.position);
    }
  });

  if (!activePathwayCurves.length && !activeEdgeCurves.length) return null;

  return (
    <group name="brain-pathway-pulses">
      {edgeGeos.map((geo, i) => (
        <mesh key={activeEdgeCurves[i].key} geometry={geo} material={edgeMat} renderOrder={4} />
      ))}
      <group ref={pulseGroupRef}>
        {allPulseTracks.map((_, idx) => (
          <mesh key={idx} geometry={sphereGeo} material={pulseMat} renderOrder={5} />
        ))}
      </group>
    </group>
  );
}

function VolumeSlicePlane({ onHover }: { onHover(text: string | null): void }) {
  const slice = useBrainStore(s => s.slice);
  const [volume, setVolume] = useState<ReferenceVolume | null>(null);
  const [volumeError, setVolumeError] = useState('');
  const [volumeAttempt, setVolumeAttempt] = useState(0);
  const active = slice.axis !== 'none' && slice.mode !== 'cutaway';

  useEffect(() => {
    if (!active) return;
    const abort = new AbortController();
    setVolumeError('');
    loadReferenceVolume(abort.signal)
      .then(vol => {
        if (!abort.signal.aborted) setVolume(vol);
      })
      .catch(error => { if (!abort.signal.aborted) setVolumeError((error as Error).message); });
    return () => abort.abort();
  }, [active, volumeAttempt]);

  const sliceData = useMemo(() => {
    if (!active || !volume || slice.axis === 'none' || slice.mode === 'cutaway') return null;
    const built = buildVolumeSliceTexture(volume, slice.axis, slice.position, slice.mode);
    const geo = new PlaneGeometry(built.widthWorld, built.heightWorld);
    const mat = new MeshBasicMaterial({
      map: built.texture,
      transparent: true,
      opacity: 0.94,
      side: DoubleSide,
      depthWrite: false,
    });
    return { ...built, geo, mat };
  }, [active, volume, slice.axis, slice.position, slice.mode]);

  useEffect(() => {
    if (!sliceData) return;
    const tex: DataTexture = sliceData.texture;
    return () => {
      tex.dispose();
      sliceData.geo.dispose();
      sliceData.mat.dispose();
    };
  }, [sliceData]);

  if (active && !volume) return <Html center><div className="volume-loading">
    {volumeError ? <><p role="alert">MRI cross-section could not be loaded: {volumeError}</p>
      <button className="btn" onClick={() => setVolumeAttempt(n => n + 1)}>Retry MRI volume</button></> :
      <p role="status"><Loader2 className="spin" size={16} aria-hidden /> Loading reference MRI cross-section…</p>}
  </div></Html>;
  if (!sliceData || slice.axis === 'none') return null;

  const rotation: [number, number, number] =
    slice.axis === 'sagittal'
      ? [0, Math.PI / 2, 0]
      : slice.axis === 'coronal'
        ? [0, 0, 0]
        : [-Math.PI / 2, 0, 0];

  return (
    <mesh
      name="brain-volume-slice"
      position={sliceData.centerWorld}
      rotation={rotation}
      geometry={sliceData.geo}
      material={sliceData.mat}
      renderOrder={6}
      onPointerMove={event => {
        if (!volume) return;
        const sample = sampleVolumeAtWorld(volume, event.point);
        if (sample && sample.tissueClass > 0) {
          event.stopPropagation();
          onHover(
            `${sample.tissueName} · RAS (${sample.rasMm[0]}, ${sample.rasMm[1]}, ${sample.rasMm[2]}) mm`,
          );
        }
      }}
      onPointerOut={() => onHover(null)}
    />
  );
}

function LandmarkPins3D() {
  const showLabels3D = useBrainStore(s => s.showLabels3D);
  const state = useBrainStore();
  if (!showLabels3D) return null;

  const candidateIds =
    state.selected.length || state.highlighted.length
      ? [...new Set([...state.selected, ...state.highlighted])].slice(0, 10)
      : [
          'ctx-lh-precentral',
          'ctx-rh-superiorfrontal',
          'sub-lh-thalamus',
          'sub-rh-hippocampus',
          'bs-pons',
          'cb-vermis',
          'vent-lh-lateral',
          'wm-cc-posterior',
        ];

  const visiblePins = candidateIds.filter(id => structureById[id] && structureAppearance(id, state).visible);

  return (
    <group name="brain-3d-pins">
      {visiblePins.map(id => {
        const s = structureById[id];
        const pos = centroidFor(id);
        const isSelected = state.selected.includes(id);
        return (
          <Html key={id} position={[pos.x, pos.y, pos.z]} center distanceFactor={6} zIndexRange={[10, 0]}>
            <button
              type="button"
              className={`brain-pin ${isSelected ? 'is-selected' : ''}`}
              onClick={e => {
                e.stopPropagation();
                state.selectStructure(id);
                state.focusStructure(id);
              }}
            >
              {s.commonName}
            </button>
          </Html>
        );
      })}
    </group>
  );
}

export function BrainCanvas({ onIntersections }: { onIntersections(ids: string[]): void }) {
  const [asset, setAsset] = useState<BrainAsset | null>(null);
  const [error, setError] = useState('');
  const [stage, setStage] = useState('Starting anatomy download…');
  const [progress, setProgress] = useState<BrainLoadProgress>({ loaded: 0, total: null, completedDownloads: 0 });
  const [attempt, setAttempt] = useState(0);
  const [hoverText, setHoverText] = useState<string | null>(null);
  const status = useRuntimeStore(s => s.renderer);
  const quality = useSettingsStore(s => s.quality);
  const slice = useBrainStore(s => s.slice);
  const state = useBrainStore();
  const [lost, setLost] = useState(false);
  const onLost = useCallback(() => setLost(true), []);
  const plane = useMemo(
    () => (slice.axis === 'none' ? null : slicePlane(slice.axis, slice.position, slice.flipped)),
    [slice.axis, slice.position, slice.flipped],
  );

  useEffect(() => {
    const abort = new AbortController();
    let loaded: BrainAsset | undefined;
    setError('');
    setAsset(null);
    setLost(false);
    setStage('Starting anatomy download…');
    setProgress({ loaded: 0, total: null, completedDownloads: 0 });
    loadBrainAsset(abort.signal, message => { if (!abort.signal.aborted) setStage(message); },
      p => { if (!abort.signal.aborted) setProgress(p); })
      .then(result => {
        loaded = result;
        if (abort.signal.aborted) result.dispose();
        else setAsset(result);
      })
      .catch(e => {
        if (!abort.signal.aborted) setError((e as Error).message);
      });
    return () => {
      abort.abort();
      loaded?.dispose();
    };
  }, [attempt]);

  const crossed = useMemo(
    () =>
      asset && plane
        ? structures.filter(s => intersectsSlice(asset.meshes.get(s.meshIds[0])!.geometry, plane)).map(s => s.id)
        : [],
    [asset, plane],
  );
  const visibleCrossed = crossed.filter(id => structureAppearance(id, state).visible).join('|');
  useEffect(() => {
    onIntersections(visibleCrossed ? visibleCrossed.split('|') : []);
  }, [visibleCrossed, onIntersections]);

  const retry = () => setAttempt(v => v + 1);
  if (error)
    return (
      <div className="brain-state" role="alert">
        <h3>Anatomical asset could not be loaded</h3>
        <p>{error}</p>
        <button className="btn" onClick={retry}>
          Retry asset
        </button>
      </div>
    );
  if (!status.checked)
    return (
      <div className="brain-state" role="status">
        Checking 3D support…
      </div>
    );
  if (!status.webgl2Available)
    return (
      <div className="brain-state" role="alert">
        <h3>WebGL2 is unavailable</h3>
        <p>
          This surface-clipping viewer needs WebGL2. Enable hardware acceleration or try another browser. Anatomy search and reading remain
          available.
        </p>
      </div>
    );
  if (!asset)
    return (
      <div className="brain-state asset-loading" aria-busy="true">
        <Loader2 className="spin" size={28} aria-hidden />
        <h3>Loading Brain Anatomy</h3>
        <p role="status">{stage}</p>
        <progress aria-label="Anatomy download" max={progress.total ?? 1}
          value={progress.total && progress.completedDownloads < 2 ? Math.min(progress.loaded, progress.total) : undefined} />
        <p className="asset-loading__bytes">{(progress.loaded / 1048576).toFixed(1)} MB received
          {progress.total !== null && ` of ${(progress.total / 1048576).toFixed(1)} MB`}
          {' · '}{progress.completedDownloads}/2 files downloaded</p>
        <small>Large 3D assets can take a moment on mobile connections. You can still browse anatomy and read structure information.</small>
      </div>
    );

  return (
    <BrainRenderBoundary key={attempt} retry={retry}>
      <Canvas
        camera={{ position: [-6, 4, -7], fov: 35, near: 0.01, far: 100 }}
        dpr={qualityProfile(quality).dpr}
        gl={{ alpha: true, antialias: quality !== 'low', localClippingEnabled: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => gl.setClearColor('#060a0d', 0)}
      >
        <RendererLifecycle onLost={onLost} />
        <ambientLight intensity={0.68} />
        <hemisphereLight args={['#dce6ff', '#4a3435', 1.12]} />
        <directionalLight position={[-4, 6, -5]} intensity={2.05} />
        <directionalLight position={[4, 1, 4]} intensity={1.05} />
        <directionalLight position={[0, -4, -2]} intensity={0.45} />
        <BrainCamera />
        {structures.map(s => (
          <Parcel key={s.id} structure={s} mesh={asset.meshes.get(s.meshIds[0])!} plane={plane} onHover={setHoverText} />
        ))}
        <PathwayPulses />
        <VolumeSlicePlane onHover={setHoverText} />
        <LandmarkPins3D />
      </Canvas>
      <div className="brain-hover" aria-live="polite">
        {hoverText ?? 'Drag to orbit · scroll to zoom · click cortex, deep nuclei, or tracts'}
      </div>
      {lost && (
        <div className="brain-state brain-state--overlay" role="alert">
          <h3>Graphics context lost</h3>
          <button className="btn" onClick={retry}>
            Restore 3D view
          </button>
        </div>
      )}
    </BrainRenderBoundary>
  );
}
