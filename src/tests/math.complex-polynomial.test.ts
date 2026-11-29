import { c, add, mul, div, abs, conj, cexp, approxEq, formatComplex } from '../math/complex';
import {
  coefficientsFromRoots, evaluate, elementarySymmetric, vietaRelation, findRoots, groupRoots,
  conjugatePairs, multiply, polynomialTex, sampleMagnitude, magnitudeAt, transformHeight, combinations, factoredTex,
} from '../math/polynomial';

describe('complex arithmetic', () => {
  it('adds, multiplies and divides', () => {
    expect(add(c(1, 2), c(3, -1))).toEqual(c(4, 1));
    expect(mul(c(1, 2), c(3, 4))).toEqual(c(-5, 10));
    const q = div(c(-5, 10), c(3, 4));
    expect(q.re).toBeCloseTo(1, 12);
    expect(q.im).toBeCloseTo(2, 12);
    expect(abs(c(3, 4))).toBe(5);
    expect(conj(c(1, 2))).toEqual(c(1, -2));
  });
  it('division by zero yields NaN instead of throwing', () => {
    const q = div(c(1, 1), c(0, 0));
    expect(Number.isNaN(q.re)).toBe(true);
  });
  it("satisfies Euler's formula e^{iπ} = −1", () => {
    expect(approxEq(cexp(c(0, Math.PI)), c(-1, 0), 1e-12)).toBe(true);
  });
  it('formats complex numbers', () => {
    expect(formatComplex(c(1, -2), 1)).toBe('1.0 − 2.0i');
    expect(formatComplex(c(0, 1), 1)).toBe('1.0i');
  });
});

const re = (v: { re: number }) => v.re;

describe('polynomial reconstruction', () => {
  it('x² − 1 from roots ±1', () => {
    const co = coefficientsFromRoots([c(1), c(-1)]);
    expect(co.map(re)).toEqual([-1, 0, 1]);
  });
  it('x² + 1 from roots ±i (real coefficients)', () => {
    const co = coefficientsFromRoots([c(0, 1), c(0, -1)]);
    expect(co.map(re)).toEqual([1, 0, 1]);
    co.forEach((a) => expect(Math.abs(a.im)).toBeLessThan(1e-15));
  });
  it('x² − 2x + 1 has a repeated root 1 with multiplicity 2', () => {
    const roots = [c(1), c(1)];
    expect(coefficientsFromRoots(roots).map(re)).toEqual([1, -2, 1]);
    const g = groupRoots(roots);
    expect(g).toHaveLength(1);
    expect(g[0].multiplicity).toBe(2);
  });
  it('x³ − 1 from the cube roots of unity', () => {
    const roots = [0, 1, 2].map((k) => c(Math.cos((2 * Math.PI * k) / 3), Math.sin((2 * Math.PI * k) / 3)));
    const co = coefficientsFromRoots(roots);
    const expected = [-1, 0, 0, 1];
    co.forEach((a, k) => {
      expect(a.re).toBeCloseTo(expected[k], 12);
      expect(a.im).toBeCloseTo(0, 12);
    });
    expect(conjugatePairs(roots)).toEqual([[1, 2]]);
  });
  it('non-monic: 2(x − 1)(x − 3) = 2x² − 8x + 6', () => {
    expect(coefficientsFromRoots([c(1), c(3)], c(2)).map(re)).toEqual([6, -8, 2]);
  });
  it('agrees with direct polynomial multiplication', () => {
    const roots = [c(1, 2), c(-0.5), c(2, -1)];
    const direct = roots.reduce((acc, r) => multiply(acc, [c(-r.re, -r.im), c(1)]), [c(1)]);
    const fromRoots = coefficientsFromRoots(roots);
    direct.forEach((a, k) => expect(approxEq(a, fromRoots[k], 1e-12)).toBe(true));
  });
  it('roots evaluate to zero', () => {
    const roots = [c(1, 2), c(1, -2), c(-1.5), c(0.3, 0.1)];
    const co = coefficientsFromRoots(roots, c(-1.7));
    roots.forEach((r) => expect(abs(evaluate(co, r))).toBeLessThan(1e-12));
  });
});

