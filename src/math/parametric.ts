/** Parametric curves r(t) and surfaces r(u, v) with closed-form presets. */
import type { V3 } from './vectors';
import { vcross, vlen, vnormalize, vsub, vscale } from './vectors';

export interface CurvePreset {
  id: string;
  label: string;
  tex: string;
  range: [number, number];
  rangeTex: string;
  r: (t: number, a: number, b: number) => V3;
  /** mathjs expressions for the custom editor (variables t, a, b) */
  expr: [string, string, string];
  params: { a: [number, number, number, string]; b: [number, number, number, string] };
  note: string;
}

export interface SurfacePreset {
  id: string;
  label: string;
  tex: string;
  uRange: [number, number];
  vRange: [number, number];
  rangeTex: string;
  r: (u: number, v: number, a: number, b: number) => V3;
  expr: [string, string, string];
  params: { a: [number, number, number, string]; b: [number, number, number, string] };
  note: string;
  nonOrientable?: boolean;
}

const TAU = 2 * Math.PI;

export const CURVE_PRESETS: CurvePreset[] = [
  {
    id: 'circle',
    label: 'Circle',
    tex: '\\mathbf r(t) = (a\\cos t,\\ a\\sin t,\\ 0)',
    range: [0, TAU],
    rangeTex: 't \\in [0, 2\\pi]',
    r: (t, a) => [a * Math.cos(t), a * Math.sin(t), 0],
    expr: ['a*cos(t)', 'a*sin(t)', '0'],
    params: { a: [0.5, 4, 2, 'radius a'], b: [0, 1, 0, 'unused b'] },
    note: 'A closed curve: r(0) = r(2π). The tangent is always perpendicular to the radius.',
  },
  {
    id: 'helix',
    label: 'Helix',
    tex: '\\mathbf r(t) = (a\\cos t,\\ a\\sin t,\\ b\\,t)',
    range: [-2 * TAU, 2 * TAU],
    rangeTex: 't \\in [-4\\pi, 4\\pi]',
    r: (t, a, b) => [a * Math.cos(t), a * Math.sin(t), b * t],
    expr: ['a*cos(t)', 'a*sin(t)', 'b*t'],
    params: { a: [0.5, 4, 1.5, 'radius a'], b: [0, 1, 0.25, 'pitch / 2π, b'] },
    note: 'Circular motion lifted along z: projection onto the xy-plane is a circle.',
  },
  {
    id: 'lissajous',
    label: 'Lissajous (3D)',
    tex: '\\mathbf r(t) = (3\\sin(a t + \\tfrac{\\pi}{2}),\\ 3\\sin(b t),\\ \\sin(5t))',
    range: [0, TAU],
    rangeTex: 't \\in [0, 2\\pi]',
    r: (t, a, b) => [3 * Math.sin(a * t + Math.PI / 2), 3 * Math.sin(b * t), Math.sin(5 * t)],
    expr: ['3*sin(a*t + pi/2)', '3*sin(b*t)', 'sin(5*t)'],
    params: { a: [1, 6, 3, 'x-frequency a'], b: [1, 6, 2, 'y-frequency b'] },
    note: 'Closed when the frequency ratios are rational; integer a, b give a closed curve on [0, 2π].',
  },
  {
    id: 'trefoil',
    label: 'Trefoil knot',
    tex: '\\mathbf r(t) = (\\sin t + 2\\sin 2t,\\ \\cos t - 2\\cos 2t,\\ -a\\sin 3t)',
    range: [0, TAU],
    rangeTex: 't \\in [0, 2\\pi]',
    r: (t, a) => [Math.sin(t) + 2 * Math.sin(2 * t), Math.cos(t) - 2 * Math.cos(2 * t), -a * Math.sin(3 * t)],
    expr: ['sin(t) + 2*sin(2*t)', 'cos(t) - 2*cos(2*t)', '-a*sin(3*t)'],
    params: { a: [0, 2, 1, 'depth a'], b: [0, 1, 0, 'unused b'] },
    note: 'The simplest non-trivial knot; with a = 0 it collapses into a self-intersecting planar curve.',
  },
];

