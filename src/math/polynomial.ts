/**
 * Polynomial utilities over the complex numbers.
 * Coefficient arrays are stored in ASCENDING order: coeffs[k] multiplies z^k.
 * So P(z) = coeffs[0] + coeffs[1] z + ... + coeffs[n] z^n, with leading coefficient coeffs[n].
 */
import { type Complex, add, sub, mul, div, abs, scale, c, isReal, texComplex, conj } from './complex';
import { texNum, texTrim } from './format';

/** Default numerical tolerance for root comparisons (documented in the UI). */
export const ROOT_TOL = 1e-6;
/** Practical, documented degree limit for the explorer. */
export const MAX_DEGREE = 5;

/** P(z) = lead · Π (z − r_j). Expands the product with exact complex arithmetic. */
export function coefficientsFromRoots(roots: Complex[], lead: Complex = c(1)): Complex[] {
  let coeffs: Complex[] = [lead];
  for (const r of roots) {
    const next: Complex[] = new Array(coeffs.length + 1);
    for (let k = 0; k <= coeffs.length; k++) {
      const shifted = k > 0 ? coeffs[k - 1] : c(0); // z · old
      const scaled = k < coeffs.length ? mul(r, coeffs[k]) : c(0); // r · old
      next[k] = sub(shifted, scaled);
    }
    coeffs = next;
  }
  return coeffs;
}

/** Multiply two polynomials (ascending coefficients). */
export function multiply(a: Complex[], b: Complex[]): Complex[] {
  const out: Complex[] = Array.from({ length: a.length + b.length - 1 }, () => c(0));
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) out[i + j] = add(out[i + j], mul(a[i], b[j]));
  return out;
}

/** Horner evaluation. */
export function evaluate(coeffs: Complex[], z: Complex): Complex {
  let re = 0;
  let im = 0;
  for (let k = coeffs.length - 1; k >= 0; k--) {
    const nre = re * z.re - im * z.im + coeffs[k].re;
    const nim = re * z.im + im * z.re + coeffs[k].im;
    re = nre;
    im = nim;
  }
  return { re, im };
}

/** |P(x + iy)| without allocations (hot path for surface sampling). */
export function magnitudeAt(coeffs: Complex[], x: number, y: number): number {
  let re = 0;
  let im = 0;
  for (let k = coeffs.length - 1; k >= 0; k--) {
    const nre = re * x - im * y + coeffs[k].re;
    const nim = re * y + im * x + coeffs[k].im;
    re = nre;
    im = nim;
  }
  return Math.hypot(re, im);
}

export function derivative(coeffs: Complex[]): Complex[] {
  if (coeffs.length <= 1) return [c(0)];
  return coeffs.slice(1).map((a, k) => scale(a, k + 1));
}

/**
 * Elementary symmetric polynomial e_k(r_1..r_n), computed directly from the roots
 * (independently of the coefficient expansion) with the standard recurrence.
 */
export function elementarySymmetric(roots: Complex[], k: number): Complex {
  const n = roots.length;
  if (k < 0 || k > n) return c(0);
  const e: Complex[] = Array.from({ length: n + 1 }, (_, i) => (i === 0 ? c(1) : c(0)));
  for (let j = 0; j < n; j++) {
    for (let m = Math.min(j + 1, k); m >= 1; m--) e[m] = add(e[m], mul(e[m - 1], roots[j]));
  }
  return e[k];
}

/** All k-subsets of indices 0..n-1 (n ≤ 5 → at most 10 subsets). */
export function combinations(n: number, k: number): number[][] {
  const out: number[][] = [];
  const cur: number[] = [];
  const rec = (start: number) => {
    if (cur.length === k) {
      out.push([...cur]);
      return;
    }
    for (let i = start; i < n; i++) {
      cur.push(i);
      rec(i + 1);
      cur.pop();
    }
  };
  rec(0);
  return out;
}

export interface VietaRelation {
  k: number;
  /** e_k computed from the roots */
  fromRoots: Complex;
  /** (−1)^k a_{n−k} / a_n computed from the coefficients */
  fromCoefficients: Complex;
  /** |difference| */
  error: number;
}

export function vietaRelation(roots: Complex[], coeffs: Complex[], k: number): VietaRelation {
  const n = coeffs.length - 1;
  const fromRoots = elementarySymmetric(roots, k);
  const sign = k % 2 === 0 ? 1 : -1;
  const fromCoefficients = scale(div(coeffs[n - k], coeffs[n]), sign);
  return { k, fromRoots, fromCoefficients, error: abs(sub(fromRoots, fromCoefficients)) };
}

