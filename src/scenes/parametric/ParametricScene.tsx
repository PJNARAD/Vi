import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { V3 } from '../../math/vectors';
import { vlen, vnormalize, vcross, vsub, vscale } from '../../math/vectors';
import { colormap } from '../../math/colormap';
import { curveTangent, surfacePartials } from '../../math/parametric';
import type { Clock } from '../../store/clock';
import { Arrow, type ArrowHandle, DynamicLine, type DynamicLineHandle, OnTop, Tube } from '../shared/primitives';
import { SurfaceMesh } from '../shared/SurfaceMesh';

export const PARA_COLORS = { curve: '#00D5E8', point: '#FFD166', tangent: '#F5B84B', normal: '#E879F9', binormal: '#55D6A5', ru: '#F26B6B', rv: '#4FD69C' };

export function CurveScene({ r, t0, t1, clock, show, scale }: { r: (t: number) => V3; t0: number; t1: number; clock: Clock; show: { tangent: boolean; normal: boolean; trace: boolean }; scale: number }) {
  const pts = useMemo(() => {
    const n = 900;
    const out: number[] = [];
    for (let i = 0; i < n; i++) {
      const p = r(t0 + ((t1 - t0) * i) / (n - 1));
      if (p.every(Number.isFinite)) out.push(...p);
    }
    return new Float32Array(out);
  }, [r, t0, t1]);
  const pointRef = useRef<THREE.Mesh>(null);
  const tan = useRef<ArrowHandle>(null);
  const nor = useRef<ArrowHandle>(null);
  const bin = useRef<ArrowHandle>(null);
  const trace = useRef<DynamicLineHandle>(null);
  const buf = useMemo(() => new Float32Array(600 * 3), []);
  useFrame(() => {
    const t = clock.getState().time;
    const p = r(t);
    if (!p.every(Number.isFinite)) return;
    pointRef.current?.position.set(p[0], p[1], p[2]);
    const d1 = curveTangent(r, t, 1e-4);
    const T = vnormalize(d1);
    const L = scale * 0.22;
    tan.current?.set(p, [p[0] + T[0] * L, p[1] + T[1] * L, p[2] + T[2] * L]);
    // principal normal from dT/dt (finite differences); undefined where curvature vanishes
    const Ta = vnormalize(curveTangent(r, t - 1e-3, 1e-4));
    const Tb = vnormalize(curveTangent(r, t + 1e-3, 1e-4));
    const dT = vsub(Tb, Ta);
    const N = vlen(dT) > 1e-7 ? vnormalize(dT) : ([0, 0, 0] as V3);
    nor.current?.set(p, [p[0] + N[0] * L, p[1] + N[1] * L, p[2] + N[2] * L]);
    const B = vcross(T, N);
    bin.current?.set(p, [p[0] + B[0] * L, p[1] + B[1] * L, p[2] + B[2] * L]);
    if (trace.current) {
      const n = 600;
      let c = 0;
      for (let i = 0; i < n; i++) {
        const q = r(t0 + ((t - t0) * i) / (n - 1));
        if (!q.every(Number.isFinite)) continue;
        buf[c++] = q[0]; buf[c++] = q[1]; buf[c++] = q[2];
      }
      trace.current.setPoints(buf, c / 3);
    }
  });
  return (
    <group>
      {pts.length >= 6 && <Tube points={pts} radius={scale * 0.008} color={PARA_COLORS.curve} opacity={show.trace ? 0.35 : 1} />}
      <DynamicLine ref={trace} maxPoints={600} color={PARA_COLORS.point} visible={show.trace} />
      <OnTop>
        <mesh ref={pointRef} scale={scale * 0.022}>
          <sphereGeometry args={[1, 20, 14]} />
          <meshBasicMaterial color={PARA_COLORS.point} toneMapped={false} />
        </mesh>
        {show.tangent && <Arrow ref={tan} color={PARA_COLORS.tangent} shaft={scale * 0.004} head={scale * 0.04} />}
        {show.normal && <Arrow ref={nor} color={PARA_COLORS.normal} shaft={scale * 0.004} head={scale * 0.04} />}
        {show.normal && <Arrow ref={bin} color={PARA_COLORS.binormal} shaft={scale * 0.004} head={scale * 0.04} />}
      </OnTop>
    </group>
  );
}

