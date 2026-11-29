/** Low-level scene primitives that manage (and dispose) their own GPU resources. */
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import type { ThreeEvent } from '@react-three/fiber';

type Pts = Float32Array | number[];

function toF32(points: Pts): Float32Array {
  return points instanceof Float32Array ? points : new Float32Array(points);
}

export interface PolylineProps {
  points: Pts;
  color: string;
  opacity?: number;
  dashed?: boolean;
  dashSize?: number;
  gapSize?: number;
  depthTest?: boolean;
  visible?: boolean;
  renderOrder?: number;
  /** render as independent segments (pairs of points) */
  segments?: boolean;
}

/** Thin 1-px polyline (or LineSegments). Geometry is rebuilt only when `points` identity changes. */
export function Polyline({ points, color, opacity = 1, dashed = false, dashSize = 0.15, gapSize = 0.1, depthTest = true, visible = true, renderOrder = 0, segments = false }: PolylineProps) {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(toF32(points), 3));
    g.computeBoundingSphere();
    return g;
  }, [points]);
  const material = useMemo(() => {
    const common = { color, transparent: opacity < 1, opacity, depthTest, depthWrite: opacity >= 1, toneMapped: false };
    return dashed ? new THREE.LineDashedMaterial({ ...common, dashSize, gapSize }) : new THREE.LineBasicMaterial(common);
  }, [color, opacity, dashed, dashSize, gapSize, depthTest]);
  const object = useMemo(() => (segments ? new THREE.LineSegments() : new THREE.Line()), [segments]);
  object.geometry = geometry;
  object.material = material;
  if (dashed) object.computeLineDistances();
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  return <primitive object={object} visible={visible} renderOrder={renderOrder} />;
}

export interface DynamicLineHandle {
  /** copy `count` xyz points from `data` into the line */
  setPoints: (data: Float32Array, count: number) => void;
  object: THREE.Line;
}

/** Pre-allocated line whose vertices can be updated every frame without reallocation. */
export const DynamicLine = forwardRef<DynamicLineHandle, { maxPoints: number; color: string; opacity?: number; visible?: boolean; segments?: boolean }>(function DynamicLine(
  { maxPoints, color, opacity = 1, visible = true, segments = false },
  ref,
) {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const attr = new THREE.BufferAttribute(new Float32Array(maxPoints * 3), 3);
    attr.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', attr);
    g.setDrawRange(0, 0);
    return g;
  }, [maxPoints]);
  const material = useMemo(() => new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity, toneMapped: false }), [color, opacity]);
  const object = useMemo(() => {
    const o = segments ? new THREE.LineSegments() : new THREE.Line();
    o.frustumCulled = false;
    return o;
  }, [segments]);
  object.geometry = geometry;
  object.material = material;
  useImperativeHandle(
    ref,
    () => ({
      object,
      setPoints: (data, count) => {
        const attr = geometry.getAttribute('position') as THREE.BufferAttribute;
        const n = Math.min(count, maxPoints);
        (attr.array as Float32Array).set(data.subarray(0, n * 3));
        attr.needsUpdate = true;
        geometry.setDrawRange(0, n);
      },
    }),
    [geometry, object, maxPoints],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  return <primitive object={object} visible={visible} />;
});

