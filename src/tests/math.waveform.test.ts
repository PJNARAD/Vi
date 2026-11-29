import { helixPoint, helixTangent, sineComponent, cosineComponent, complexValue, period, helixArcLength } from '../math/waveform';

const P = { A: 1, omega: 1, phi: 0 };
const close = (a: number, b: number) => expect(a).toBeCloseTo(b, 12);

describe('waveform / Euler helix', () => {
  it('matches the specification validation table (A=1, ω=1, φ=0)', () => {
    close(sineComponent(0, P), 0);
    close(cosineComponent(0, P), 1);
    close(sineComponent(Math.PI / 2, P), 1);
    close(cosineComponent(Math.PI / 2, P), 0);
    close(sineComponent(Math.PI, P), 0);
    close(cosineComponent(Math.PI, P), -1);
    close(sineComponent(2 * Math.PI, P), sineComponent(0, P));
    close(cosineComponent(2 * Math.PI, P), cosineComponent(0, P));
  });

  it('maps X = t, Y = sin, Z = cos', () => {
    const p = helixPoint(Math.PI / 2, P);
    close(p.x, Math.PI / 2);
    close(p.y, 1);
    close(p.z, 0);
  });

  it('applies amplitude, frequency and phase', () => {
    const q = { A: 2, omega: 3, phi: Math.PI / 4 };
    const t = 0.7;
    close(helixPoint(t, q).y, 2 * Math.sin(3 * t + Math.PI / 4));
    close(helixPoint(t, q).z, 2 * Math.cos(3 * t + Math.PI / 4));
  });

  it('phase shift of π/2 turns sine into cosine', () => {
    for (const t of [0, 0.3, 1.2, 4]) close(sineComponent(t, { A: 1, omega: 1, phi: Math.PI / 2 }), cosineComponent(t, P));
  });

  it('the (cos, sin) pair lies on a circle of radius A', () => {
    for (const t of [0, 0.5, 2, 5]) {
      const z = complexValue(t, { A: 1.5, omega: 2, phi: 0.3 });
      close(Math.hypot(z.re, z.im), 1.5);
    }
  });

  it('tangent equals the numerical derivative', () => {
    const q = { A: 1.3, omega: 2, phi: 0.2 };
    const t = 0.9;
    const h = 1e-6;
    const a = helixPoint(t + h, q);
    const b = helixPoint(t - h, q);
    const tan = helixTangent(t, q);
    expect(tan.x).toBeCloseTo((a.x - b.x) / (2 * h), 6);
    expect(tan.y).toBeCloseTo((a.y - b.y) / (2 * h), 6);
    expect(tan.z).toBeCloseTo((a.z - b.z) / (2 * h), 6);
  });

  it('period and arc length', () => {
    close(period({ A: 1, omega: 2, phi: 0 }), Math.PI);
    expect(period({ A: 1, omega: 0, phi: 0 })).toBe(Infinity);
    close(helixArcLength(0, 2 * Math.PI, P), Math.SQRT2 * 2 * Math.PI);
  });
});
