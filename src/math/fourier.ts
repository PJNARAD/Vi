/**
 * Fourier series on the period interval [−π, π]:
 *   f(x) ~ a0/2 + Σ_{n≥1} (a_n cos(nx) + b_n sin(nx))
 *   a_n = (1/π) ∫_{−π}^{π} f(x) cos(nx) dx,   b_n = (1/π) ∫_{−π}^{π} f(x) sin(nx) dx
 */
export type FourierPresetId = 'sine' | 'square' | 'triangle' | 'sawtooth' | 'custom';

export interface FourierCoefficients {
  /** a[0] holds a0 (the series uses a0/2) */
  a: number[];
  b: number[];
}

export interface FourierPreset {
  id: Exclude<FourierPresetId, 'custom'>;
  label: string;
  tex: string;
  f: (x: number) => number;
  /** exact closed-form coefficients */
  exact: (N: number) => FourierCoefficients;
  coefficientTex: string;
  discontinuous: boolean;
}

/** Reduce x to the principal period (−π, π]. */
export function wrapToPeriod(x: number): number {
  const twoPi = 2 * Math.PI;
  let y = ((x + Math.PI) % twoPi + twoPi) % twoPi - Math.PI;
  if (y === -Math.PI) y = Math.PI;
  return y;
}

const zeros = (N: number) => new Array<number>(N + 1).fill(0);

export const FOURIER_PRESETS: Record<FourierPreset['id'], FourierPreset> = {
  sine: {
    id: 'sine',
    label: 'Sine',
    tex: 'f(x)=\\sin x',
    f: (x) => Math.sin(x),
    exact: (N) => {
      const b = zeros(N);
      if (N >= 1) b[1] = 1;
      return { a: zeros(N), b };
    },
    coefficientTex: 'b_1 = 1,\\ \\text{all others } 0',
    discontinuous: false,
  },
  square: {
    id: 'square',
    label: 'Square',
    tex: 'f(x)=\\operatorname{sgn}(\\sin x)',
    f: (x) => {
      const y = wrapToPeriod(x);
      return y === 0 || Math.abs(y) === Math.PI ? 0 : y > 0 ? 1 : -1;
    },
    exact: (N) => {
      const b = zeros(N);
      for (let n = 1; n <= N; n += 2) b[n] = 4 / (n * Math.PI);
      return { a: zeros(N), b };
    },
    coefficientTex: 'b_n = \\frac{4}{n\\pi}\\ (n\\text{ odd}),\\quad a_n = 0',
    discontinuous: true,
  },
  triangle: {
    id: 'triangle',
    label: 'Triangle',
    tex: 'f(x)=\\tfrac{2}{\\pi}\\arcsin(\\sin x)',
    f: (x) => (2 / Math.PI) * Math.asin(Math.max(-1, Math.min(1, Math.sin(x)))),
    exact: (N) => {
      const b = zeros(N);
      for (let n = 1; n <= N; n += 2) b[n] = ((((n - 1) / 2) % 2 === 0 ? 1 : -1) * 8) / (Math.PI * Math.PI * n * n);
      return { a: zeros(N), b };
    },
    coefficientTex: 'b_n = \\frac{8(-1)^{(n-1)/2}}{\\pi^2 n^2}\\ (n\\text{ odd})',
    discontinuous: false,
  },
  sawtooth: {
    id: 'sawtooth',
    label: 'Sawtooth',
    tex: 'f(x)=\\tfrac{x}{\\pi},\\ x\\in(-\\pi,\\pi)',
    f: (x) => {
      const y = wrapToPeriod(x);
      return Math.abs(y) === Math.PI ? 0 : y / Math.PI;
    },
    exact: (N) => {
      const b = zeros(N);
      for (let n = 1; n <= N; n++) b[n] = (2 * (n % 2 === 1 ? 1 : -1)) / (n * Math.PI);
      return { a: zeros(N), b };
    },
    coefficientTex: 'b_n = \\frac{2(-1)^{n+1}}{n\\pi}',
    discontinuous: true,
  },
};

/**
 * Numerical Fourier coefficients using the composite midpoint rule on M sub-intervals of [−π, π].
 * The midpoint rule avoids sampling exactly at the period boundary (where square/sawtooth jump).
 */
