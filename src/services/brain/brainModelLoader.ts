import { Box3, BufferGeometry, DataTexture, Group, LinearFilter, Mesh, NearestFilter, Object3D, Plane, RGBAFormat, UnsignedByteType, Vector3 } from 'three';
import { readAssetResponse, type DownloadProgress } from './assetDownload';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { corticalStructures, structures } from '../../data/brain/structures';
import type { SliceAxis, SliceMode } from '../../types/brain';

export interface BrainAsset {
  root: Object3D;
  meshes: Map<string, Mesh<BufferGeometry>>;
  dispose(): void;
}

export interface ReferenceVolume {
  nx: number;
  ny: number;
  nz: number;
  r0: number;
  a0: number;
  s0: number;
  stepMm: number;
  data: Uint8Array; // interleaved [t1, asegClass]
}

export const ASEG_TISSUE_CLASSES: Record<number, { name: string; color: [number, number, number] }> = {
  0: { name: 'Background (outside brain mask)', color: [9, 10, 15] },
  1: { name: 'Cerebral white matter', color: [218, 214, 205] },
  2: { name: 'Cerebral cortex (gray matter ribbon)', color: [176, 132, 140] },
  3: { name: 'Ventricular system & CSF', color: [52, 138, 196] },
  4: { name: 'Choroid plexus', color: [110, 192, 224] },
  5: { name: 'Thalamus', color: [216, 155, 108] },
  6: { name: 'Caudate nucleus', color: [132, 198, 162] },
  7: { name: 'Putamen', color: [224, 128, 146] },
  8: { name: 'Globus pallidus', color: [150, 146, 222] },
  9: { name: 'Hippocampus', color: [228, 194, 96] },
  10: { name: 'Amygdala', color: [108, 206, 206] },
  11: { name: 'Nucleus accumbens', color: [238, 160, 96] },
  12: { name: 'Ventral diencephalon & optic chiasm', color: [182, 136, 190] },
  13: { name: 'Brainstem', color: [194, 171, 152] },
  14: { name: 'Cerebellar cortex', color: [165, 143, 124] },
  15: { name: 'Cerebellar white matter (arbor vitae)', color: [216, 204, 184] },
  16: { name: 'Corpus callosum', color: [236, 222, 158] },
};

export function validateMeshIds(ids: string[]) {
  const expectedAll = structures.flatMap(s => s.meshIds);
  const expectedCortical = corticalStructures.flatMap(s => s.meshIds);
  const uniqueSize = new Set(ids).size;
  if (uniqueSize !== ids.length) {
    throw new Error('Unsupported brain asset: duplicate mesh identifiers detected.');
  }
  const matchesAll = ids.length === expectedAll.length && expectedAll.every(id => ids.includes(id));
  const matchesCortical = ids.length === expectedCortical.length && expectedCortical.every(id => ids.includes(id));
  if (!matchesAll && !matchesCortical) {
    throw new Error('Unsupported brain asset: geometry does not match the anatomical registry.');
  }
}

export interface BrainLoadProgress extends DownloadProgress { completedDownloads: number }

