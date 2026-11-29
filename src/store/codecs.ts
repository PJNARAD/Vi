import type { Complex } from '../math/complex';

const num = (v: number) => String(Number(v.toPrecision(8)));

/** "re_im~re_im~…" — URL-safe encoding of a fixed-length complex array. */
export function encodeComplexList(list: Complex[]): string {
  return list.map((z) => `${num(z.re)}_${num(z.im)}`).join('~');
}

export function decodeComplexList(s: string, length: number, limit = 1e6): Complex[] | null {
  const parts = s.split('~');
  if (parts.length !== length) return null;
  const out: Complex[] = [];
  for (const p of parts) {
    const [a, b, ...rest] = p.split('_');
    if (rest.length || a === undefined || b === undefined) return null;
    const re = Number(a);
    const im = Number(b);
    if (a.trim() === '' || b.trim() === '' || !Number.isFinite(re) || !Number.isFinite(im) || Math.abs(re) > limit || Math.abs(im) > limit) return null;
    out.push({ re, im });
  }
  return out;
}