/** Curve through sample points with exact index → parameter mapping (no spline overshoot). */
class SampledCurve extends THREE.Curve<THREE.Vector3> {
  constructor(private pts: Float32Array) {
    super();
  }
  private get n() {
    return this.pts.length / 3;
  }
  getPoint(t: number, target = new THREE.Vector3()): THREE.Vector3 {
    const n = this.n;
    const f = Math.min(Math.max(t, 0), 1) * (n - 1);
    const i = Math.min(Math.floor(f), n - 2);
    const k = f - i;
    const p = this.pts;
    return target.set(
      p[i * 3] + (p[i * 3 + 3] - p[i * 3]) * k,
      p[i * 3 + 1] + (p[i * 3 + 4] - p[i * 3 + 1]) * k,
      p[i * 3 + 2] + (p[i * 3 + 5] - p[i * 3 + 2]) * k,
    );
  }
  getPointAt(u: number, target?: THREE.Vector3) {
    return this.getPoint(u, target);
  }
  getTangent(t: number, target = new THREE.Vector3()): THREE.Vector3 {
    const n = this.n;
    const i = Math.min(Math.max(Math.round(t * (n - 1)), 0), n - 1);
    const a = Math.max(0, i - 1);
    const b = Math.min(n - 1, i + 1);
    const p = this.pts;
    target.set(p[b * 3] - p[a * 3], p[b * 3 + 1] - p[a * 3 + 1], p[b * 3 + 2] - p[a * 3 + 2]);
    if (target.lengthSq() < 1e-20) target.set(1, 0, 0);
    return target.normalize();
  }
  getTangentAt(u: number, target?: THREE.Vector3) {
    return this.getTangent(u, target);
  }
}

export interface TubeProps {
  points: Float32Array;
  radius: number;
  color: string;
  radialSegments?: number;
  opacity?: number;
  emissive?: number;
  visible?: boolean;
  onPointerMove?: (e: ThreeEvent<PointerEvent>) => void;
  onPointerOut?: (e: ThreeEvent<PointerEvent>) => void;
  onClick?: (e: ThreeEvent<MouseEvent>) => void;
}

/** Thick curve rendered as a tube that passes exactly through the samples. */
export function Tube({ points, radius, color, radialSegments = 8, opacity = 1, emissive = 0.25, visible = true, onPointerMove, onPointerOut, onClick }: TubeProps) {
  const geometry = useMemo(() => {
    const n = points.length / 3;
    if (n < 2) return new THREE.BufferGeometry();
    return new THREE.TubeGeometry(new SampledCurve(points), Math.min(n - 1, 2400), radius, radialSegments, false);
  }, [points, radius, radialSegments]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} visible={visible} onPointerMove={onPointerMove} onPointerOut={onPointerOut} onClick={onClick}>
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={emissive} roughness={0.45} metalness={0.05} transparent={opacity < 1} opacity={opacity} />
    </mesh>
  );
}

/** Split a sample array at NaN values / large jumps into continuous runs (for honest plotting of discontinuities). */
export function splitRuns(points: Float32Array, jumpThreshold = Infinity, axis = 1): Float32Array[] {
  const runs: Float32Array[] = [];
  let cur: number[] = [];
  const n = points.length / 3;
  for (let i = 0; i < n; i++) {
    const x = points[i * 3];
    const y = points[i * 3 + 1];
    const z = points[i * 3 + 2];
    const finite = Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z);
    if (!finite) {
      if (cur.length >= 6) runs.push(new Float32Array(cur));
      cur = [];
      continue;
    }
    if (cur.length >= 3) {
      const prev = cur[cur.length - 3 + axis];
      const v = points[i * 3 + axis];
      if (Math.abs(v - prev) > jumpThreshold) {
        if (cur.length >= 6) runs.push(new Float32Array(cur));
        cur = [];
      }
    }
    cur.push(x, y, z);
  }
  if (cur.length >= 6) runs.push(new Float32Array(cur));
  return runs;
}

const UNIT_CYLINDER = new THREE.CylinderGeometry(1, 1, 1, 12, 1);
UNIT_CYLINDER.translate(0, 0.5, 0);
const UNIT_CONE = new THREE.ConeGeometry(1, 1, 16, 1);
UNIT_CONE.translate(0, -0.5, 0);
const UP = new THREE.Vector3(0, 1, 0);

export interface ArrowHandle {
  set: (from: [number, number, number], to: [number, number, number]) => void;
}

export interface ArrowProps {
  from?: [number, number, number];
  to?: [number, number, number];
  color: string;
  shaft?: number;
  head?: number;
  visible?: boolean;
  opacity?: number;
}