export const SURFACE_PRESETS: SurfacePreset[] = [
  {
    id: 'sphere',
    label: 'Sphere',
    tex: '\\mathbf r(u,v) = (a\\sin v\\cos u,\\ a\\sin v\\sin u,\\ a\\cos v)',
    uRange: [0, TAU],
    vRange: [0, Math.PI],
    rangeTex: 'u \\in [0, 2\\pi],\\ v \\in [0, \\pi]',
    r: (u, v, a) => [a * Math.sin(v) * Math.cos(u), a * Math.sin(v) * Math.sin(u), a * Math.cos(v)],
    expr: ['a*sin(v)*cos(u)', 'a*sin(v)*sin(u)', 'a*cos(v)'],
    params: { a: [0.5, 4, 2, 'radius a'], b: [0, 1, 0, 'unused b'] },
    note: 'Spherical coordinates. The parameterisation is singular at the poles (v = 0, π) where r_u = 0.',
  },
  {
    id: 'torus',
    label: 'Torus',
    tex: '\\mathbf r(u,v) = ((a + b\\cos v)\\cos u,\\ (a + b\\cos v)\\sin u,\\ b\\sin v)',
    uRange: [0, TAU],
    vRange: [0, TAU],
    rangeTex: 'u, v \\in [0, 2\\pi]',
    r: (u, v, a, b) => [(a + b * Math.cos(v)) * Math.cos(u), (a + b * Math.cos(v)) * Math.sin(u), b * Math.sin(v)],
    expr: ['(a + b*cos(v))*cos(u)', '(a + b*cos(v))*sin(u)', 'b*sin(v)'],
    params: { a: [1, 4, 2.2, 'major radius a'], b: [0.2, 2, 0.8, 'minor radius b'] },
    note: 'Both parameters are periodic: the torus is a closed, orientable surface (b < a avoids self-intersection).',
  },
  {
    id: 'mobius',
    label: 'Möbius strip',
    tex: '\\mathbf r(u,v) = \\big((a + \\tfrac{v}{2}\\cos\\tfrac{u}{2})\\cos u,\\ (a + \\tfrac{v}{2}\\cos\\tfrac{u}{2})\\sin u,\\ \\tfrac{v}{2}\\sin\\tfrac{u}{2}\\big)',
    uRange: [0, TAU],
    vRange: [-1, 1],
    rangeTex: 'u \\in [0, 2\\pi],\\ v \\in [-b, b]',
    r: (u, v, a) => {
      const w = a + (v / 2) * Math.cos(u / 2);
      return [w * Math.cos(u), w * Math.sin(u), (v / 2) * Math.sin(u / 2)];
    },
    expr: ['(a + v/2*cos(u/2))*cos(u)', '(a + v/2*cos(u/2))*sin(u)', 'v/2*sin(u/2)'],
    params: { a: [1, 3, 2, 'centre radius a'], b: [0.3, 1.5, 1, 'half-width b'] },
    note: 'Seam: r(2π, v) = r(0, −v), so the edges join with a half twist. The normal at u = 2π is the negative of the normal at u = 0 — the surface is non-orientable.',
    nonOrientable: true,
  },
];

/** Numerical tangent r'(t) by central differences. */
export function curveTangent(r: (t: number) => V3, t: number, h = 1e-5): V3 {
  return vscale(vsub(r(t + h), r(t - h)), 1 / (2 * h));
}

export function surfacePartials(r: (u: number, v: number) => V3, u: number, v: number, h = 1e-5): { ru: V3; rv: V3; normal: V3 } {
  const ru = vscale(vsub(r(u + h, v), r(u - h, v)), 1 / (2 * h));
  const rv = vscale(vsub(r(u, v + h), r(u, v - h)), 1 / (2 * h));
  const n = vcross(ru, rv);
  return { ru, rv, normal: vlen(n) < 1e-12 ? [0, 0, 0] : vnormalize(n) };
}

/** Polyline arc length approximation. */
export function curveLength(r: (t: number) => V3, t0: number, t1: number, n = 2000): number {
  let len = 0;
  let prev = r(t0);
  for (let i = 1; i <= n; i++) {
    const p = r(t0 + ((t1 - t0) * i) / n);
    len += vlen(vsub(p, prev));
    prev = p;
  }
  return len;
}