export async function loadBrainAsset(
  signal: AbortSignal, onStage?: (stage: string) => void, onProgress?: (progress: BrainLoadProgress) => void,
): Promise<BrainAsset> {
  signal.throwIfAborted();
  onStage?.('Downloading cortical and deep-brain anatomy…');
  const downloads = new AbortController();
  const abortDownloads = () => downloads.abort(signal.reason);
  signal.addEventListener('abort', abortDownloads, { once: true });
  let firstFailure: unknown;
  const progress: DownloadProgress[] = [{ loaded: 0, total: null }, { loaded: 0, total: null }];
  let completedDownloads = 0;
  const publish = () => onProgress?.({
    loaded: progress.reduce((sum, p) => sum + p.loaded, 0),
    total: progress.every(p => p.total !== null) ? progress.reduce((sum, p) => sum + p.total!, 0) : null,
    completedDownloads,
  });
  const fetchAndParse = async (file: string, index: number) => {
    const response = await fetch(`${import.meta.env.BASE_URL}brain/${file}`, { signal: downloads.signal });
    const data = await readAssetResponse(response, downloads.signal, p => { progress[index] = p; publish(); });
    completedDownloads++;
    publish();
    if (completedDownloads === 2) onStage?.('Preparing 149 anatomical structures…');
    downloads.signal.throwIfAborted();
    return new GLTFLoader().parseAsync(data, '');
  };
  // Fail fast on a bad request, but still collect both results for deterministic cleanup.
  const request = (file: string, index: number) => fetchAndParse(file, index).catch(error => {
    if (!downloads.signal.aborted) { firstFailure = error; downloads.abort(); }
    throw error;
  });
  const results = await Promise.allSettled([
    request('cortex-dk.glb', 0), request('subcortex-tracts.glb', 1),
  ]).finally(() => signal.removeEventListener('abort', abortDownloads));
  // Dispose any successful half if the other request failed or the viewer unmounted.
  const failure = results.find(r => r.status === 'rejected');
  if (failure || signal.aborted) {
    for (const result of results) if (result.status === 'fulfilled') {
      result.value.scene.traverse(obj => {
        if (obj instanceof Mesh) {
          obj.geometry.dispose();
          (Array.isArray(obj.material) ? obj.material : [obj.material]).forEach(m => m.dispose());
        }
      });
    }
    if (failure?.status === 'rejected') throw firstFailure ?? failure.reason;
    signal.throwIfAborted();
  }
  const cortexGltf = (results[0] as PromiseFulfilledResult<Awaited<ReturnType<GLTFLoader['parseAsync']>>>).value;
  const deepGltf = (results[1] as PromiseFulfilledResult<Awaited<ReturnType<GLTFLoader['parseAsync']>>>).value;
  onStage?.('Validating geometry and anatomical labels…');

  const root = new Group();
  root.add(cortexGltf.scene);
  root.add(deepGltf.scene);

  const meshes = new Map<string, Mesh<BufferGeometry>>();
  const found: string[] = [];
  for (const scene of [cortexGltf.scene, deepGltf.scene]) {
    scene.traverse(obj => {
      if (obj instanceof Mesh) {
        found.push(obj.name);
        obj.geometry.computeBoundingBox();
        obj.geometry.computeBoundingSphere();
        meshes.set(obj.name, obj);
      }
    });
  }

  const dispose = () => {
    for (const scene of [cortexGltf.scene, deepGltf.scene]) {
      scene.traverse(obj => {
        if (obj instanceof Mesh) {
          obj.geometry.dispose();
          (Array.isArray(obj.material) ? obj.material : [obj.material]).forEach(m => m.dispose());
        }
      });
    }
  };

  try {
    const expectedAll = structures.flatMap(s => s.meshIds);
    if (new Set(found).size !== found.length || found.length !== expectedAll.length || expectedAll.some(id => !found.includes(id))) {
      throw new Error('Unsupported brain asset: geometry does not match the 149-structure anatomical registry.');
    }
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
    for (const s of structures) {
      const mesh = meshes.get(s.meshIds[0])!;
      if (!mesh.geometry.index || mesh.geometry.index.count < 3) throw new Error(`Empty geometry: ${s.id}`);
    }
    return { root, meshes, dispose };
  } catch (e) {
    dispose();
    throw e;
  }
}

let cachedVolumePromise: Promise<ReferenceVolume> | null = null;

export function loadReferenceVolume(signal?: AbortSignal): Promise<ReferenceVolume> {
  if (!cachedVolumePromise) {
    cachedVolumePromise = fetch(`${import.meta.env.BASE_URL}brain/fsaverage-volume.bin`, { signal })
      .then(res => {
        if (!res.ok) throw new Error(`Reference MRI volume failed (${res.status})`);
        return res.arrayBuffer();
      })
      .then(buf => {
        const view = new DataView(buf);
        const magic = String.fromCharCode(view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3));
        if (magic !== 'FSV1') throw new Error('Invalid reference volume header');
        const nx = view.getUint16(4, true);
        const ny = view.getUint16(6, true);
        const nz = view.getUint16(8, true);
        const r0 = view.getFloat32(10, true);
        const a0 = view.getFloat32(14, true);
        const s0 = view.getFloat32(18, true);
        const stepMm = view.getFloat32(22, true);
        const data = new Uint8Array(buf, 32);
        return { nx, ny, nz, r0, a0, s0, stepMm, data };
      })
      .catch(err => {
        cachedVolumePromise = null;
        throw err;
      });
  }
  return cachedVolumePromise;
}

export function sampleVolumeAtWorld(vol: ReferenceVolume, worldPoint: Vector3) {
  const rMm = worldPoint.x * 60;
  const aMm = -worldPoint.z * 60;
  const sMm = worldPoint.y * 60;
  const ir = Math.round((rMm - vol.r0) / vol.stepMm);
  const ia = Math.round((aMm - vol.a0) / vol.stepMm);
  const is = Math.round((sMm - vol.s0) / vol.stepMm);
  if (ir < 0 || ir >= vol.nx || ia < 0 || ia >= vol.ny || is < 0 || is >= vol.nz) return null;
  const idx = (ir * vol.ny * vol.nz + ia * vol.nz + is) * 2;
  const t1 = vol.data[idx];
  const cls = vol.data[idx + 1];
  return {
    rasMm: [Math.round(rMm), Math.round(aMm), Math.round(sMm)] as [number, number, number],
    t1,
    tissueClass: cls,
    tissueName: ASEG_TISSUE_CLASSES[cls]?.name ?? 'Brain tissue',
  };
}

