/**
 * Illustrative two-frame orbital model (NOT an ephemeris).
 *
 * Local (Sun-locked) frame: each planet follows a Keplerian ellipse with the Sun at a focus.
 *   Mean anomaly   M(t) = M0 + k·(2π/T)·t        (k = orbital-rate multiplier; k = 0 freezes orbits)
 *   Kepler         E − e·sin E = M                (solved with Newton's method)
 *   In-plane       p = a(cos E − e),  q = a√(1−e²)·sin E
 *   Inclination    rotates the orbit about the p-axis by i.
 *
 * Orientation: the orbit-plane basis (P, Q, N) is rotated about Z by the tilt α between the
 * orbit normal N and the translation direction +X:
 *   N = (cos α, sin α, 0),  P = (−sin α, cos α, 0),  Q = (0, 0, 1)
 * With α = 0 and e = 0 this reproduces r(t) = (v t, R cos ωt, R sin ωt).
 *
 * Translated frame: r_frame(t) = r_sun(t) + r_local(t), with r_sun(t) = (v t, 0, 0).
 * Units: AU and years. 1 AU/yr ≈ 4.74047 km/s.
 */
export const KM_S_PER_AU_YR = 4.740470463;

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface PlanetParams {
  id: string;
  name: string;
  color: string;
  /** semi-major axis (AU) */
  a: number;
  /** eccentricity 0 ≤ e < 1 */
  e: number;
  /** orbital period (yr) */
  period: number;
  /** initial mean anomaly M0 (rad) */
  phase: number;
  /** inclination relative to the reference orbit plane (deg) */
  inclination: number;
  visible: boolean;
}

export interface FrameParams {
  /** Sun translation speed along +X (AU/yr) */
  vSun: number;
  /** angle between orbit-plane normal and translation direction (deg) */
  tilt: number;
  /** orbital-rate multiplier k */
  rate: number;
}

/** Solve Kepler's equation E − e sin E = M for E (Newton–Raphson, robust starting guess). */
export function solveKepler(M: number, e: number, tol = 1e-13): number {
  if (e === 0) return M;
  const twoPi = 2 * Math.PI;
  const Mw = M - twoPi * Math.floor((M + Math.PI) / twoPi); // wrap to [−π, π)
  let E = e < 0.8 ? Mw : Math.PI * Math.sign(Mw || 1);
  for (let i = 0; i < 50; i++) {
    const f = E - e * Math.sin(E) - Mw;
    const fp = 1 - e * Math.cos(E);
    const d = f / fp;
    E -= d;
    if (Math.abs(d) < tol) break;
  }
  return E + (M - Mw);
}

export function meanMotion(p: PlanetParams, frame: FrameParams): number {
  return (frame.rate * 2 * Math.PI) / p.period;
}

function basis(tiltDeg: number) {
  const al = (tiltDeg * Math.PI) / 180;
  const N: Vec3 = { x: Math.cos(al), y: Math.sin(al), z: 0 };
  const P: Vec3 = { x: -Math.sin(al), y: Math.cos(al), z: 0 };
  const Q: Vec3 = { x: 0, y: 0, z: 1 };
  return { N, P, Q };
}

function compose(p: number, q: number, n: number, tiltDeg: number): Vec3 {
  const { N, P, Q } = basis(tiltDeg);
  return {
    x: p * P.x + q * Q.x + n * N.x,
    y: p * P.y + q * Q.y + n * N.y,
    z: p * P.z + q * Q.z + n * N.z,
  };
}

/** In-plane coordinates (p, q) and their time derivatives. */
function inPlane(p: PlanetParams, frame: FrameParams, t: number) {
  const n = meanMotion(p, frame);
  const M = p.phase + n * t;
  const E = solveKepler(M, p.e);
  const b = p.a * Math.sqrt(1 - p.e * p.e);
  const Edot = n / (1 - p.e * Math.cos(E));
  return {
    p: p.a * (Math.cos(E) - p.e),
    q: b * Math.sin(E),
    pd: -p.a * Math.sin(E) * Edot,
    qd: b * Math.cos(E) * Edot,
    E,
    M,
  };
}

/** Position in the Sun-locked (local) frame, AU. */
export function localPosition(p: PlanetParams, frame: FrameParams, t: number): Vec3 {
  const s = inPlane(p, frame, t);
  const i = (p.inclination * Math.PI) / 180;
  return compose(s.p, s.q * Math.cos(i), s.q * Math.sin(i), frame.tilt);
}

/** Velocity in the Sun-locked frame, AU/yr. */
export function localVelocity(p: PlanetParams, frame: FrameParams, t: number): Vec3 {
  const s = inPlane(p, frame, t);
  const i = (p.inclination * Math.PI) / 180;
  return compose(s.pd, s.qd * Math.cos(i), s.qd * Math.sin(i), frame.tilt);
}

export function sunPosition(frame: FrameParams, t: number): Vec3 {
  return { x: frame.vSun * t, y: 0, z: 0 };
}

/** Position in the translated frame: r_sun(t) + r_local(t). */
export function translatedPosition(p: PlanetParams, frame: FrameParams, t: number): Vec3 {
  const l = localPosition(p, frame, t);
  return { x: l.x + frame.vSun * t, y: l.y, z: l.z };
}

export function translatedVelocity(p: PlanetParams, frame: FrameParams, t: number): Vec3 {
  const v = localVelocity(p, frame, t);
  return { x: v.x + frame.vSun, y: v.y, z: v.z };
}

export const norm = (v: Vec3) => Math.hypot(v.x, v.y, v.z);

/** Sample a trajectory over [t0, t1] into an interleaved Float32Array (math coordinates). */
export function sampleTrajectory(fn: (t: number) => Vec3, t0: number, t1: number, n: number, out?: Float32Array): Float32Array {
  const arr = out && out.length >= n * 3 ? out : new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? t1 : t0 + ((t1 - t0) * i) / (n - 1);
    const v = fn(t);
    arr[i * 3] = v.x;
    arr[i * 3 + 1] = v.y;
    arr[i * 3 + 2] = v.z;
  }
  return arr;
}

/** Approximate J2000 mean elements (rounded) — used for an illustrative, not ephemeris-grade, model. */
export const DEFAULT_PLANETS: PlanetParams[] = [
  { id: 'mercury', name: 'Mercury', color: '#B9B4AE', a: 0.387, e: 0.206, period: 0.241, phase: 0.6, inclination: 7.0, visible: true },
  { id: 'venus', name: 'Venus', color: '#F5B84B', a: 0.723, e: 0.007, period: 0.615, phase: 2.2, inclination: 3.39, visible: true },
  { id: 'earth', name: 'Earth', color: '#4FA3FF', a: 1.0, e: 0.017, period: 1.0, phase: 0, inclination: 0, visible: true },
  { id: 'mars', name: 'Mars', color: '#F07155', a: 1.524, e: 0.093, period: 1.881, phase: 4.1, inclination: 1.85, visible: true },
];

/** Kepler's third law in solar units: T[yr] = a[AU]^{3/2} */
export const keplerPeriod = (a: number) => Math.pow(a, 1.5);
