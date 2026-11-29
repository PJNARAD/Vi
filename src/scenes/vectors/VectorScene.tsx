import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import { type Field, type V3, inBounds, integrateStreamline, integrateTrajectory, isFiniteV, rk4Step, vlen } from '../../math/vectors';
import { colormap } from '../../math/colormap';
import type { Clock } from '../../store/clock';
import { ArrowField } from '../shared/SurfaceMesh';
import { DynamicLine, type DynamicLineHandle, Marker, OnTop, Polyline } from '../shared/primitives';
import { eventToMath } from '../shared/Viewport';

export const VEC_COLORS = { stream: '#00D5E8', particle: '#F3F6FA', trajectory: '#FFD166', streamAt: '#E879F9' };

export interface VectorSceneProps {
  F: Field;
  dims: 2 | 3;
  L: number;
  density: number;
  scaleMode: 'normalized' | 'proportional';
  t: number;
  timeDependent: boolean;
  show: { arrows: boolean; streamlines: boolean; particles: boolean; trajectory: boolean };
  seeds: number;
  nParticles: number;
  clock: Clock;
  p0: V3;
  duration: number;
  onPick: (x: number, y: number) => void;
  maxMagRef: { current: number };
}

const HIST = 14;

function Particles({ F, L, dims, n, clock }: { F: Field; L: number; dims: 2 | 3; n: number; clock: Clock }) {
  const line = useRef<DynamicLineHandle>(null);
  const state = useMemo(() => {
    const rnd = () => (Math.random() * 2 - 1) * L;
    const pos: V3[] = Array.from({ length: n }, () => [rnd(), rnd(), dims === 3 ? rnd() : 0]);
    const hist = pos.map((p) => Array.from({ length: HIST }, () => [...p] as V3));
    const age = pos.map(() => Math.random() * 6);
    return { pos, hist, age, rnd, head: 0, last: clock.getState().time, buf: new Float32Array(n * (HIST - 1) * 6) };
  }, [n, L, dims, clock]);
  const bounds = useMemo(() => ({ min: [-L, -L, dims === 3 ? -L : -0.01] as V3, max: [L, L, dims === 3 ? L : 0.01] as V3 }), [L, dims]);
  useFrame(() => {
    const c = clock.getState();
    let dt = c.time - state.last;
    state.last = c.time;
    if (!Number.isFinite(dt) || Math.abs(dt) > 0.25) dt = 0; // scrub/loop jump → no smear
    if (dt !== 0) {
      state.head = (state.head + 1) % HIST;
      for (let i = 0; i < n; i++) {
        let p = rk4Step(F, state.pos[i], c.time - dt, dt);
        state.age[i] += Math.abs(dt);
        if (!isFiniteV(p) || !inBounds(p, bounds) || state.age[i] > 6 || vlen(F(p[0], p[1], p[2], c.time)) > 40) {
          p = [state.rnd(), state.rnd(), dims === 3 ? state.rnd() : 0];
          for (let h = 0; h < HIST; h++) state.hist[i][h] = [...p] as V3;
          state.age[i] = 0;
        }
        state.pos[i] = p;
        state.hist[i][state.head] = p;
      }
    }
    let k = 0;
    for (let i = 0; i < n; i++) {
      for (let s = 0; s < HIST - 1; s++) {
        const a = state.hist[i][(state.head - s + HIST) % HIST];
        const b = state.hist[i][(state.head - s - 1 + HIST) % HIST];
        state.buf[k++] = a[0]; state.buf[k++] = a[1]; state.buf[k++] = a[2] + 0.005;
        state.buf[k++] = b[0]; state.buf[k++] = b[1]; state.buf[k++] = b[2] + 0.005;
      }
    }
    line.current?.setPoints(state.buf, k / 3);
  });
  return <DynamicLine ref={line} maxPoints={Math.max(2, n * (HIST - 1) * 2)} color={VEC_COLORS.particle} opacity={0.55} segments />;
}

function MovingMarker({ path, duration, dt, clock }: { path: V3[]; duration: number; dt: number; clock: Clock }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(() => {
    if (!ref.current || path.length < 2) return;
    const t = clock.getState().time % duration;
    const f = Math.min(t / dt, path.length - 1.000001);
    const i = Math.min(path.length - 2, Math.floor(f));
    const u = f - i;
    const a = path[i], b = path[i + 1];
    ref.current.position.set(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u);
  });
  return <Marker ref={ref} color={VEC_COLORS.trajectory} radius={0.07} />;
}

