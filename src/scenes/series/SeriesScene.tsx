import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import { DynamicLine, type DynamicLineHandle, Marker, Polyline } from '../shared/primitives';
import { TextSprite } from '../shared/TextSprite';
import type { Clock } from '../../store/clock';

export const SERIES_COLORS = { target: '#F3F6FA', sum: '#00D5E8', component: '#E879F9', error: '#F5B84B', spectrum: '#FFD166', band: '#55D6A5' };
const SAMPLES = 480;

/** Segment pairs for y = f(x); gaps where f is undefined, outside [yLo, yHi], or jumps by more than `jump`. */
export function curveSegments(f: (x: number) => number, x0: number, x1: number, n: number, z: number, yLo: number, yHi: number, jump = Infinity, out?: Float32Array): { data: Float32Array; count: number } {
  const data = out ?? new Float32Array((n - 1) * 6);
  let c = 0;
  let px = x0;
  let py = f(x0);
  for (let i = 1; i < n; i++) {
    const x = x0 + ((x1 - x0) * i) / (n - 1);
    const y = f(x);
    const ok = Number.isFinite(py) && Number.isFinite(y) && Math.abs(y - py) <= jump;
    if (ok) {
      // clip the segment to the visible y band
      let ax = px, ay = py, bx = x, by = y;
      const clipT = (yy: number, y0: number, y1: number) => (yy - y0) / (y1 - y0);
      if ((ay < yLo && by < yLo) || (ay > yHi && by > yHi)) {
        px = x;
        py = y;
        continue;
      }
      if (ay < yLo || ay > yHi) {
        const yy = ay < yLo ? yLo : yHi;
        const t = clipT(yy, ay, by);
        ax = ax + (bx - ax) * t;
        ay = yy;
      }
      if (by < yLo || by > yHi) {
        const yy = by < yLo ? yLo : yHi;
        const t = clipT(yy, py, by);
        bx = px + (bx - px) * t;
        by = yy;
      }
      data[c++] = ax; data[c++] = ay; data[c++] = z;
      data[c++] = bx; data[c++] = by; data[c++] = z;
    }
    px = x;
    py = y;
  }
  return { data, count: c / 3 };
}

export interface Slice {
  index: number;
  f: (x: number) => number;
  amplitude: number;
  zero: boolean;
}

export interface SeriesSceneProps {
  x: [number, number];
  y: [number, number];
  target: (x: number) => number;
  partial: (x: number, n: number) => number;
  slices: Slice[];
  clock: Clock;
  spacing: number;
  flat: boolean;
  jump: number;
  show: { components: boolean; sum: boolean; target: boolean; error: boolean; spectrum: boolean };
  bands: Array<[number, number]>;
  probe: number;
  indexLabel: string;
}

function SliceLine({ s, x, y, z, jump, color, visible }: { s: Slice; x: [number, number]; y: [number, number]; z: number; jump: number; color: string; visible: boolean }) {
  const pts = useMemo(() => {
    const r = curveSegments(s.f, x[0], x[1], 260, z, y[0], y[1], jump);
    return r.data.slice(0, r.count * 3);
  }, [s, x, y, z, jump]);
  return <Polyline points={pts} color={color} opacity={0.85} segments visible={visible && pts.length > 0} />;
}