export function numericalCoefficients(f: (x: number) => number, N: number, M = 4096): FourierCoefficients & { invalidSamples: number } {
  const a = zeros(N);
  const b = zeros(N);
  const h = (2 * Math.PI) / M;
  let invalid = 0;
  for (let m = 0; m < M; m++) {
    const x = -Math.PI + (m + 0.5) * h;
    const fx = f(x);
    if (!Number.isFinite(fx)) {
      invalid++;
      continue;
    }
    for (let n = 0; n <= N; n++) {
      a[n] += fx * Math.cos(n * x);
      if (n > 0) b[n] += fx * Math.sin(n * x);
    }
  }
  for (let n = 0; n <= N; n++) {
    a[n] *= h / Math.PI;
    b[n] *= h / Math.PI;
  }
  return { a, b, invalidSamples: invalid };
}

/** Value of the n-th harmonic component (n ≥ 1), or a0/2 for n = 0. */
export function harmonic(co: FourierCoefficients, n: number, x: number): number {
  if (n === 0) return co.a[0] / 2;
  return co.a[n] * Math.cos(n * x) + co.b[n] * Math.sin(n * x);
}

/** S_N(x) = a0/2 + Σ_{n=1}^{N} (a_n cos nx + b_n sin nx). N = 0 gives the constant term. */
export function fourierPartialSum(co: FourierCoefficients, x: number, N: number): number {
  let s = co.a[0] / 2;
  const top = Math.min(N, co.a.length - 1);
  for (let n = 1; n <= top; n++) s += co.a[n] * Math.cos(n * x) + co.b[n] * Math.sin(n * x);
  return s;
}

/** Fractional N for animated accumulation. */
export function fourierPartialSumFractional(co: FourierCoefficients, x: number, nFloat: number): number {
  const n = Math.floor(nFloat);
  const frac = nFloat - n;
  const base = fourierPartialSum(co, x, n);
  if (frac <= 0 || n + 1 >= co.a.length) return base;
  return base + frac * harmonic(co, n + 1, x);
}

export function amplitudeSpectrum(co: FourierCoefficients): number[] {
  return co.a.map((an, n) => (n === 0 ? Math.abs(an / 2) : Math.hypot(an, co.b[n])));
}

export interface ErrorStats {
  maxAbs: number;
  rms: number;
  maxAt: number;
}

/**
 * Error statistics of S_N against f on [lo, hi]. Points within `excludeNear` of a listed
 * discontinuity are excluded from max error (pointwise convergence fails there) but counted in RMS.
 */
export function fourierErrorStats(f: (x: number) => number, co: FourierCoefficients, N: number, lo = -Math.PI, hi = Math.PI, samples = 1000): ErrorStats {
  let maxAbs = 0;
  let maxAt = lo;
  let sumSq = 0;
  let count = 0;
  for (let i = 0; i < samples; i++) {
    const x = lo + ((hi - lo) * (i + 0.5)) / samples;
    const fx = f(x);
    if (!Number.isFinite(fx)) continue;
    const e = Math.abs(fx - fourierPartialSum(co, x, N));
    sumSq += e * e;
    count++;
    if (e > maxAbs) {
      maxAbs = e;
      maxAt = x;
    }
  }
  return { maxAbs, rms: count ? Math.sqrt(sumSq / count) : NaN, maxAt };
}

/** Peak value of S_N on (0, π) — for the square wave this tends to ≈ 1.1790 (Gibbs). */
export function peakOnInterval(co: FourierCoefficients, N: number, lo: number, hi: number, samples = 4000): { value: number; at: number } {
  let best = -Infinity;
  let at = lo;
  for (let i = 0; i <= samples; i++) {
    const x = lo + ((hi - lo) * i) / samples;
    const v = fourierPartialSum(co, x, N);
    if (v > best) {
      best = v;
      at = x;
    }
  }
  return { value: best, at };
}

/** Wilbraham–Gibbs constant: overshoot fraction of the jump ≈ 0.08949 */
export const GIBBS_FRACTION = 0.0894898722;