describe("Vieta's formulas", () => {
  const roots = [c(1, 2), c(1, -2), c(-1.5), c(0.3, 0.1), c(2)];
  const lead = c(2.5);
  const co = coefficientsFromRoots(roots, lead);
  it('sum of roots = −a_{n−1}/a_n', () => {
    const v = vietaRelation(roots, co, 1);
    const sum = roots.reduce((a, b) => add(a, b), c(0));
    expect(approxEq(v.fromRoots, sum, 1e-12)).toBe(true);
    expect(v.error).toBeLessThan(1e-12);
  });
  it('holds for every k = 1..n (including the product of roots)', () => {
    for (let k = 1; k <= roots.length; k++) expect(vietaRelation(roots, co, k).error).toBeLessThan(1e-11);
    const prod = roots.reduce((a, b) => mul(a, b), c(1));
    expect(approxEq(elementarySymmetric(roots, 5), prod, 1e-12)).toBe(true);
  });
  it('e_k matches brute-force sums over combinations', () => {
    for (let k = 1; k <= 5; k++) {
      const brute = combinations(5, k).reduce((acc, idx) => add(acc, idx.reduce((p, i) => mul(p, roots[i]), c(1))), c(0));
      expect(approxEq(brute, elementarySymmetric(roots, k), 1e-12)).toBe(true);
    }
    expect(combinations(5, 2)).toHaveLength(10);
  });
});

describe('numerical root finding (Durand–Kerner)', () => {
  it('recovers known roots of a quintic', () => {
    const roots = [c(-2), c(-0.5, 1), c(-0.5, -1), c(1), c(2.5)];
    const { roots: found, converged } = findRoots(coefficientsFromRoots(roots));
    expect(converged).toBe(true);
    for (const r of roots) expect(Math.min(...found.map((f) => abs({ re: f.re - r.re, im: f.im - r.im })))).toBeLessThan(1e-9);
  });
  it('handles a repeated root within the documented tolerance', () => {
    const { roots: found } = findRoots(coefficientsFromRoots([c(1), c(1), c(-2)]));
    const ones = found.filter((f) => abs({ re: f.re - 1, im: f.im }) < 1e-5);
    expect(ones).toHaveLength(2);
    expect(groupRoots(found, 1e-5).find((g) => g.multiplicity === 2)).toBeTruthy();
  });
  it('handles x² + 1 (complex conjugate pair)', () => {
    const { roots: found } = findRoots([c(1), c(0), c(1)]);
    expect(found.map((r) => Number(r.im.toFixed(9))).sort()).toEqual([-1, 1]);
  });
  it('ignores zero leading coefficients', () => {
    const { roots: found } = findRoots([c(-1), c(1), c(0)]);
    expect(found).toHaveLength(1);
    expect(found[0].re).toBeCloseTo(1, 10);
  });
});

describe('magnitude surface', () => {
  it('|P| is (near) zero at every root sample', () => {
    const roots = [c(1, 1), c(1, -1), c(-1)];
    const co = coefficientsFromRoots(roots);
    roots.forEach((r) => expect(magnitudeAt(co, r.re, r.im)).toBeLessThan(1e-12));
    // a grid that contains the root lattice points has min 0
    const g = sampleMagnitude(co, -2, 2, -2, 2, 41);
    expect(g.min).toBeLessThan(1e-12);
  });
  it('documents height transforms', () => {
    expect(transformHeight(Math.E - 1, 'log', 0)).toBeCloseTo(1, 12);
    expect(transformHeight(50, 'clip', 10)).toBe(10);
    expect(transformHeight(3, 'linear', 10)).toBe(3);
  });
});

describe('formatting', () => {
  it('renders polynomials in TeX', () => {
    expect(polynomialTex([c(-1), c(0), c(1)], 'x')).toBe('x^{2} - 1');
    expect(polynomialTex([c(1), c(-2), c(1)], 'x')).toBe('x^{2} - 2x + 1');
    expect(polynomialTex([c(6), c(-8), c(2)], 'z')).toBe('2z^{2} - 8z + 6');
    expect(factoredTex([c(1), c(1)], c(1), 'x')).toBe('(x - 1)^{2}');
  });
});
