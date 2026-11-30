import { Component, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Canvas, useThree, type ThreeEvent } from '@react-three/fiber';
import { DoubleSide, MeshStandardMaterial } from 'three';
import type { Mesh, BufferGeometry, Plane } from 'three';
import { structures, layers } from '../../data/brain/structures';
import { loadBrainAsset, slicePlane, intersectsSlice, type BrainAsset } from '../../services/brain/brainModelLoader';
import { useBrainStore, structureAppearance } from '../../services/brain/brainSelectionService';
import { useRuntimeStore } from '../../store/useRuntimeStore';
import { useSettingsStore, qualityProfile } from '../../store/useSettingsStore';
import { BrainCamera } from './BrainCamera';

class BrainRenderBoundary extends Component<{ children: ReactNode; retry(): void }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(error: Error) { return { error: error.message }; }
  render() {
    return this.state.error ? <div className="brain-state" role="alert"><strong>3D view unavailable</strong><p>{this.state.error}</p><button className="btn" onClick={this.props.retry}>Retry renderer</button></div> : this.props.children;
  }
}
function RendererLifecycle({ onLost }: { onLost(): void }) {
  const gl = useThree(s => s.gl);
  useEffect(() => {
    useRuntimeStore.getState().setRenderer({ active: 'WebGL2' });
    const canvas = gl.domElement;
    const lost = (event: Event) => { event.preventDefault(); onLost(); };
    canvas.addEventListener('webglcontextlost', lost);
    return () => canvas.removeEventListener('webglcontextlost', lost);
  }, [gl, onLost]);
  return null;
}
function Parcel({ id, mesh, plane, onHover }: { id: string; mesh: Mesh<BufferGeometry>; plane: Plane | null; onHover(id: string | null): void }) {
  const state = useBrainStore();
  const appearance = structureAppearance(id, state);
  const [hovered, setHovered] = useState(false);
  const material = useMemo(() => new MeshStandardMaterial({ roughness: 0.84, metalness: 0, side: DoubleSide }), []);
  useEffect(() => () => material.dispose(), [material]);
  const layer = layers.find(l => l.id === structures.find(s => s.id === id)!.layerId)!;
  material.color.set(appearance.selected ? '#ffd166' : appearance.highlighted ? '#50d9d4' : hovered ? '#e2c3b8' : layer.color);
  material.emissive.set(appearance.selected ? '#5e3c10' : appearance.highlighted ? '#084b50' : '#000000');
  material.emissiveIntensity = 0.28;
  material.opacity = appearance.opacity;
  const transparent = appearance.opacity < 0.99;
  if (material.transparent !== transparent || !!material.clippingPlanes?.length !== !!plane) material.needsUpdate = true;
  material.transparent = transparent;
  material.depthWrite = !transparent;
  material.clippingPlanes = plane ? [plane] : [];
  // Three's raycaster can still intersect invisible meshes; never let hidden geometry
  // intercept a deeper visible parcel or become selected through the cutaway.
  const validHit = (event: ThreeEvent<PointerEvent | MouseEvent>) => appearance.visible && (!plane || plane.distanceToPoint(event.point) >= 0);
  return <mesh name={id} userData={{ structureId: id }} geometry={mesh.geometry} material={material} dispose={null}
    visible={appearance.visible}
    onClick={event => {
      if (!validHit(event)) return;
      event.stopPropagation();
      state.selectStructure(id, state.multi || event.shiftKey || event.ctrlKey || event.metaKey);
    }}
    onPointerMove={event => {
      if (!validHit(event)) { setHovered(false); onHover(null); return; }
      event.stopPropagation(); setHovered(true); onHover(id);
    }}
    onPointerOut={() => { setHovered(false); onHover(null); }} />;
}
export function BrainCanvas({ onIntersections }: { onIntersections(ids: string[]): void }) {
  const [asset, setAsset] = useState<BrainAsset | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [hover, setHover] = useState<string | null>(null);
  const status = useRuntimeStore(s => s.renderer);
  const quality = useSettingsStore(s => s.quality);
  const slice = useBrainStore(s => s.slice);
  const state = useBrainStore();
  const [lost, setLost] = useState(false);
  const onLost = useCallback(() => setLost(true), []);
  const plane = useMemo(() => slice.axis === 'none' ? null : slicePlane(slice.axis, slice.position, slice.flipped), [slice]);
  useEffect(() => {
    const abort = new AbortController();
    let loaded: BrainAsset | undefined;
    setError(''); setAsset(null); setLost(false);
    loadBrainAsset(abort.signal).then(result => {
      loaded = result;
      if (abort.signal.aborted) result.dispose();
      else setAsset(result);
    }).catch(e => { if (!abort.signal.aborted) setError((e as Error).message); });
    return () => { abort.abort(); loaded?.dispose(); };
  }, [attempt]);
  // Recompute only when plane/asset changes; visibility is filtered without retesting triangles.
  const crossed = useMemo(() => asset && plane
    ? structures.filter(s => intersectsSlice(asset.meshes.get(s.meshIds[0])!.geometry, plane)).map(s => s.id) : [], [asset, plane]);
  const visibleCrossed = crossed.filter(id => structureAppearance(id, state).visible).join('|');
  useEffect(() => { onIntersections(visibleCrossed ? visibleCrossed.split('|') : []); }, [visibleCrossed, onIntersections]);
  const retry = () => setAttempt(v => v+1);
  if (error) return <div className="brain-state" role="alert"><h3>Anatomical asset could not be loaded</h3><p>{error}</p><button className="btn" onClick={retry}>Retry asset</button></div>;
  if (!status.checked) return <div className="brain-state" role="status">Checking 3D support…</div>;
  if (!status.webgl2Available) return <div className="brain-state" role="alert"><h3>WebGL2 is unavailable</h3><p>This surface-clipping viewer needs WebGL2. Enable hardware acceleration or try another browser. Anatomy search and reading remain available.</p></div>;
  if (!asset) return <div className="brain-state" role="status">Loading 68 anatomical cortical parcels…</div>;
  return <BrainRenderBoundary key={attempt} retry={retry}>
    <Canvas camera={{ position: [-6, 4, -7], fov: 35, near: 0.01, far: 100 }} dpr={qualityProfile(quality).dpr}
      gl={{ antialias: quality !== 'low', localClippingEnabled: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => gl.setClearColor('#090a0f')}>
      <RendererLifecycle onLost={onLost} />
      <ambientLight intensity={0.65} />
      <hemisphereLight args={['#dce6ff', '#4a3435', 1.1]} />
      <directionalLight position={[-4, 6, -5]} intensity={2.1} />
      <directionalLight position={[4, 1, 4]} intensity={1.0} />
      <BrainCamera />
      {structures.map(s => <Parcel key={s.id} id={s.id} mesh={asset.meshes.get(s.meshIds[0])!} plane={plane} onHover={setHover} />)}
    </Canvas>
    <div className="brain-hover" aria-live="polite">{hover ? structures.find(s => s.id === hover)?.name : 'Drag to orbit · scroll to zoom · click a parcel'}</div>
    {lost && <div className="brain-state brain-state--overlay" role="alert"><h3>Graphics context lost</h3><button className="btn" onClick={retry}>Restore 3D view</button></div>}
  </BrainRenderBoundary>;
}