export function SurfaceParamScene({ r, u: [u0, u1], v: [v0, v1], res, clock, vProbe, show, scale }: { r: (u: number, v: number) => V3; u: [number, number]; v: [number, number]; res: number; clock: Clock; vProbe: number; show: { tangent: boolean; normal: boolean; wire: boolean; trace: boolean }; scale: number }) {
  const nv = Math.max(8, Math.round(res * ((v1 - v0) / (u1 - u0)) * 1.2));
  const nu = res;
  const { positions, colors } = useMemo(() => {
    const positions = new Float32Array(nu * nv * 3);
    const colors = new Float32Array(nu * nv * 3);
    const rgb: [number, number, number] = [0, 0, 0];
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const u = u0 + ((u1 - u0) * i) / (nu - 1);
        const v = v0 + ((v1 - v0) * j) / (nv - 1);
        const p = r(u, v);
        const k = j * nu + i;
        positions.set(p, k * 3);
        colormap(0.15 + 0.8 * (j / (nv - 1)), 'aurora', rgb);
        colors.set(rgb, k * 3);
      }
    return { positions, colors };
  }, [r, u0, u1, v0, v1, nu, nv]);
  const pointRef = useRef<THREE.Mesh>(null);
  const aU = useRef<ArrowHandle>(null);
  const aV = useRef<ArrowHandle>(null);
  const aN = useRef<ArrowHandle>(null);
  const trace = useRef<DynamicLineHandle>(null);
  const buf = useMemo(() => new Float32Array(400 * 3), []);
  useFrame(() => {
    const u = clock.getState().time;
    const p = r(u, vProbe);
    pointRef.current?.position.set(p[0], p[1], p[2]);
    const { ru, rv, normal } = surfacePartials((a, b) => r(a, b), u, vProbe, 1e-4);
    const L = scale * 0.2;
    const nu1 = vlen(ru) > 1e-9 ? vscale(vnormalize(ru), L) : ([0, 0, 0] as V3);
    const nv1 = vlen(rv) > 1e-9 ? vscale(vnormalize(rv), L) : ([0, 0, 0] as V3);
    aU.current?.set(p, [p[0] + nu1[0], p[1] + nu1[1], p[2] + nu1[2]]);
    aV.current?.set(p, [p[0] + nv1[0], p[1] + nv1[1], p[2] + nv1[2]]);
    aN.current?.set(p, [p[0] + normal[0] * L * 1.3, p[1] + normal[1] * L * 1.3, p[2] + normal[2] * L * 1.3]);
    if (trace.current) {
      let c = 0;
      for (let i = 0; i < 400; i++) {
        const q = r(u0 + ((u - u0) * i) / 399, vProbe);
        buf[c++] = q[0]; buf[c++] = q[1]; buf[c++] = q[2];
      }
      trace.current.setPoints(buf, 400);
    }
  });
  return (
    <group>
      <SurfaceMesh nx={nu} ny={nv} positions={positions} colors={colors} opacity={0.88} wire={show.wire} wireEvery={Math.max(1, Math.round(nu / 24))} wireOpacity={0.22} />
      <OnTop>
        <DynamicLine ref={trace} maxPoints={400} color={PARA_COLORS.point} visible={show.trace} />
        <mesh ref={pointRef} scale={scale * 0.02}>
          <sphereGeometry args={[1, 20, 14]} />
          <meshBasicMaterial color={PARA_COLORS.point} toneMapped={false} />
        </mesh>
        {show.tangent && <Arrow ref={aU} color={PARA_COLORS.ru} shaft={scale * 0.004} head={scale * 0.04} />}
        {show.tangent && <Arrow ref={aV} color={PARA_COLORS.rv} shaft={scale * 0.004} head={scale * 0.04} />}
        {show.normal && <Arrow ref={aN} color={PARA_COLORS.normal} shaft={scale * 0.005} head={scale * 0.05} />}
      </OnTop>
    </group>
  );
}
