import { Box3, BufferGeometry, Mesh, Object3D, Plane, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { structures } from '../../data/brain/structures';
import type { SliceAxis } from '../../types/brain';
export interface BrainAsset { root: Object3D; meshes: Map<string, Mesh<BufferGeometry>>; dispose(): void }
export function validateMeshIds(ids: string[]) {
  const expected = structures.flatMap(s => s.meshIds);
  if (new Set(ids).size !== ids.length || ids.length !== expected.length || expected.some(id => !ids.includes(id)))
    throw new Error('Unsupported brain asset: geometry does not match the anatomical registry.');
}
export async function loadBrainAsset(signal: AbortSignal): Promise<BrainAsset> {
  const response = await fetch(`${import.meta.env.BASE_URL}brain/cortex-dk.glb`, { signal });
  if (!response.ok) throw new Error(`Brain asset request failed (${response.status})`);
  const data = await response.arrayBuffer();
  signal.throwIfAborted();
  const gltf = await new GLTFLoader().parseAsync(data, '');
  const meshes = new Map<string, Mesh<BufferGeometry>>();
  const found: string[] = [];
  gltf.scene.traverse(obj => {
    if (obj instanceof Mesh) {
      found.push(obj.name);
      obj.geometry.computeBoundingBox();
      obj.geometry.computeBoundingSphere();
      meshes.set(obj.name, obj);
    }
  });
  const dispose = () => gltf.scene.traverse(obj => {
    if (obj instanceof Mesh) {
      obj.geometry.dispose();
      (Array.isArray(obj.material) ? obj.material : [obj.material]).forEach(m => m.dispose());
    }
  });
  try {
    validateMeshIds(found);
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
    for (const s of structures) {
      const mesh = meshes.get(s.meshIds[0])!;
      if (!mesh.geometry.index || mesh.geometry.index.count < 3) throw new Error(`Empty geometry: ${s.id}`);
    }
    return { root: gltf.scene, meshes, dispose };
  } catch (e) { dispose(); throw e; }
}
export function boundsFor(ids: string[]) {
  const box = new Box3();
  for (const s of structures.filter(s => !ids.length || ids.includes(s.id))) {
    box.expandByPoint(new Vector3(...s.bounds[0] as [number, number, number]));
    box.expandByPoint(new Vector3(...s.bounds[1] as [number, number, number]));
  }
  return box;
}
export function slicePlane(axis: SliceAxis, position: number, flipped: boolean) {
  const normal = axis === 'sagittal' ? new Vector3(1, 0, 0) : axis === 'axial' ? new Vector3(0, -1, 0) : new Vector3(0, 0, 1);
  const point = axis === 'sagittal' ? new Vector3(position, 0, 0) : axis === 'axial' ? new Vector3(0, position, 0) : new Vector3(0, 0, -position);
  if (flipped) normal.negate();
  return new Plane().setFromNormalAndCoplanarPoint(normal, point);
}
/** Triangle/plane intersection, not a bounding-box guess. Mesh vertices are already in world coordinates. */
export function intersectsSlice(geometry: BufferGeometry, plane: Plane) {
  const index = geometry.index;
  const position = geometry.getAttribute('position');
  if (!index || !position) return false;
  const point = new Vector3();
  for (let i = 0; i < index.count; i += 3) {
    const distances = [0, 1, 2].map(k => plane.distanceToPoint(point.fromBufferAttribute(position, index.getX(i+k))));
    if (Math.min(...distances) <= 0 && Math.max(...distances) >= 0) return true;
  }
  return false;
}
