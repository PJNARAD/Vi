/**
 * Waveform / Euler helix model.
 * Axis convention (documented in the UI):
 *   X = parameter t,  Y = A·sin(ωt + φ)  (imaginary part),  Z = A·cos(ωt + φ)  (real part).
 * A·e^{i(ωt+φ)} = A·cos(ωt+φ) + i·A·sin(ωt+φ)
 */
export interface WaveParams {
  A: number;
  omega: number;
  phi: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export function sineComponent(t: number, p: WaveParams): number {
  return p.A * Math.sin(p.omega * t + p.phi);
}

export function cosineComponent(t: number, p: WaveParams): number {
  return p.A * Math.cos(p.omega * t + p.phi);
}

export function helixPoint(t: number, p: WaveParams): Vec3 {
  const theta = p.omega * t + p.phi;
  return { x: t, y: p.A * Math.sin(theta), z: p.A * Math.cos(theta) };
}

/** dr/dt = (1, Aω cos(ωt+φ), −Aω sin(ωt+φ)) */
export function helixTangent(t: number, p: WaveParams): Vec3 {
  const theta = p.omega * t + p.phi;
  return { x: 1, y: p.A * p.omega * Math.cos(theta), z: -p.A * p.omega * Math.sin(theta) };
}

/** Complex value A e^{i(ωt+φ)} as (re, im) = (cos part, sin part). */
export function complexValue(t: number, p: WaveParams): { re: number; im: number } {
  const theta = p.omega * t + p.phi;
  return { re: p.A * Math.cos(theta), im: p.A * Math.sin(theta) };
}

/** Period of the oscillation in t (infinite when ω = 0). */
export function period(p: WaveParams): number {
  return p.omega === 0 ? Infinity : (2 * Math.PI) / Math.abs(p.omega);
}

/** Interleaved xyz samples of the helix over [t0, t1]. */
export function sampleHelix(t0: number, t1: number, n: number, p: WaveParams): Float32Array {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const t = t0 + ((t1 - t0) * i) / (n - 1);
    const pt = helixPoint(t, p);
    out[i * 3] = pt.x;
    out[i * 3 + 1] = pt.y;
    out[i * 3 + 2] = pt.z;
  }
  return out;
}

/** Arc length of the helix between t0 and t1 (closed form): sqrt(1 + A²ω²)·|t1 − t0| */
export function helixArcLength(t0: number, t1: number, p: WaveParams): number {
  return Math.sqrt(1 + p.A * p.A * p.omega * p.omega) * Math.abs(t1 - t0);
}
