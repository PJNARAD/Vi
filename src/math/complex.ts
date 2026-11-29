/** Minimal, allocation-light complex arithmetic. All functions are pure. */
export interface Complex {
  re: number;
  im: number;
}

export const c = (re: number, im = 0): Complex => ({ re, im });
export const ZERO: Complex = Object.freeze({ re: 0, im: 0 }) as Complex;
export const ONE: Complex = Object.freeze({ re: 1, im: 0 }) as Complex;

export const add = (a: Complex, b: Complex): Complex => ({ re: a.re + b.re, im: a.im + b.im });
export const sub = (a: Complex, b: Complex): Complex => ({ re: a.re - b.re, im: a.im - b.im });
export const mul = (a: Complex, b: Complex): Complex => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
});
export const scale = (a: Complex, k: number): Complex => ({ re: a.re * k, im: a.im * k });
export const neg = (a: Complex): Complex => ({ re: -a.re, im: -a.im });
export const conj = (a: Complex): Complex => ({ re: a.re, im: -a.im });
export const abs = (a: Complex): number => Math.hypot(a.re, a.im);
export const abs2 = (a: Complex): number => a.re * a.re + a.im * a.im;
export const arg = (a: Complex): number => Math.atan2(a.im, a.re);

/** Complex division. Returns NaN components when dividing by (numerically) zero. */
export function div(a: Complex, b: Complex): Complex {
  const d = b.re * b.re + b.im * b.im;
  if (d === 0 || !Number.isFinite(d)) return { re: NaN, im: NaN };
  return { re: (a.re * b.re + a.im * b.im) / d, im: (a.im * b.re - a.re * b.im) / d };
}

export const fromPolar = (r: number, theta: number): Complex => ({
  re: r * Math.cos(theta),
  im: r * Math.sin(theta),
});

/** e^{z} */
export function cexp(z: Complex): Complex {
  const m = Math.exp(z.re);
  return { re: m * Math.cos(z.im), im: m * Math.sin(z.im) };
}

export function cpow(z: Complex, n: number): Complex {
  let result: Complex = { re: 1, im: 0 };
  for (let i = 0; i < n; i++) result = mul(result, z);
  return result;
}

export function isReal(z: Complex, tol = 1e-9): boolean {
  return Math.abs(z.im) <= tol * Math.max(1, Math.abs(z.re));
}

export function approxEq(a: Complex, b: Complex, tol = 1e-9): boolean {
  return abs(sub(a, b)) <= tol * Math.max(1, abs(a), abs(b));
}

export function isFiniteComplex(z: Complex): boolean {
  return Number.isFinite(z.re) && Number.isFinite(z.im);
}

/** Human-readable a ± bi */
export function formatComplex(z: Complex, digits = 3, tol = 0.5 * Math.pow(10, -digits)): string {
  const re = Math.abs(z.re) < tol ? 0 : z.re;
  const im = Math.abs(z.im) < tol ? 0 : z.im;
  const r = re.toFixed(digits);
  if (im === 0) return r.replace('-', '−');
  const i = Math.abs(im).toFixed(digits);
  if (re === 0) return `${im < 0 ? '−' : ''}${i}i`;
  return `${r.replace('-', '−')} ${im < 0 ? '−' : '+'} ${i}i`;
}

/** TeX form of a complex number. */
export function texComplex(z: Complex, digits = 3): string {
  return formatComplex(z, digits).replace(/−/g, '-');
}
