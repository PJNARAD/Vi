import { useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useSettingsStore } from '../../store/useSettingsStore';
import { AXIS_COLORS, SEMANTIC } from './colors';
import { Polyline, Arrow, Marker } from './primitives';
import { TextSprite } from './TextSprite';

export type Range = [number, number];

export interface AxesConfig {
  x: Range;
  y: Range;
  z: Range;
  labels?: { x?: string; y?: string; z?: string };
  /** explicit tick step per axis (auto "nice" step otherwise) */
  step?: { x?: number; y?: number; z?: number };
  /** plane that carries the reference grid (math coordinates) */
  grid?: 'xy' | 'xz' | 'yz' | 'none';
  /** grid extents (defaults to the axis ranges of that plane) */
  gridRange?: { u: Range; v: Range };
  hide?: { x?: boolean; y?: boolean; z?: boolean };
  /** world size of tick labels */
  labelSize?: number;
  /** format tick values (e.g. as multiples of π) */
  format?: { x?: (v: number) => string; y?: (v: number) => string; z?: (v: number) => string };
}

/** 1–2–5 "nice" tick step giving roughly `target` ticks over the range. */
export function niceStep(span: number, target = 6): number {
  if (!(span > 0) || !Number.isFinite(span)) return 1;
  const raw = span / target;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const nice = norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10;
  return nice * mag;
}

export function ticks(range: Range, step: number): number[] {
  const out: number[] = [];
  const start = Math.ceil(range[0] / step - 1e-9) * step;
  for (let v = start; v <= range[1] + 1e-9 && out.length < 60; v += step) out.push(Math.abs(v) < step * 1e-6 ? 0 : v);
  return out;
}

function defaultFormat(step: number) {
  const decimals = Math.max(0, Math.min(4, -Math.floor(Math.log10(step) + 1e-9)));
  return (v: number) => v.toFixed(decimals).replace('-', '−');
}

type AxisKey = 'x' | 'y' | 'z';
const AXES: AxisKey[] = ['x', 'y', 'z'];
const UNIT: Record<AxisKey, [number, number, number]> = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
/** perpendicular offset direction for tick labels */
const LABEL_OFFSET: Record<AxisKey, [number, number, number]> = { x: [0, -1, 0], y: [-1, 0, 0], z: [-1, 0, 0] };

const add = (a: [number, number, number], b: [number, number, number], k = 1): [number, number, number] => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const scale = (a: [number, number, number], k: number): [number, number, number] => [a[0] * k, a[1] * k, a[2] * k];