/** 3D arrow (cylinder + cone). Static via props or animated via the imperative `set`. */
export const Arrow = forwardRef<ArrowHandle, ArrowProps>(function Arrow({ from = [0, 0, 0], to = [1, 0, 0], color, shaft = 0.025, head = 0.14, visible = true, opacity = 1 }, ref) {
  const group = useRef<THREE.Group>(null);
  const shaftRef = useRef<THREE.Mesh>(null);
  const headRef = useRef<THREE.Mesh>(null);
  const tmp = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), d: new THREE.Vector3(), q: new THREE.Quaternion() }), []);
  const apply = (f: [number, number, number], t: [number, number, number]) => {
    const g = group.current;
    const s = shaftRef.current;
    const h = headRef.current;
    if (!g || !s || !h) return;
    tmp.a.set(...f);
    tmp.b.set(...t);
    tmp.d.subVectors(tmp.b, tmp.a);
    const len = tmp.d.length();
    if (len < 1e-6 || !Number.isFinite(len)) {
      g.visible = false;
      return;
    }
    g.visible = visible;
    tmp.d.divideScalar(len);
    tmp.q.setFromUnitVectors(UP, tmp.d);
    g.position.copy(tmp.a);
    g.quaternion.copy(tmp.q);
    const headLen = Math.min(head, len * 0.45);
    s.scale.set(shaft, Math.max(1e-4, len - headLen), shaft);
    h.position.set(0, len, 0);
    h.scale.set(headLen * 0.42, headLen, headLen * 0.42);
  };
  useImperativeHandle(ref, () => ({ set: apply }));
  useEffect(() => {
    apply(from, to);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from[0], from[1], from[2], to[0], to[1], to[2], shaft, head, visible]);
  return (
    <group ref={group} visible={visible}>
      <mesh ref={shaftRef} geometry={UNIT_CYLINDER}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} roughness={0.5} transparent={opacity < 1} opacity={opacity} />
      </mesh>
      <mesh ref={headRef} geometry={UNIT_CONE}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} roughness={0.5} transparent={opacity < 1} opacity={opacity} />
      </mesh>
    </group>
  );
});

export const SHARED_GEOMETRY = { cylinder: UNIT_CYLINDER, cone: UNIT_CONE };

/** Small sphere marker. */
export const Marker = forwardRef<THREE.Mesh, { position?: [number, number, number]; color: string; radius?: number; visible?: boolean; emissive?: number }>(function Marker(
  { position = [0, 0, 0], color, radius = 0.08, visible = true, emissive = 0.6 },
  ref,
) {
  return (
    <mesh ref={ref} position={position} visible={visible} scale={radius}>
      <sphereGeometry args={[1, 24, 16]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={emissive} roughness={0.35} />
    </mesh>
  );
});

/** Semi-transparent rectangular plane in math coordinates, spanning two axes. */
export function PlaneRect({ plane, at, u, v, color, opacity = 0.06 }: { plane: 'xy' | 'xz' | 'yz'; at: number; u: [number, number]; v: [number, number]; color: string; opacity?: number }) {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const [u0, u1] = u;
    const [v0, v1] = v;
    const corner = (a: number, b: number): [number, number, number] => (plane === 'xy' ? [a, b, at] : plane === 'xz' ? [a, at, b] : [at, a, b]);
    const pts = [corner(u0, v0), corner(u1, v0), corner(u1, v1), corner(u0, v1)];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pts.flat()), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.computeVertexNormals();
    return g;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plane, at, u[0], u[1], v[0], v[1]]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} renderOrder={-1}>
      <meshBasicMaterial color={color} transparent opacity={opacity} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/** Renders its children on top of everything else (no depth test) — for interactive handles and key annotations. */
export function OnTop({ children, order = 10 }: { children: ReactNode; order?: number }) {
  const ref = useRef<THREE.Group>(null);
  useEffect(() => {
    ref.current?.traverse((o) => {
      o.renderOrder = order;
      const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
      const list = Array.isArray(m) ? m : m ? [m] : [];
      for (const mat of list) {
        mat.depthTest = false;
        mat.depthWrite = false;
        mat.transparent = true;
      }
    });
  });
  return <group ref={ref}>{children}</group>;
}
