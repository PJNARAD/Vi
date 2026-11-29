import { solveKepler, localPosition, translatedPosition, localVelocity, translatedVelocity, DEFAULT_PLANETS, keplerPeriod, sampleTrajectory, norm } from '../math/orbit';
import { rk4Step, integrateTrajectory, integrateStreamline, divergence, curl, FIELD_PRESETS, vcross, vdot, vlen, vnormalize } from '../math/vectors';
import { CURVE_PRESETS, SURFACE_PRESETS, curveTangent, surfacePartials, curveLength } from '../math/parametric';

const earth = { ...DEFAULT_PLANETS[2], e: 0, phase: 0, inclination: 0 };

describe('orbital model', () => {
  it("solves Kepler's equation", () => {
    for (const e of [0, 0.2, 0.7, 0.95]) for (const M of [-3, -0.5, 0.1, 1, 2.9, 7]) {
      const E = solveKepler(M, e);
      expect(E - e * Math.sin(E)).toBeCloseTo(M, 10);
    }
  });
  it('reproduces r(t) = (v t, R cos ωt, R sin ωt) for a circular orbit with zero tilt', () => {
    const frame = { vSun: 3, tilt: 0, rate: 1 };
    for (const t of [0, 0.1, 0.37, 1.5]) {
      const p = translatedPosition(earth, frame, t);
      expect(p.x).toBeCloseTo(3 * t, 10);
      expect(p.y).toBeCloseTo(Math.cos(2 * Math.PI * t), 10);
      expect(p.z).toBeCloseTo(Math.sin(2 * Math.PI * t), 10);
    }
  });
  it('translated frame reduces to the local frame when v = 0', () => {
    const frame = { vSun: 0, tilt: 30, rate: 1 };
    const p = DEFAULT_PLANETS[3];
    for (const t of [0, 0.4, 1.3]) expect(translatedPosition(p, frame, t)).toEqual(localPosition(p, frame, t));
  });
  it('with zero angular speed the planet just translates with the frame', () => {
    const frame = { vSun: 2, tilt: 10, rate: 0 };
    const p = DEFAULT_PLANETS[0];
    const p0 = translatedPosition(p, frame, 0);
    const p1 = translatedPosition(p, frame, 1.5);
    expect(p1.x - p0.x).toBeCloseTo(3, 10);
    expect(p1.y).toBeCloseTo(p0.y, 12);
    expect(p1.z).toBeCloseTo(p0.z, 12);
  });
  it('time reversal: position at −t mirrors the orbit traversed backwards', () => {
    const frame = { vSun: 1, tilt: 0, rate: 1 };
    const fwd = localPosition(earth, frame, 0.25);
    const back = localPosition(earth, frame, -0.25);
    expect(back.y).toBeCloseTo(fwd.y, 10);
    expect(back.z).toBeCloseTo(-fwd.z, 10);
  });
  it('ellipse: perihelion a(1−e) and aphelion a(1+e) from the focus', () => {
    const mars = { ...DEFAULT_PLANETS[3], phase: 0, inclination: 0 };
    const frame = { vSun: 0, tilt: 0, rate: 1 };
    expect(norm(localPosition(mars, frame, 0))).toBeCloseTo(mars.a * (1 - mars.e), 10);
    expect(norm(localPosition(mars, frame, mars.period / 2))).toBeCloseTo(mars.a * (1 + mars.e), 8);
  });
  it('velocities are consistent with numerical derivatives and add the frame velocity', () => {
    const frame = { vSun: 4, tilt: 25, rate: 1 };
    const p = DEFAULT_PLANETS[1];
    const t = 0.31;
    const h = 1e-6;
    const a = localPosition(p, frame, t + h);
    const b = localPosition(p, frame, t - h);
    const v = localVelocity(p, frame, t);
    expect(v.x).toBeCloseTo((a.x - b.x) / (2 * h), 5);
    expect(v.y).toBeCloseTo((a.y - b.y) / (2 * h), 5);
    expect(translatedVelocity(p, frame, t).x).toBeCloseTo(v.x + 4, 10);
  });
  it("Kepler's third law in solar units", () => {
    expect(keplerPeriod(1)).toBe(1);
    expect(keplerPeriod(1.524)).toBeCloseTo(1.881, 2);
  });
  it('trail samples equal the computed positions', () => {
    const frame = { vSun: 2, tilt: 0, rate: 1 };
    const arr = sampleTrajectory((t) => translatedPosition(earth, frame, t), 0, 1, 11);
    const mid = translatedPosition(earth, frame, 0.5);
    expect(arr[5 * 3]).toBeCloseTo(mid.x, 5);
    expect(arr[5 * 3 + 1]).toBeCloseTo(mid.y, 5);
  });
});