/**
 * Numerical roots via the Durand–Kerner (Weierstrass) iteration followed by Newton polishing.
 * This is an iterative numerical method: results are approximate. Repeated roots converge
 * slowly and are typically accurate only to ~1e-6–1e-8.
 */
export function findRoots(coeffsIn: Complex[], maxIter = 800, tol = 1e-14): { roots: Complex[]; converged: boolean; iterations: number } {
  // strip (numerically) zero leading coefficients
  const coeffs = [...coeffsIn];
  while (coeffs.length > 1 && abs(coeffs[coeffs.length - 1]) < 1e-14) coeffs.pop();
  const n = coeffs.length - 1;
  if (n < 1) return { roots: [], converged: true, iterations: 0 };
  const lead = coeffs[n];
  const monic = coeffs.map((a) => div(a, lead));
  // Cauchy bound for initial radius
  let bound = 0;
  for (let k = 0; k < n; k++) bound = Math.max(bound, abs(monic[k]));
  const radius = 1 + bound;
  let roots: Complex[] = [];
  const seed = c(0.4, 0.9);
  let p = c(1);
  for (let k = 0; k < n; k++) {
    roots.push(scale(p, Math.min(1, radius / Math.max(abs(p), 1e-12)) * (k === 0 ? 1 : 1)));
    p = mul(p, seed);
  }
  roots = roots.map((r, k) => (abs(r) < 1e-12 ? c(radius * Math.cos(k + 0.3), radius * Math.sin(k + 0.3)) : r));
  let converged = false;
  let it = 0;
  for (; it < maxIter; it++) {
    let maxDelta = 0;
    for (let i = 0; i < n; i++) {
      let denom = c(1);
      for (let j = 0; j < n; j++) if (j !== i) denom = mul(denom, sub(roots[i], roots[j]));
      if (abs(denom) < 1e-300) denom = c(1e-12, 1e-12);
      const delta = div(evaluate(monic, roots[i]), denom);
      if (!Number.isFinite(delta.re) || !Number.isFinite(delta.im)) continue;
      roots[i] = sub(roots[i], delta);
      maxDelta = Math.max(maxDelta, abs(delta) / Math.max(1, abs(roots[i])));
    }
    if (maxDelta < tol) {
      converged = true;
      break;
    }
  }
  // Newton polish
  const d = derivative(monic);
  roots = roots.map((r) => {
    let z = r;
    for (let i = 0; i < 4; i++) {
      const fd = evaluate(d, z);
      if (abs(fd) < 1e-12) break;
      const step = div(evaluate(monic, z), fd);
      if (!Number.isFinite(step.re) || abs(step) > 1e-3) break;
      z = sub(z, step);
    }
    return z;
  });
  // clean tiny imaginary parts if coefficients are real (conjugate symmetry)
  const realCoeffs = coeffs.every((a) => isReal(a, 1e-12));
  if (realCoeffs) roots = roots.map((r) => (Math.abs(r.im) < 1e-8 * Math.max(1, Math.abs(r.re)) ? c(r.re, 0) : r));
  roots.sort((a, b) => a.re - b.re || a.im - b.im);
  return { roots, converged, iterations: it };
}

export interface RootGroup {
  value: Complex;
  multiplicity: number;
  indices: number[];
}

/** Cluster roots that agree within tolerance → multiplicity. */
export function groupRoots(roots: Complex[], tol = ROOT_TOL): RootGroup[] {
  const groups: RootGroup[] = [];
  roots.forEach((r, i) => {
    const g = groups.find((gr) => abs(sub(gr.value, r)) <= tol * Math.max(1, abs(r)));
    if (g) {
      g.indices.push(i);
      g.multiplicity++;
    } else groups.push({ value: r, multiplicity: 1, indices: [i] });
  });
  return groups;
}

/** Pairs (i, j) such that r_j ≈ conj(r_i) and r_i is non-real. */
export function conjugatePairs(roots: Complex[], tol = ROOT_TOL): Array<[number, number]> {
  const used = new Set<number>();
  const pairs: Array<[number, number]> = [];
  for (let i = 0; i < roots.length; i++) {
    if (used.has(i) || isReal(roots[i], tol)) continue;
    for (let j = i + 1; j < roots.length; j++) {
      if (used.has(j)) continue;
      if (abs(sub(roots[j], conj(roots[i]))) <= tol * Math.max(1, abs(roots[i]))) {
        pairs.push([i, j]);
        used.add(i);
        used.add(j);
        break;
      }
    }
  }
  return pairs;
}

