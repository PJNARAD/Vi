/**
 * Taylor / Maclaurin series with closed-form coefficients for a curated set of functions.
 * Coefficients c_k satisfy f(x) ≈ Σ_{k=0}^{n} c_k (x − a)^k.
 */
export type TaylorFunctionId = 'exp' | 'sin' | 'cos' | 'ln1p' | 'geometric';

export interface TaylorFunction {
  id: TaylorFunctionId;
  label: string;
  tex: string;
  /** reference implementation of f */
  f: (x: number) => number;
  /** valid domain of f itself */
  domain: (x: number) => boolean;
  domainTex: string;
  /** k-th Taylor coefficient about centre a */
  coefficient: (k: number, a: number) => number;
  /** radius of convergence about a (Infinity for entire functions) */
  radius: (a: number) => number;
  /** allowed expansion centres */
  centerRange: [number, number];
  /** whether endpoints of the convergence interval are included: [left, right] */
  endpoints: (a: number) => [boolean, boolean];
  /** general term in TeX */
  termTex: string;
  defaultView: [number, number];
}

function factorial(k: number): number {
  let r = 1;
  for (let i = 2; i <= k; i++) r *= i;
  return r;
}

export const TAYLOR_FUNCTIONS: Record<TaylorFunctionId, TaylorFunction> = {
  exp: {
    id: 'exp',
    label: 'eˣ',
    tex: 'e^{x}',
    f: Math.exp,
    domain: () => true,
    domainTex: '\\mathbb{R}',
    coefficient: (k, a) => Math.exp(a) / factorial(k),
    radius: () => Infinity,
    centerRange: [-2, 2],
    endpoints: () => [true, true],
    termTex: '\\frac{e^{a}}{k!}(x-a)^k',
    defaultView: [-4, 4],
  },
  sin: {
    id: 'sin',
    label: 'sin x',
    tex: '\\sin x',
    f: Math.sin,
    domain: () => true,
    domainTex: '\\mathbb{R}',
    coefficient: (k, a) => {
      const d = [Math.sin(a), Math.cos(a), -Math.sin(a), -Math.cos(a)][k % 4];
      return d / factorial(k);
    },
    radius: () => Infinity,
    centerRange: [-Math.PI, Math.PI],
    endpoints: () => [true, true],
    termTex: '\\frac{\\sin^{(k)}(a)}{k!}(x-a)^k',
    defaultView: [-2 * Math.PI, 2 * Math.PI],
  },
  cos: {
    id: 'cos',
    label: 'cos x',
    tex: '\\cos x',
    f: Math.cos,
    domain: () => true,
    domainTex: '\\mathbb{R}',
    coefficient: (k, a) => {
      const d = [Math.cos(a), -Math.sin(a), -Math.cos(a), Math.sin(a)][k % 4];
      return d / factorial(k);
    },
    radius: () => Infinity,
    centerRange: [-Math.PI, Math.PI],
    endpoints: () => [true, true],
    termTex: '\\frac{\\cos^{(k)}(a)}{k!}(x-a)^k',
    defaultView: [-2 * Math.PI, 2 * Math.PI],
  },
  ln1p: {
    id: 'ln1p',
    label: 'ln(1+x)',
    tex: '\\ln(1+x)',
    f: (x) => (x > -1 ? Math.log1p(x) : NaN),
    domain: (x) => x > -1,
    domainTex: 'x > -1',
    coefficient: (k, a) => (k === 0 ? Math.log1p(a) : (k % 2 === 1 ? 1 : -1) / (k * Math.pow(1 + a, k))),
    radius: (a) => 1 + a,
    centerRange: [-0.5, 2],
    // left endpoint x = −1 is the singularity (diverges); right endpoint x = 2a+1 gives an alternating harmonic series (converges)
    endpoints: () => [false, true],
    termTex: '\\frac{(-1)^{k-1}}{k(1+a)^k}(x-a)^k',
    defaultView: [-1.5, 3],
  },
  geometric: {
    id: 'geometric',
    label: '1/(1−x)',
    tex: '\\frac{1}{1-x}',
    f: (x) => (x === 1 ? NaN : 1 / (1 - x)),
    domain: (x) => x !== 1,
    domainTex: 'x \\neq 1',
    coefficient: (k, a) => 1 / Math.pow(1 - a, k + 1),
    radius: (a) => Math.abs(1 - a),
    centerRange: [-2, 0.75],
    endpoints: () => [false, false],
    termTex: '\\frac{(x-a)^k}{(1-a)^{k+1}}',
    defaultView: [-3, 2.5],
  },
};

