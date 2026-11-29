import { bool, custom, defineParams, enumOf, num } from '../../store/params';
import { createClock } from '../../store/clock';
import { DEFAULT_PLANETS, type PlanetParams } from '../../math/orbit';

/** Editable orbital elements per planet: a, e, period, phase, inclination, visible. */
export type PlanetEdit = Pick<PlanetParams, 'a' | 'e' | 'period' | 'phase' | 'inclination' | 'visible'>;

const n = (v: number) => String(Number(v.toPrecision(6)));
const encode = (list: PlanetEdit[]) => list.map((p) => [p.a, p.e, p.period, p.phase, p.inclination].map(n).join('_') + `_${p.visible ? 1 : 0}`).join('~');
const decode = (s: string): PlanetEdit[] | null => {
  const parts = s.split('~');
  if (parts.length !== DEFAULT_PLANETS.length) return null;
  const out: PlanetEdit[] = [];
  for (const part of parts) {
    const f = part.split('_').map(Number);
    if (f.length !== 6 || f.some((x) => !Number.isFinite(x))) return null;
    const [a, e, period, phase, inclination, vis] = f;
    if (a < 0.1 || a > 5 || e < 0 || e > 0.9 || period < 0.05 || period > 20 || Math.abs(phase) > 100 || Math.abs(inclination) > 90) return null;
    out.push({ a, e, period, phase, inclination, visible: vis === 1 });
  }
  return out;
};

export const DEFAULT_EDITS: PlanetEdit[] = DEFAULT_PLANETS.map(({ a, e, period, phase, inclination, visible }) => ({ a, e, period, phase, inclination, visible }));

export const orbitParams = defineParams({
  view: enumOf(['split', 'local', 'translated'] as const, 'split'),
  vSun: num(2.5, 0, 10, 0.1),
  tilt: num(0, 0, 90, 1),
  rate: num(1, -2, 2, 0.05),
  trail: num(2, 0.1, 10, 0.1),
  persist: bool(false),
  planets: custom<PlanetEdit[]>(DEFAULT_EDITS, encode, decode),
  focus: num(2, 0, 3, 1, true),
  kepler: bool(true),
  orbits: bool(true),
  trails: bool(true),
  sunTrail: bool(true),
  velocity: bool(false),
  radius: bool(true),
  labels: bool(true),
  follow: bool(true),
  grid: bool(true),
});

export const orbitClock = createClock({ min: 0, max: 60, speed: 0.5, loop: false, initial: 0 });
