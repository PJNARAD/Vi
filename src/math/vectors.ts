/** Vector algebra, vector-field presets and ODE integration (RK4). */
export type V3 = [number, number, number];

export const vadd = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const vsub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const vscale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const vdot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const vcross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const vlen = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export function vnormalize(a: V3): V3 {
  const l = vlen(a);
  return l === 0 || !Number.isFinite(l) ? [0, 0, 0] : [a[0] / l, a[1] / l, a[2] / l];
}
export const isFiniteV = (a: V3) => Number.isFinite(a[0]) && Number.isFinite(a[1]) && Number.isFinite(a[2]);

export type Field = (x: number, y: number, z: number, t: number) => V3;

/** One classical Runge–Kutta 4 step for dX/dt = F(X, t). */
export function rk4Step(F: Field, p: V3, t: number, dt: number): V3 {
  const k1 = F(p[0], p[1], p[2], t);
  const p2 = vadd(p, vscale(k1, dt / 2));
  const k2 = F(p2[0], p2[1], p2[2], t + dt / 2);
  const p3 = vadd(p, vscale(k2, dt / 2));
  const k3 = F(p3[0], p3[1], p3[2], t + dt / 2);
  const p4 = vadd(p, vscale(k3, dt));
  const k4 = F(p4[0], p4[1], p4[2], t + dt);
  return [
    p[0] + (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
    p[1] + (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
    p[2] + (dt / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]),
  ];
}

export interface Bounds3 {
  min: V3;
  max: V3;
}

export function inBounds(p: V3, b: Bounds3, pad = 0): boolean {
  return (
    p[0] >= b.min[0] - pad && p[0] <= b.max[0] + pad && p[1] >= b.min[1] - pad && p[1] <= b.max[1] + pad && p[2] >= b.min[2] - pad && p[2] <= b.max[2] + pad
  );
}

/**
 * Trajectory of a particle: integrates dX/dt = F(X, t) with time advancing (time-dependent fields respected).
 * Stops when leaving the bounds or the field becomes undefined.
 */
export function integrateTrajectory(F: Field, p0: V3, t0: number, duration: number, steps: number, bounds?: Bounds3): V3[] {
  const pts: V3[] = [p0];
  const dt = duration / steps;
  let p = p0;
  let t = t0;
  for (let i = 0; i < steps; i++) {
    const next = rk4Step(F, p, t, dt);
    if (!isFiniteV(next) || (bounds && !inBounds(next, bounds, 0.5))) break;
    p = next;
    t += dt;
    pts.push(p);
  }
  return pts;
}

/**
 * Streamline: curve everywhere tangent to the field FROZEN at time t (arc-length parameterised,
 * so it follows direction only). Integrates both forwards and backwards from the seed.
 */
export function integrateStreamline(F: Field, seed: V3, t: number, ds: number, maxSteps: number, bounds: Bounds3): V3[] {
  const dir: Field = (x, y, z) => vnormalize(F(x, y, z, t));
  const forward: V3[] = [];
  const backward: V3[] = [];
  const run = (sign: 1 | -1, out: V3[]) => {
    let p = seed;
    for (let i = 0; i < maxSteps; i++) {
      const f = F(p[0], p[1], p[2], t);
      if (!isFiniteV(f) || vlen(f) < 1e-9) break;
      const next = rk4Step(dir, p, 0, sign * ds);
      if (!isFiniteV(next) || !inBounds(next, bounds)) break;
      p = next;
      out.push(p);
    }
  };
  run(1, forward);
  run(-1, backward);
  return [...backward.reverse(), seed, ...forward];
}

/** Central-difference divergence ∇·F. */
export function divergence(F: Field, p: V3, t: number, h = 1e-4): number {
  const dx = (F(p[0] + h, p[1], p[2], t)[0] - F(p[0] - h, p[1], p[2], t)[0]) / (2 * h);
  const dy = (F(p[0], p[1] + h, p[2], t)[1] - F(p[0], p[1] - h, p[2], t)[1]) / (2 * h);
  const dz = (F(p[0], p[1], p[2] + h, t)[2] - F(p[0], p[1], p[2] - h, t)[2]) / (2 * h);
  return dx + dy + dz;
}

/** Central-difference curl ∇×F. */
export function curl(F: Field, p: V3, t: number, h = 1e-4): V3 {
  const d = (axis: 0 | 1 | 2, comp: 0 | 1 | 2) => {
    const a: V3 = [...p] as V3;
    const b: V3 = [...p] as V3;
    a[axis] += h;
    b[axis] -= h;
    return (F(a[0], a[1], a[2], t)[comp] - F(b[0], b[1], b[2], t)[comp]) / (2 * h);
  };
  return [d(1, 2) - d(2, 1), d(2, 0) - d(0, 2), d(0, 1) - d(1, 0)];
}

export type FieldPresetId = 'constant' | 'radial' | 'rotational' | 'source' | 'vortex' | 'saddle' | 'helical3d' | 'radial3d' | 'rotating' | 'custom';

export interface FieldPreset {
  id: Exclude<FieldPresetId, 'custom'>;
  label: string;
  tex: string;
  dims: 2 | 3;
  timeDependent: boolean;
  /** parameterised by strength k */
  make: (k: number) => Field;
  /** points where the field is undefined (for display) */
  singularity?: string;
  note: string;
  /** equivalent mathjs expressions (for the custom editor) */
  expr: [string, string, string];
}

const R_MIN = 1e-6;

export const FIELD_PRESETS: Record<FieldPreset['id'], FieldPreset> = {
  constant: {
    id: 'constant',
    label: 'Constant',
    tex: '\\mathbf F = (k,\\ 0.5k,\\ 0)',
    dims: 2,
    timeDependent: false,
    make: (k) => () => [k, 0.5 * k, 0],
    note: 'Same vector everywhere: zero divergence and zero curl. Streamlines are parallel lines.',
    expr: ['k', '0.5*k', '0'],
  },
  radial: {
    id: 'radial',
    label: 'Radial (linear)',
    tex: '\\mathbf F = k\\,(x,\\ y,\\ 0)',
    dims: 2,
    timeDependent: false,
    make: (k) => (x, y) => [k * x, k * y, 0],
    note: 'Points away from (k>0) or toward (k<0) the origin with magnitude proportional to distance. ∇·F = 2k.',
    expr: ['k*x', 'k*y', '0'],
  },
  rotational: {
    id: 'rotational',
    label: 'Rotational (rigid)',
    tex: '\\mathbf F = k\\,(-y,\\ x,\\ 0)',
    dims: 2,
    timeDependent: false,
    make: (k) => (x, y) => [-k * y, k * x, 0],
    note: 'Rigid-body rotation: streamlines are circles, ∇·F = 0, curl = (0, 0, 2k).',
    expr: ['-k*y', 'k*x', '0'],
  },
  source: {
    id: 'source',
    label: 'Point source / sink',
    tex: '\\mathbf F = \\frac{k\\,(x,\\ y,\\ 0)}{x^2+y^2}',
    dims: 2,
    timeDependent: false,
    make: (k) => (x, y) => {
      const r2 = x * x + y * y;
      if (r2 < R_MIN) return [NaN, NaN, NaN];
      return [(k * x) / r2, (k * y) / r2, 0];
    },
    singularity: 'Undefined at the origin (x = y = 0).',
    note: '2D source (k>0) or sink (k<0). Divergence is zero away from the origin; all the "flux" originates at the singular point.',
    expr: ['k*x/(x^2+y^2)', 'k*y/(x^2+y^2)', '0'],
  },
  vortex: {
    id: 'vortex',
    label: 'Circular flow (vortex)',
    tex: '\\mathbf F = \\frac{k\\,(-y,\\ x,\\ 0)}{x^2+y^2}',
    dims: 2,
    timeDependent: false,
    make: (k) => (x, y) => {
      const r2 = x * x + y * y;
      if (r2 < R_MIN) return [NaN, NaN, NaN];
      return [(-k * y) / r2, (k * x) / r2, 0];
    },
    singularity: 'Undefined at the origin (x = y = 0).',
    note: 'Irrotational vortex: circular streamlines, speed ∝ 1/r, curl = 0 away from the origin.',
    expr: ['-k*y/(x^2+y^2)', 'k*x/(x^2+y^2)', '0'],
  },
  saddle: {
    id: 'saddle',
    label: 'Saddle',
    tex: '\\mathbf F = k\\,(x,\\ -y,\\ 0)',
    dims: 2,
    timeDependent: false,
    make: (k) => (x, y) => [k * x, -k * y, 0],
    note: 'Stretching along x, compression along y: hyperbolic streamlines, ∇·F = 0.',
    expr: ['k*x', '-k*y', '0'],
  },
  helical3d: {
    id: 'helical3d',
    label: 'Helical flow (3D)',
    tex: '\\mathbf F = (-y,\\ x,\\ k)',
    dims: 3,
    timeDependent: false,
    make: (k) => (x, y) => [-y, x, k],
    note: 'Rotation about z plus a uniform drift k along z: trajectories are helices.',
    expr: ['-y', 'x', 'k'],
  },
  radial3d: {
    id: 'radial3d',
    label: 'Radial (3D)',
    tex: '\\mathbf F = k\\,(x,\\ y,\\ z)',
    dims: 3,
    timeDependent: false,
    make: (k) => (x, y, z) => [k * x, k * y, k * z],
    note: 'Expands from (k>0) or contracts to (k<0) the origin in all three directions; ∇·F = 3k.',
    expr: ['k*x', 'k*y', 'k*z'],
  },
  rotating: {
    id: 'rotating',
    label: 'Rotating uniform field (time-dependent)',
    tex: '\\mathbf F(t) = (\\cos kt,\\ \\sin kt,\\ 0)',
    dims: 2,
    timeDependent: true,
    make: (k) => (_x, _y, _z, t) => [Math.cos(k * t), Math.sin(k * t), 0],
    note: 'Uniform in space but rotating in time. Every instantaneous streamline is a straight line, yet particle trajectories are circles of radius 1/k: streamlines ≠ trajectories for unsteady fields.',
    expr: ['cos(k*t)', 'sin(k*t)', '0'],
  },
};