export function VectorScene({ F, dims, L, density, scaleMode, t, show, seeds, nParticles, clock, p0, duration, onPick, maxMagRef }: VectorSceneProps) {
  const bounds = useMemo(() => ({ min: [-L, -L, dims === 3 ? -L : -0.01] as V3, max: [L, L, dims === 3 ? L : 0.01] as V3 }), [L, dims]);
  const arrows = useMemo(() => {
    const n = density;
    const nz = dims === 3 ? Math.max(3, Math.round(n / 2)) : 1;
    const count = n * n * nz;
    const origins = new Float32Array(count * 3);
    const vectors = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const mags: number[] = [];
    const sp = (2 * L) / (n - 1);
    const spz = nz > 1 ? (2 * L) / (nz - 1) : 0;
    let c = 0;
    const raw: V3[] = [];
    for (let kz = 0; kz < nz; kz++)
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const p: V3 = [-L + i * sp, -L + j * sp, nz > 1 ? -L + kz * spz : 0];
          const f = F(p[0], p[1], p[2], t);
          origins.set(p, c * 3);
          raw.push(f);
          if (isFiniteV(f)) mags.push(vlen(f));
          c++;
        }
    mags.sort((a, b) => a - b);
    const ref = mags.length ? mags[Math.min(mags.length - 1, Math.floor(mags.length * 0.95))] : 1;
    const maxMag = mags.length ? mags[mags.length - 1] : 0;
    maxMagRef.current = maxMag;
    const rgb: [number, number, number] = [0, 0, 0];
    const len0 = sp * (dims === 3 ? 0.55 : 0.8);
    for (let q = 0; q < count; q++) {
      const f = raw[q];
      const m = vlen(f);
      if (!isFiniteV(f) || m < 1e-12) { vectors.set([0, 0, 0], q * 3); continue; }
      const len = scaleMode === 'normalized' ? len0 : Math.min(len0 * 1.25, (len0 * m) / (ref || 1));
      vectors.set([(f[0] / m) * len, (f[1] / m) * len, (f[2] / m) * len], q * 3);
      colormap(Math.min(1, m / (ref || 1)) * 0.92 + 0.08, 'viridis', rgb);
      colors.set(rgb, q * 3);
    }
    return { origins, vectors, colors, count, shaft: sp * 0.035, refMag: ref };
  }, [F, t, L, density, dims, scaleMode, maxMagRef]);

  const streams = useMemo(() => {
    if (!show.streamlines) return null;
    const out: number[] = [];
    const m = dims === 3 ? Math.max(2, Math.round(seeds * 0.6)) : seeds;
    const layers = dims === 3 ? [-L * 0.5, 0, L * 0.5] : [0];
    for (const z of layers)
      for (let j = 0; j < m; j++)
        for (let i = 0; i < m; i++) {
          const seed: V3 = [-L + ((i + 0.5) * 2 * L) / m, -L + ((j + 0.5) * 2 * L) / m, z];
          const pts = integrateStreamline(F, seed, t, L / 60, dims === 3 ? 160 : 260, bounds);
          for (let q = 1; q < pts.length; q++) out.push(...pts[q - 1], ...pts[q]);
        }
    return new Float32Array(out);
  }, [show.streamlines, seeds, F, t, L, dims, bounds]);

  const plane = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const trajSteps = Math.min(4000, Math.max(200, Math.round(duration * 120)));
  const traj = useMemo(() => (show.trajectory ? integrateTrajectory(F, p0, 0, duration, trajSteps, bounds) : null), [show.trajectory, F, p0, duration, trajSteps, bounds]);
  const box = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(2 * L, 2 * L, 2 * L)), [L]);
  useEffect(() => () => box.dispose(), [box]);
  useEffect(() => () => plane.dispose(), [plane]);
  const trajPts = useMemo(() => (traj ? new Float32Array(traj.flatMap((p) => [p[0], p[1], p[2] + 0.01])) : null), [traj]);
  const streamAt = useMemo(() => (show.trajectory ? integrateStreamline(F, p0, t, L / 80, 400, bounds) : null), [show.trajectory, F, p0, t, L, bounds]);
  const streamAtPts = useMemo(() => (streamAt ? new Float32Array(streamAt.flatMap((p) => [p[0], p[1], p[2] + 0.012])) : null), [streamAt]);

  return (
    <group>
      <mesh geometry={plane} scale={[2 * L, 2 * L, 1]} position={[0, 0, -0.005]} onClick={(e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); const m = eventToMath('z-up', e.point); onPick(m[0], m[1]); }}>
        <meshBasicMaterial color="#11151D" transparent opacity={dims === 3 ? 0.25 : 0.6} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      {dims === 3 && <lineSegments geometry={box}><lineBasicMaterial color="#8FA3BF" transparent opacity={0.18} /></lineSegments>}
      {show.arrows && <ArrowField origins={arrows.origins} vectors={arrows.vectors} colors={arrows.colors} count={arrows.count} shaft={arrows.shaft} />}
      {streams && <Polyline points={streams} color={VEC_COLORS.stream} opacity={0.45} segments />}
      {show.particles && nParticles > 0 && <Particles F={F} L={L} dims={dims} n={nParticles} clock={clock} />}
      {trajPts && trajPts.length >= 6 && (
        <OnTop>
          <Polyline points={trajPts} color={VEC_COLORS.trajectory} />
          {streamAtPts && streamAtPts.length >= 6 && <Polyline points={streamAtPts} color={VEC_COLORS.streamAt} dashed dashSize={0.1} gapSize={0.07} />}
          <Marker position={p0} color={VEC_COLORS.trajectory} radius={0.05} />
          {traj && <MovingMarker path={traj} duration={duration} dt={duration / trajSteps} clock={clock} />}
        </OnTop>
      )}
    </group>
  );
}
