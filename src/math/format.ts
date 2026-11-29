/** Number formatting helpers. Never show misleading precision. */

export const EPS = 1e-9;

/** Format a number with a fixed number of decimals, normalising -0 and tiny values. */
export function fmt(value: number, digits = 3): string {
  if (Number.isNaN(value)) return 'undefined';
  if (value === Infinity) return '∞';
  if (value === -Infinity) return '−∞';
  const threshold = 0.5 * Math.pow(10, -digits);
  if (Math.abs(value) < threshold) value = 0;
  const abs = Math.abs(value);
  if (abs !== 0 && (abs >= 1e6 || abs < Math.pow(10, -digits) * 10 && digits > 6)) {
    return value.toExponential(Math.min(digits, 4)).replace('-', '−');
  }
  return value.toFixed(digits).replace('-', '−');
}

/** Plain ASCII formatting (for CSV / clipboard), no unicode minus. */
export function fmtPlain(value: number, digits = 6): string {
  if (!Number.isFinite(value)) return Number.isNaN(value) ? 'NaN' : value > 0 ? 'Infinity' : '-Infinity';
  const threshold = 0.5 * Math.pow(10, -digits);
  if (Math.abs(value) < threshold) value = 0;
  return String(Number(value.toFixed(digits)));
}

/** Format a number for LaTeX output. */
export function texNum(value: number, digits = 3): string {
  const s = fmt(value, digits).replace('−', '-');
  if (s.includes('e')) {
    const [m, e] = s.split('e');
    return `${m}\\times10^{${Number(e)}}`;
  }
  return s;
}

/** Trim trailing zeros: 1.500 -> 1.5, 2.000 -> 2 */
export function trimNum(value: number, digits = 3): string {
  const s = fmt(value, digits);
  if (!s.includes('.') || s.includes('e')) return s;
  return s.replace(/\.?0+$/, '');
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function approxEqual(a: number, b: number, tol = 1e-9): boolean {
  return Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
}

/** Express an angle as a multiple of π when it is (close to) a simple fraction. */
export function piFraction(value: number, tol = 1e-6): string | null {
  const ratio = value / Math.PI;
  for (const den of [1, 2, 3, 4, 6, 8, 12]) {
    const num = Math.round(ratio * den);
    if (Math.abs(ratio * den - num) < tol * den) {
      if (num === 0) return '0';
      const g = gcd(Math.abs(num), den);
      const n = num / g;
      const d = den / g;
      const sign = n < 0 ? '-' : '';
      const an = Math.abs(n);
      const numStr = an === 1 ? '\\pi' : `${an}\\pi`;
      return d === 1 ? `${sign}${numStr}` : `${sign}\\tfrac{${numStr}}{${d}}`;
    }
  }
  return null;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/** Angle formatted for TeX: π-fraction if exact, otherwise decimal. */
export function texAngle(value: number, digits = 3): string {
  return piFraction(value) ?? texNum(value, digits);
}

export function linspace(a: number, b: number, n: number): number[] {
  if (n <= 1) return [a];
  const out = new Array<number>(n);
  const h = (b - a) / (n - 1);
  for (let i = 0; i < n; i++) out[i] = a + h * i;
  return out;
}

/** TeX number with trailing zeros removed. */
export function texTrim(value: number, digits = 3): string {
  const s = texNum(value, digits);
  if (s.includes('\\times') || !s.includes('.')) return s;
  return s.replace(/\.?0+$/, '');
}

/** Unicode label for multiples of π/2 or π/4 (for axis ticks), falls back to decimals. */
export function piLabel(v: number): string {
  const r = v / Math.PI;
  for (const den of [1, 2, 4]) {
    const num = Math.round(r * den);
    if (Math.abs(r * den - num) < 1e-6) {
      if (num === 0) return '0';
      const g = gcdInt(Math.abs(num), den);
      const n = num / g;
      const d = den / g;
      const sign = n < 0 ? '−' : '';
      const an = Math.abs(n);
      const top = an === 1 ? 'π' : `${an}π`;
      return d === 1 ? `${sign}${top}` : `${sign}${top}/${d}`;
    }
  }
  return v.toFixed(2).replace('-', '−');
}

function gcdInt(a: number, b: number): number {
  return b === 0 ? a : gcdInt(b, a % b);
}