describe('vector fields', () => {
  it('vector operations', () => {
    expect(vcross([1, 0, 0], [0, 1, 0])).toEqual([0, 0, 1]);
    expect(vdot([1, 2, 3], [4, 5, 6])).toBe(32);
    expect(vlen([3, 4, 0])).toBe(5);
    expect(vnormalize([0, 0, 0])).toEqual([0, 0, 0]);
  });
  it('RK4 integrates rigid rotation onto a circle', () => {
    const F = FIELD_PRESETS.rotational.make(1);
    const pts = integrateTrajectory(F, [1, 0, 0], 0, Math.PI, 400);
    const last = pts[pts.length - 1];
    expect(last[0]).toBeCloseTo(-1, 6);
    expect(last[1]).toBeCloseTo(0, 6);
  });
  it('RK4 is exact enough for exponential growth', () => {
    const F = FIELD_PRESETS.radial.make(1);
    let p: [number, number, number] = [1, 0, 0];
    for (let i = 0; i < 100; i++) p = rk4Step(F, p, 0, 0.01);
    expect(p[0]).toBeCloseTo(Math.E, 7);
  });
  it('divergence and curl of presets', () => {
    expect(divergence(FIELD_PRESETS.radial.make(1.5), [0.3, 0.2, 0], 0)).toBeCloseTo(3, 6);
    expect(divergence(FIELD_PRESETS.rotational.make(1), [0.3, 0.2, 0], 0)).toBeCloseTo(0, 6);
    expect(curl(FIELD_PRESETS.rotational.make(2), [0.3, 0.2, 0], 0)[2]).toBeCloseTo(4, 6);
    expect(curl(FIELD_PRESETS.vortex.make(1), [1, 1, 0], 0)[2]).toBeCloseTo(0, 5);
    expect(divergence(FIELD_PRESETS.radial3d.make(1), [0.3, 0.2, 0.1], 0)).toBeCloseTo(3, 6);
  });
  it('singular fields return NaN at the singularity', () => {
    expect(Number.isNaN(FIELD_PRESETS.source.make(1)(0, 0, 0, 0)[0])).toBe(true);
  });
  it('streamlines of a rotating field are straight while trajectories are circles', () => {
    const F = FIELD_PRESETS.rotating.make(1);
    const bounds = { min: [-5, -5, -1] as [number, number, number], max: [5, 5, 1] as [number, number, number] };
    const sl = integrateStreamline(F, [0, 0, 0], 0, 0.05, 40, bounds);
    sl.forEach((p) => expect(Math.abs(p[1])).toBeLessThan(1e-9)); // straight along x at t = 0
    const traj = integrateTrajectory(F, [0, 0, 0], 0, 2 * Math.PI, 800);
    const end = traj[traj.length - 1];
    expect(Math.hypot(end[0], end[1])).toBeLessThan(1e-5); // returns to start after one period
  });
});

describe('parametric geometry', () => {
  it('circle and helix points', () => {
    const circle = CURVE_PRESETS.find((c) => c.id === 'circle')!;
    expect(circle.r(Math.PI / 2, 2, 0)[1]).toBeCloseTo(2, 12);
    const helix = CURVE_PRESETS.find((c) => c.id === 'helix')!;
    expect(helix.r(2 * Math.PI, 1, 0.5)[2]).toBeCloseTo(Math.PI, 12);
  });
  it('tangent of the circle is perpendicular to the radius', () => {
    const circle = CURVE_PRESETS[0];
    const r = (t: number) => circle.r(t, 2, 0);
    for (const t of [0.2, 1, 3]) expect(vdot(r(t), curveTangent(r, t))).toBeCloseTo(0, 6);
    expect(curveLength(r, 0, 2 * Math.PI)).toBeCloseTo(4 * Math.PI, 3);
  });
  it('sphere points have radius a and outward normals', () => {
    const s = SURFACE_PRESETS.find((p) => p.id === 'sphere')!;
    const r = (u: number, v: number) => s.r(u, v, 2, 0);
    const p = r(0.7, 1.1);
    expect(vlen(p)).toBeCloseTo(2, 12);
    const { normal } = surfacePartials(r, 0.7, 1.1);
    expect(Math.abs(vdot(normal, vnormalize(p)))).toBeCloseTo(1, 6);
  });
  it('Möbius strip seam: r(2π, v) = r(0, −v) and the normal flips', () => {
    const m = SURFACE_PRESETS.find((p) => p.id === 'mobius')!;
    const r = (u: number, v: number) => m.r(u, v, 2, 1);
    const a = r(2 * Math.PI, 0.5);
    const b = r(0, -0.5);
    a.forEach((v, i) => expect(v).toBeCloseTo(b[i], 12));
    const n0 = surfacePartials(r, 0, 0).normal;
    const n1 = surfacePartials(r, 2 * Math.PI, 0).normal;
    expect(vdot(n0, n1)).toBeCloseTo(-1, 6);
  });
  it('torus points satisfy the implicit equation', () => {
    const t = SURFACE_PRESETS.find((p) => p.id === 'torus')!;
    const [x, y, z] = t.r(1.3, 2.1, 2, 0.5);
    expect(Math.pow(Math.hypot(x, y) - 2, 2) + z * z).toBeCloseTo(0.25, 12);
  });
});
