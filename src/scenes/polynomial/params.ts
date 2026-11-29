import { bool, custom, defineParams, enumOf, num } from '../../store/params';
import { decodeComplexList, encodeComplexList } from '../../store/codecs';
import type { Complex } from '../../math/complex';
import { coefficientsFromRoots } from '../../math/polynomial';

export const MAX_DEG = 5;
const cplx = (re: number, im = 0): Complex => ({ re, im });

export const DEFAULT_ROOTS: Complex[] = [cplx(-1.2), cplx(0.6, 1.1), cplx(0.6, -1.1), cplx(1.7), cplx(-0.3, -1.6)];

export const polyParams = defineParams({
  degree: num(3, 1, MAX_DEG, 1, true),
  roots: custom<Complex[]>(DEFAULT_ROOTS, encodeComplexList, (s) => decodeComplexList(s, MAX_DEG, 50)),
  leadRe: num(1, -10, 10, 0.1),
  leadIm: num(0, -10, 10, 0.1),
  mode: enumOf(['roots', 'coeffs'] as const, 'roots'),
  coeffs: custom<Complex[]>(coefficientsFromRoots(DEFAULT_ROOTS.slice(0, 3)).concat([cplx(0), cplx(0)]), encodeComplexList, (s) => decodeComplexList(s, MAX_DEG + 1, 1e4)),
  vietaK: num(1, 1, MAX_DEG, 1, true),
  surface: enumOf(['surface', 'heatmap', 'off'] as const, 'surface'),
  height: enumOf(['log', 'linear', 'clip'] as const, 'log'),
  clipMax: num(6, 0.5, 100, 0.5),
  domain: num(2.5, 1, 6, 0.25),
  res: num(96, 24, 160, 8, true),
  wire: bool(true),
  vectors: bool(true),
  labels: bool(true),
  conjugates: bool(true),
  vietaSum: bool(true),
  centroid: bool(true),
  snap: bool(false),
  lockConj: bool(false),
});

export type PolyValues = ReturnType<typeof polyParams.get>;

export interface PolyPreset {
  id: string;
  label: string;
  tex: string;
  roots: Complex[];
  lead?: Complex;
}

const w = (k: number) => cplx(Math.cos((2 * Math.PI * k) / 3), Math.sin((2 * Math.PI * k) / 3));

export const POLY_PRESETS: PolyPreset[] = [
  { id: 'x2m1', label: 'x² − 1', tex: 'z^2-1', roots: [cplx(1), cplx(-1)] },
  { id: 'x2p1', label: 'x² + 1', tex: 'z^2+1', roots: [cplx(0, 1), cplx(0, -1)] },
  { id: 'sq', label: 'x² − 2x + 1', tex: '(z-1)^2', roots: [cplx(1), cplx(1)] },
  { id: 'cube', label: 'x³ − 1', tex: 'z^3-1', roots: [cplx(1), w(1), w(2)] },
  { id: 'rep', label: 'Repeated root', tex: '(z+1)^2(z-1.5)', roots: [cplx(-1), cplx(-1), cplx(1.5)] },
  { id: 'conj', label: 'Conjugate pair', tex: 'z^2-2z+5', roots: [cplx(1, 2), cplx(1, -2)] },
  { id: 'nonmonic', label: '2z³ − 2z (non-monic)', tex: '2z^3-2z', roots: [cplx(-1), cplx(0), cplx(1)], lead: cplx(2) },
  { id: 'quintic', label: 'z⁵ − 1', tex: 'z^5-1', roots: [0, 1, 2, 3, 4].map((k) => cplx(Math.cos((2 * Math.PI * k) / 5), Math.sin((2 * Math.PI * k) / 5))) },
];

export function applyPolyPreset(p: PolyPreset) {
  const cur = polyParams.get().roots;
  const roots = [...p.roots, ...cur.slice(p.roots.length)].slice(0, MAX_DEG);
  polyParams.set({ degree: p.roots.length, roots, leadRe: p.lead?.re ?? 1, leadIm: p.lead?.im ?? 0, mode: 'roots', vietaK: Math.min(polyParams.get().vietaK, p.roots.length) });
}