export function SeriesScene({ x, y, target, partial, slices, clock, spacing, flat, jump, show, bands, probe, indexLabel }: SeriesSceneProps) {
  const sumRef = useRef<DynamicLineHandle>(null);
  const errRef = useRef<DynamicLineHandle>(null);
  const probeRef = useRef<THREE.Mesh>(null);
  const buf = useMemo(() => new Float32Array((SAMPLES - 1) * 6), []);
  const ebuf = useMemo(() => new Float32Array((SAMPLES - 1) * 6), []);
  const lastN = useRef(-1);
  const slicesRef = useRef<Array<THREE.Object3D | null>>([]);
  const z = (k: number) => (flat ? 0 : -(k + 1) * spacing);

  useEffect(() => {
    lastN.current = -1;
  }, [target, partial, x, y, jump, show.error]);

  useFrame(() => {
    const n = clock.getState().time;
    if (Math.abs(n - lastN.current) < 1e-6) return;
    lastN.current = n;
    if (sumRef.current) {
      const r = curveSegments((xx) => partial(xx, n), x[0], x[1], SAMPLES, 0.002, y[0], y[1], jump * 4, buf);
      sumRef.current.setPoints(r.data, r.count);
    }
    if (errRef.current && show.error) {
      const r = curveSegments((xx) => Math.abs(target(xx) - partial(xx, n)), x[0], x[1], SAMPLES, 0.004, y[0], y[1], Infinity, ebuf);
      errRef.current.setPoints(r.data, r.count);
    }
    const pv = partial(probe, n);
    if (probeRef.current) {
      probeRef.current.position.set(probe, Math.max(y[0], Math.min(y[1], pv)), 0.01);
      probeRef.current.visible = Number.isFinite(pv);
    }
    slicesRef.current.forEach((o, i) => {
      if (!o) return;
      const k = slices[i].index;
      o.visible = k <= Math.ceil(n - 1e-9);
    });
  });

  const targetPts = useMemo(() => {
    const r = curveSegments(target, x[0], x[1], SAMPLES, 0, y[0], y[1], jump);
    return r.data.slice(0, r.count * 3);
  }, [target, x, y, jump]);

  const bandMeshes = bands.map(([a, b], i) => {
    const lo = Math.max(x[0], a);
    const hi = Math.min(x[1], b);
    if (!(hi > lo)) return null;
    return (
      <mesh key={i} position={[(lo + hi) / 2, (y[0] + y[1]) / 2, -0.004]}>
        <planeGeometry args={[hi - lo, y[1] - y[0]]} />
        <meshBasicMaterial color={SERIES_COLORS.band} transparent opacity={0.06} depthWrite={false} toneMapped={false} />
      </mesh>
    );
  });

  const maxAmp = Math.max(1e-9, ...slices.map((s) => s.amplitude));
  const specX = x[0] - 0.5;

  return (
    <group>
      {bandMeshes}
      {/* front frame: zero line */}
      <Polyline points={[x[0], 0, 0, x[1], 0, 0]} color="#8FA3BF" opacity={0.35} />
      {show.target && targetPts.length > 0 && <Polyline points={targetPts} color={SERIES_COLORS.target} opacity={0.9} segments />}
      <DynamicLine ref={sumRef} maxPoints={(SAMPLES - 1) * 2} color={SERIES_COLORS.sum} segments visible={show.sum} />
      <DynamicLine ref={errRef} maxPoints={(SAMPLES - 1) * 2} color={SERIES_COLORS.error} segments visible={show.error} />
      <Marker ref={probeRef} color="#FFD166" radius={0.07} />
      {show.components &&
        slices.map((s, i) => (
          <group key={s.index} ref={(o) => { slicesRef.current[i] = o; }}>
            {!s.zero && <SliceLine s={s} x={x} y={y} z={z(s.index)} jump={jump} color={SERIES_COLORS.component} visible />}
            {!flat && <Polyline points={[x[0], 0, z(s.index), x[1], 0, z(s.index)]} color="#8FA3BF" opacity={s.zero ? 0.08 : 0.18} />}
            {!flat && show.spectrum && !s.zero && <Polyline points={[specX, 0, z(s.index), specX, (s.amplitude / maxAmp) * Math.min(1.5, y[1] * 0.8), z(s.index)]} color={SERIES_COLORS.spectrum} />}
            {!flat && !s.zero && <TextSprite text={`${indexLabel}=${s.index}`} position={[x[1] + 0.45, 0, z(s.index)]} color="#A8B2C1" size={0.18} minPx={9} maxPx={12} />}
          </group>
        ))}
      {!flat && <TextSprite text="Σ (sum)" position={[x[1] + 0.5, 0, 0]} color={SERIES_COLORS.sum} size={0.2} weight={700} minPx={10} maxPx={14} />}
    </group>
  );
}