export function hasRealCoefficients(coeffs: Complex[], tol = 1e-9): boolean {
  return coeffs.every((a) => isReal(a, tol));
}

function trimTex(s: string): string {
  if (s.includes('\\times') || !s.includes('.')) return s;
  return s.replace(/\.?0+$/, '');
}

function texCoeff(a: Complex, digits: number, isConstant: boolean): { sign: string; body: string } {
  if (isReal(a, 1e-10)) {
    const v = a.re;
    const sign = v < 0 ? '-' : '+';
    const mag = Math.abs(v);
    const body = !isConstant && Math.abs(mag - 1) < 1e-10 ? '' : trimTex(texNum(mag, digits));
    return { sign, body };
  }
  return { sign: '+', body: `(${texComplex(a, digits)})` };
}

/** TeX rendering of a polynomial in descending powers. */
export function polynomialTex(coeffs: Complex[], variable = 'z', digits = 3): string {
  const n = coeffs.length - 1;
  const scaleMag = Math.max(...coeffs.map(abs), 1);
  const parts: string[] = [];
  for (let k = n; k >= 0; k--) {
    const a = coeffs[k];
    if (abs(a) < 1e-10 * scaleMag) continue;
    const { sign, body } = texCoeff(a, digits, k === 0);
    const pow = k === 0 ? '' : k === 1 ? variable : `${variable}^{${k}}`;
    const term = `${body}${pow}`;
    if (parts.length === 0) parts.push(sign === '-' ? `-${term}` : term);
    else parts.push(` ${sign} ${term}`);
  }
  return parts.length ? parts.join('') : '0';
}

/** TeX factorised form a_n (z - r_1)(z - r_2)… using multiplicities. */
export function factoredTex(roots: Complex[], lead: Complex, variable = 'z', digits = 2): string {
  const groups = groupRoots(roots);
  const leadStr = isReal(lead) ? (Math.abs(lead.re - 1) < 1e-12 ? '' : Math.abs(lead.re + 1) < 1e-12 ? '-' : texTrim(lead.re, digits)) : `(${texComplex(lead, digits)})`;
  const factors = groups.map((g) => {
    const r = g.value;
    let inner: string;
    if (abs(r) < 1e-12) inner = variable;
    else if (isReal(r)) inner = `${variable} ${r.re < 0 ? '+' : '-'} ${texTrim(Math.abs(r.re), digits)}`;
    else inner = `${variable} - (${texComplex(r, digits)})`;
    const base = abs(r) < 1e-12 ? inner : `(${inner})`;
    return g.multiplicity > 1 ? `${base}^{${g.multiplicity}}` : base;
  });
  return `${leadStr}${factors.join('')}`;
}

export interface MagnitudeGrid {
  res: number;
  xs: Float64Array;
  ys: Float64Array;
  /** raw |P| values, row-major [j * res + i] with x = xs[i], y = ys[j] */
  values: Float64Array;
  max: number;
  min: number;
}

export function sampleMagnitude(coeffs: Complex[], xMin: number, xMax: number, yMin: number, yMax: number, res: number): MagnitudeGrid {
  const xs = new Float64Array(res);
  const ys = new Float64Array(res);
  for (let i = 0; i < res; i++) {
    xs[i] = xMin + ((xMax - xMin) * i) / (res - 1);
    ys[i] = yMin + ((yMax - yMin) * i) / (res - 1);
  }
  const values = new Float64Array(res * res);
  let max = 0;
  let min = Infinity;
  for (let j = 0; j < res; j++)
    for (let i = 0; i < res; i++) {
      const v = magnitudeAt(coeffs, xs[i], ys[j]);
      values[j * res + i] = v;
      if (v > max) max = v;
      if (v < min) min = v;
    }
  return { res, xs, ys, values, max, min };
}

export type HeightTransform = 'linear' | 'log' | 'clip';

/** Visual height transform for |P|. Documented in the UI. */
export function transformHeight(v: number, mode: HeightTransform, clipMax: number): number {
  if (!Number.isFinite(v)) return mode === 'clip' ? clipMax : NaN;
  switch (mode) {
    case 'log':
      return Math.log1p(v);
    case 'clip':
      return Math.min(v, clipMax);
    default:
      return v;
  }
}
