/** Indexed grid surface with per-vertex colour, safe handling of undefined samples, and optional wire grid. */
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { ThreeEvent } from '@react-three/fiber';

export interface SurfaceMeshProps {
  nx: number;
  ny: number;
  /** nx*ny*3 positions (row-major: index = j*nx + i), NaN marks undefined samples */
  positions: Float32Array;
  /** nx*ny*3 rgb in 0..1 (optional; otherwise `color`) */
  colors?: Float32Array | null;
  color?: string;
  opacity?: number;
  /** solid surface visible */
  solid?: boolean;
  /** draw every `wireEvery`-th grid line */
  wire?: boolean;
  wireEvery?: number;
  wireColor?: string;
  wireOpacity?: number;
  /** close the u direction (i = nx-1 joins i = 0), e.g. for sampled periodic surfaces */
  flatShading?: boolean;
  emissive?: number;
  onPointerMove?: (e: ThreeEvent<PointerEvent>) => void;
  onPointerOut?: (e: ThreeEvent<PointerEvent>) => void;
  onClick?: (e: ThreeEvent<MouseEvent>) => void;
}

export function buildSurfaceGeometry(nx: number, ny: number, positions: Float32Array, colors?: Float32Array | null) {
  const n = nx * ny;
  const pos = new Float32Array(n * 3);
  const valid = new Uint8Array(n);
  for (let k = 0; k < n; k++) {
    const x = positions[k * 3], y = positions[k * 3 + 1], z = positions[k * 3 + 2];
    const ok = Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z);
    valid[k] = ok ? 1 : 0;
    if (ok) {
      pos[k * 3] = x;
      pos[k * 3 + 1] = y;
      pos[k * 3 + 2] = z;
    }
  }
  const idx: number[] = [];
  for (let j = 0; j < ny - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      if (valid[a] && valid[b] && valid[d]) idx.push(a, b, d);
      if (valid[a] && valid[d] && valid[c]) idx.push(a, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (colors) g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return { geometry: g, valid, triangles: idx.length / 3 };
}

export function buildWireGeometry(nx: number, ny: number, positions: Float32Array, every: number) {
  const out: number[] = [];
  const ok = (k: number) => Number.isFinite(positions[k * 3]) && Number.isFinite(positions[k * 3 + 1]) && Number.isFinite(positions[k * 3 + 2]);
  const push = (a: number, b: number) => {
    if (!ok(a) || !ok(b)) return;
    out.push(positions[a * 3], positions[a * 3 + 1], positions[a * 3 + 2], positions[b * 3], positions[b * 3 + 1], positions[b * 3 + 2]);
  };
  const step = Math.max(1, Math.round(every));
  for (let j = 0; j < ny; j++) {
    if (j % step !== 0 && j !== ny - 1) continue;
    for (let i = 0; i < nx - 1; i++) push(j * nx + i, j * nx + i + 1);
  }
  for (let i = 0; i < nx; i++) {
    if (i % step !== 0 && i !== nx - 1) continue;
    for (let j = 0; j < ny - 1; j++) push(j * nx + i, (j + 1) * nx + i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(out), 3));
  return g;
}

export function SurfaceMesh({ nx, ny, positions, colors, color = '#00D5E8', opacity = 1, solid = true, wire = false, wireEvery = 4, wireColor = '#F3F6FA', wireOpacity = 0.18, flatShading = false, emissive = 0.12, onPointerMove, onPointerOut, onClick }: SurfaceMeshProps) {
  const { geometry } = useMemo(() => buildSurfaceGeometry(nx, ny, positions, colors), [nx, ny, positions, colors]);
  const wireGeom = useMemo(() => (wire ? buildWireGeometry(nx, ny, positions, wireEvery) : null), [wire, nx, ny, positions, wireEvery]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => wireGeom?.dispose(), [wireGeom]);
  return (
    <group>
      {solid && (
        <mesh geometry={geometry} onPointerMove={onPointerMove} onPointerOut={onPointerOut} onClick={onClick}>
          <meshStandardMaterial
            vertexColors={!!colors}
            color={colors ? '#ffffff' : color}
            emissive={colors ? '#000000' : color}
            emissiveIntensity={colors ? 0 : emissive}
            roughness={0.62}
            metalness={0.05}
            side={THREE.DoubleSide}
            transparent={opacity < 1}
            opacity={opacity}
            depthWrite={opacity >= 1}
            flatShading={flatShading}
            polygonOffset
            polygonOffsetFactor={1}
            polygonOffsetUnits={1}
          />
        </mesh>
      )}
      {wireGeom && (
        <lineSegments geometry={wireGeom}>
          <lineBasicMaterial color={wireColor} transparent opacity={wireOpacity} depthWrite={false} toneMapped={false} />
        </lineSegments>
      )}
    </group>
  );
}

/** Instanced arrows (one draw call for shafts, one for heads). */
export interface ArrowFieldProps {
  /** per instance: origin (3) */
  origins: Float32Array;
  /** per instance: vector (3) already scaled to display length */
  vectors: Float32Array;
  /** per instance rgb 0..1 */
  colors: Float32Array;
  count: number;
  shaft?: number;
  headRatio?: number;
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _p = new THREE.Vector3();
const _d = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _c = new THREE.Color();
const CYL = new THREE.CylinderGeometry(1, 1, 1, 6, 1).translate(0, 0.5, 0);
const CONE = new THREE.ConeGeometry(1, 1, 10, 1).translate(0, 0.5, 0);

export function ArrowField({ origins, vectors, colors, count, shaft = 0.018, headRatio = 0.32 }: ArrowFieldProps) {
  const cap = Math.max(1, count);
  const meshes = useMemo(() => {
    const mat = () => new THREE.MeshStandardMaterial({ roughness: 0.5, emissive: '#ffffff', emissiveIntensity: 0.0 });
    const a = new THREE.InstancedMesh(CYL, mat(), cap);
    const b = new THREE.InstancedMesh(CONE, mat(), cap);
    a.frustumCulled = false;
    b.frustumCulled = false;
    return { a, b };
  }, [cap]);
  useEffect(() => {
    const { a, b } = meshes;
    let n = 0;
    for (let k = 0; k < count; k++) {
      _d.set(vectors[k * 3], vectors[k * 3 + 1], vectors[k * 3 + 2]);
      const len = _d.length();
      if (!(len > 1e-6) || !Number.isFinite(len)) continue;
      _d.divideScalar(len);
      _q.setFromUnitVectors(_up, _d);
      const head = Math.min(len * headRatio * 1.6, len * 0.55);
      const hw = Math.max(shaft * 2.6, head * 0.38);
      _p.set(origins[k * 3], origins[k * 3 + 1], origins[k * 3 + 2]);
      _s.set(shaft, Math.max(1e-4, len - head), shaft);
      _m.compose(_p, _q, _s);
      a.setMatrixAt(n, _m);
      _p.addScaledVector(_d, len - head);
      _s.set(hw, head, hw);
      _m.compose(_p, _q, _s);
      b.setMatrixAt(n, _m);
      _c.setRGB(colors[k * 3], colors[k * 3 + 1], colors[k * 3 + 2]);
      a.setColorAt(n, _c);
      b.setColorAt(n, _c);
      n++;
    }
    a.count = n;
    b.count = n;
    a.instanceMatrix.needsUpdate = true;
    b.instanceMatrix.needsUpdate = true;
    if (a.instanceColor) a.instanceColor.needsUpdate = true;
    if (b.instanceColor) b.instanceColor.needsUpdate = true;
  }, [meshes, origins, vectors, colors, count, shaft, headRatio]);
  useEffect(
    () => () => {
      (meshes.a.material as THREE.Material).dispose();
      (meshes.b.material as THREE.Material).dispose();
      meshes.a.dispose();
      meshes.b.dispose();
    },
    [meshes],
  );
  return (
    <group>
      <primitive object={meshes.a} />
      <primitive object={meshes.b} />
    </group>
  );
}