/** Coordinate axes, ticks, labels, origin marker and a reference grid — all in math coordinates. */
export function Axes(cfg: AxesConfig) {
  const showAxes = useSettingsStore((s) => s.showAxes);
  const showGrid = useSettingsStore((s) => s.showGrid);
  const showTicks = useSettingsStore((s) => s.showTickLabels);
  const labelSize = cfg.labelSize ?? 0.28;

  const steps = useMemo(() => {
    const o = {} as Record<AxisKey, number>;
    for (const a of AXES) o[a] = cfg.step?.[a] ?? niceStep(cfg[a][1] - cfg[a][0]);
    return o;
  }, [cfg]);

  const tickSegments = useMemo(() => {
    const segs: number[] = [];
    for (const a of AXES) {
      if (cfg.hide?.[a]) continue;
      const tickLen = labelSize * 0.35;
      const off = LABEL_OFFSET[a];
      for (const v of ticks(cfg[a], steps[a])) {
        if (v === 0) continue;
        const p = scale(UNIT[a], v);
        const q = add(p, off, tickLen);
        segs.push(...p, ...q);
      }
    }
    return new Float32Array(segs);
  }, [cfg, steps, labelSize]);

  const grid = useMemo(() => {
    const plane = cfg.grid ?? 'none';
    if (plane === 'none') return null;
    const [ua, va]: [AxisKey, AxisKey] = plane === 'xy' ? ['x', 'y'] : plane === 'xz' ? ['x', 'z'] : ['y', 'z'];
    const uR = cfg.gridRange?.u ?? cfg[ua];
    const vR = cfg.gridRange?.v ?? cfg[va];
    const su = steps[ua];
    const sv = steps[va];
    const major: number[] = [];
    const minor: number[] = [];
    const put = (arr: number[], u: number, v: number) => {
      const p: [number, number, number] = [0, 0, 0];
      p[AXES.indexOf(ua)] = u;
      p[AXES.indexOf(va)] = v;
      arr.push(...p);
    };
    for (const u of ticks(uR, su)) {
      put(major, u, vR[0]);
      put(major, u, vR[1]);
    }
    for (const v of ticks(vR, sv)) {
      put(major, uR[0], v);
      put(major, uR[1], v);
    }
    const mu = su / 5;
    const mv = sv / 5;
    if ((uR[1] - uR[0]) / mu < 160 && (vR[1] - vR[0]) / mv < 160) {
      for (const u of ticks(uR, mu)) {
        put(minor, u, vR[0]);
        put(minor, u, vR[1]);
      }
      for (const v of ticks(vR, mv)) {
        put(minor, uR[0], v);
        put(minor, uR[1], v);
      }
    }
    return { major: new Float32Array(major), minor: new Float32Array(minor) };
  }, [cfg, steps]);

  const axisLines = useMemo(() => {
    const o = {} as Record<AxisKey, Float32Array>;
    for (const a of AXES) {
      const lo = scale(UNIT[a], cfg[a][0]);
      const hi = scale(UNIT[a], cfg[a][1]);
      o[a] = new Float32Array([...lo, ...hi]);
    }
    return o;
  }, [cfg]);

  return (
    <group>
      {showGrid && grid && (
        <>
          <Polyline points={grid.minor} color={SEMANTIC.grid} opacity={0.07} segments />
          <Polyline points={grid.major} color={SEMANTIC.grid} opacity={0.17} segments />
        </>
      )}
      {showAxes && (
        <>
          {AXES.map((a) =>
            cfg.hide?.[a] ? null : (
              <group key={a}>
                <Polyline points={axisLines[a]} color={AXIS_COLORS[a]} opacity={0.9} />
                {cfg[a][1] > 0 && <Arrow from={scale(UNIT[a], Math.max(cfg[a][1] - labelSize * 0.9, cfg[a][0]))} to={scale(UNIT[a], cfg[a][1] + labelSize * 0.25)} color={AXIS_COLORS[a]} shaft={0.0001} head={labelSize * 1.1} />}
                <EndOnHider axis={UNIT[a]}><TextSprite text={cfg.labels?.[a] ?? a.toUpperCase()} position={add(scale(UNIT[a], cfg[a][1] + labelSize * 1.3), [0, 0, 0])} color={AXIS_COLORS[a]} size={labelSize * 1.35} weight={700} minPx={12} maxPx={22} /></EndOnHider>
              </group>
            ),
          )}
          <Polyline points={tickSegments} color={SEMANTIC.textDim} opacity={0.6} segments />
          {showTicks &&
            AXES.map((a) => {
              if (cfg.hide?.[a]) return null;
              const f = cfg.format?.[a] ?? defaultFormat(steps[a]);
              return <EndOnHider key={a} axis={UNIT[a]}>{ticks(cfg[a], steps[a])
                .filter((v) => v !== 0 && v < cfg[a][1] - steps[a] * 0.35)
                .map((v) => <TextSprite key={`${a}${v}`} text={f(v)} position={add(scale(UNIT[a], v), LABEL_OFFSET[a], labelSize * 1.25)} size={labelSize} color={SEMANTIC.textDim} minPx={9} maxPx={14} />)}</EndOnHider>;
            })}
          <Marker color="#F3F6FA" radius={labelSize * 0.16} emissive={0.2} />
          {showTicks && <TextSprite text="0" position={[-labelSize * 0.9, -labelSize * 0.9, 0]} size={labelSize} color={SEMANTIC.textDim} />}
        </>
      )}
    </group>
  );
}

const _dir = new THREE.Vector3();
const _axisW = new THREE.Vector3();
/** Hides its children when the camera looks (nearly) along `axis`, where tick labels would pile on one point. */
function EndOnHider({ axis, children }: { axis: readonly number[]; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ camera }) => {
    if (!ref.current) return;
    camera.getWorldDirection(_dir);
    _axisW.set(axis[0], axis[1], axis[2]).transformDirection(ref.current.matrixWorld);
    ref.current.visible = Math.abs(_dir.dot(_axisW)) < 0.97;
  });
  return <group ref={ref}>{children}</group>;
}