export function buildVolumeSliceTexture(vol: ReferenceVolume, axis: Exclude<SliceAxis, 'none'>, position: number, mode: Exclude<SliceMode, 'cutaway'>) {
  const coordMm = position * 60;
  let width = 1;
  let height = 1;
  let planeWidthWorld = 1;
  let planeHeightWorld = 1;

  if (axis === 'sagittal') {
    // u = A (ia: 0..ny-1 -> z = -A/60), v = S (is: 0..nz-1 -> y = S/60)
    width = vol.ny;
    height = vol.nz;
    planeWidthWorld = ((vol.ny - 1) * vol.stepMm) / 60;
    planeHeightWorld = ((vol.nz - 1) * vol.stepMm) / 60;
  } else if (axis === 'coronal') {
    // u = R (ir: 0..nx-1 -> x = R/60), v = S (is: 0..nz-1 -> y = S/60)
    width = vol.nx;
    height = vol.nz;
    planeWidthWorld = ((vol.nx - 1) * vol.stepMm) / 60;
    planeHeightWorld = ((vol.nz - 1) * vol.stepMm) / 60;
  } else {
    // axial: u = R (ir: 0..nx-1 -> x = R/60), v = A (ia: 0..ny-1 -> z = -A/60)
    width = vol.nx;
    height = vol.ny;
    planeWidthWorld = ((vol.nx - 1) * vol.stepMm) / 60;
    planeHeightWorld = ((vol.ny - 1) * vol.stepMm) / 60;
  }

  const rgba = new Uint8Array(width * height * 4);
  const fixedIdx =
    axis === 'sagittal'
      ? Math.round((coordMm - vol.r0) / vol.stepMm)
      : axis === 'coronal'
        ? Math.round((coordMm - vol.a0) / vol.stepMm)
        : Math.round((coordMm - vol.s0) / vol.stepMm);

  const inRange =
    axis === 'sagittal'
      ? fixedIdx >= 0 && fixedIdx < vol.nx
      : axis === 'coronal'
        ? fixedIdx >= 0 && fixedIdx < vol.ny
        : fixedIdx >= 0 && fixedIdx < vol.nz;

  if (inRange) {
    for (let v = 0; v < height; v++) {
      for (let u = 0; u < width; u++) {
        // Flip u on sagittal so Anterior (-Z) aligns correctly with plane UV
        const ir = axis === 'sagittal' ? fixedIdx : u;
        const ia = axis === 'sagittal' ? vol.ny - 1 - u : axis === 'coronal' ? fixedIdx : v;
        const is = axis === 'axial' ? fixedIdx : v;
        const src = (ir * vol.ny * vol.nz + ia * vol.nz + is) * 2;
        const t1 = vol.data[src];
        const cls = vol.data[src + 1];
        const dst = (v * width + u) * 4;
        if (t1 === 0 && cls === 0) {
          rgba[dst + 3] = 0;
          continue;
        }
        if (mode === 'mri-t1') {
          const lum = Math.min(255, Math.round(Math.pow(t1 / 255, 0.88) * 245));
          rgba[dst] = lum;
          rgba[dst + 1] = Math.min(255, lum + 4);
          rgba[dst + 2] = Math.min(255, lum + 10);
          rgba[dst + 3] = 242;
        } else {
          const entry = ASEG_TISSUE_CLASSES[cls] ?? ASEG_TISSUE_CLASSES[1];
          const shade = 0.72 + 0.28 * (t1 / 255);
          rgba[dst] = Math.round(entry.color[0] * shade);
          rgba[dst + 1] = Math.round(entry.color[1] * shade);
          rgba[dst + 2] = Math.round(entry.color[2] * shade);
          rgba[dst + 3] = cls === 0 ? 0 : 238;
        }
      }
    }
  }

  const tex = new DataTexture(rgba, width, height, RGBAFormat, UnsignedByteType);
  tex.magFilter = mode === 'mri-t1' ? LinearFilter : NearestFilter;
  tex.minFilter = mode === 'mri-t1' ? LinearFilter : NearestFilter;
  tex.needsUpdate = true;

  const centerR = vol.r0 + ((vol.nx - 1) * vol.stepMm) / 2;
  const centerA = vol.a0 + ((vol.ny - 1) * vol.stepMm) / 2;
  const centerS = vol.s0 + ((vol.nz - 1) * vol.stepMm) / 2;

  const centerWorld =
    axis === 'sagittal'
      ? new Vector3(position, centerS / 60, -centerA / 60)
      : axis === 'coronal'
        ? new Vector3(centerR / 60, centerS / 60, -position)
        : new Vector3(centerR / 60, position, -centerA / 60);

  return { texture: tex, widthWorld: planeWidthWorld, heightWorld: planeHeightWorld, centerWorld };
}

export function boundsFor(ids: string[]) {
  const box = new Box3();
  for (const s of structures.filter(s => !ids.length || ids.includes(s.id))) {
    box.expandByPoint(new Vector3(...(s.bounds[0] as [number, number, number])));
    box.expandByPoint(new Vector3(...(s.bounds[1] as [number, number, number])));
  }
  return box;
}

export function centroidFor(id: string) {
  const s = structures.find(item => item.id === id);
  if (!s) return new Vector3();
  return new Vector3(
    (s.bounds[0][0] + s.bounds[1][0]) * 0.5,
    (s.bounds[0][1] + s.bounds[1][1]) * 0.5,
    (s.bounds[0][2] + s.bounds[1][2]) * 0.5,
  );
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
    const distances = [0, 1, 2].map(k => plane.distanceToPoint(point.fromBufferAttribute(position, index.getX(i + k))));
    if (Math.min(...distances) <= 0 && Math.max(...distances) >= 0) return true;
  }
  return false;
}