export function taylorCoefficients(fn: TaylorFunction, a: number, n: number): number[] {
  const out: number[] = [];
  for (let k = 0; k <= n; k++) out.push(fn.coefficient(k, a));
  return out;
}

/** S_n(x) = Σ_{k=0}^{n} c_k (x − a)^k  (Horner in (x − a)) */
export function taylorPartialSum(coeffs: number[], a: number, x: number, n = coeffs.length - 1): number {
  const h = x - a;
  let s = 0;
  for (let k = Math.min(n, coeffs.length - 1); k >= 0; k--) s = s * h + coeffs[k];
  return s;
}

/** Fractional partial sum for smooth animation: S_floor(n) + frac·(next term). */
export function taylorPartialSumFractional(coeffs: number[], a: number, x: number, nFloat: number): number {
  const n = Math.floor(nFloat);
  const frac = nFloat - n;
  const base = taylorPartialSum(coeffs, a, x, n);
  if (frac <= 0 || n + 1 >= coeffs.length) return base;
  return base + frac * coeffs[n + 1] * Math.pow(x - a, n + 1);
}

export interface ConvergenceInfo {
  radius: number;
  interval: [number, number];
  inside: (x: number) => boolean;
  intervalTex: string;
}

export function convergenceInfo(fn: TaylorFunction, a: number): ConvergenceInfo {
  const R = fn.radius(a);
  if (!Number.isFinite(R)) {
    return { radius: Infinity, interval: [-Infinity, Infinity], inside: () => true, intervalTex: '(-\\infty, \\infty)' };
  }
  const [lIn, rIn] = fn.endpoints(a);
  const lo = a - R;
  const hi = a + R;
  const r3 = (v: number) => Number(v.toFixed(3)).toString();
  return {
    radius: R,
    interval: [lo, hi],
    inside: (x) => (x > lo && x < hi) || (lIn && Math.abs(x - lo) < 1e-12) || (rIn && Math.abs(x - hi) < 1e-12),
    intervalTex: `${lIn ? '[' : '('}${r3(lo)},\\ ${r3(hi)}${rIn ? ']' : ')'}`,
  };
}

/** Lagrange-free practical error: |f(x) − S_n(x)|, NaN outside the domain of f. */
export function taylorError(fn: TaylorFunction, coeffs: number[], a: number, x: number, n?: number): number {
  if (!fn.domain(x)) return NaN;
  return Math.abs(fn.f(x) - taylorPartialSum(coeffs, a, x, n));
}

/** Maximum error over [lo, hi] restricted to points inside both the domain and the convergence interval. */
export function maxErrorOn(fn: TaylorFunction, coeffs: number[], a: number, lo: number, hi: number, samples = 400, n?: number): { max: number; at: number } {
  const conv = convergenceInfo(fn, a);
  let max = 0;
  let at = a;
  for (let i = 0; i < samples; i++) {
    const x = lo + ((hi - lo) * i) / (samples - 1);
    if (!fn.domain(x) || !conv.inside(x)) continue;
    const e = taylorError(fn, coeffs, a, x, n);
    if (e > max) {
      max = e;
      at = x;
    }
  }
  return { max, at };
}

export function taylorPolynomialTex(coeffs: number[], a: number, n: number): string {
  const h = Math.abs(a) < 1e-12 ? 'x' : a > 0 ? `(x-${Number(a.toFixed(3))})` : `(x+${Number((-a).toFixed(3))})`;
  const parts: string[] = [];
  for (let k = 0; k <= n && k < coeffs.length; k++) {
    const ck = coeffs[k];
    if (Math.abs(ck) < 1e-12) continue;
    const mag = Math.abs(ck);
    const magStr = Number(mag.toPrecision(4)).toString();
    const coeffStr = k > 0 && Math.abs(mag - 1) < 1e-12 ? '' : magStr.includes('e') ? `${Number(mag.toPrecision(3)).toExponential(2).replace(/e([+-]\d+)/, (_, e) => `\\times10^{${Number(e)}}`)}` : magStr;
    const pow = k === 0 ? '' : k === 1 ? h : `${h}^{${k}}`;
    const sign = ck < 0 ? '-' : '+';
    const term = `${coeffStr}${coeffStr && pow ? '\\,' : ''}${pow}`;
    parts.push(parts.length === 0 ? (sign === '-' ? `-${term}` : term) : ` ${sign} ${term}`);
  }
  return parts.length ? parts.join('') : '0';
}
