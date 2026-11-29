import { compileExpression } from '../math/parser';
import { sampleGrid, marchingSquares, gradient, contourLevels } from '../math/sampling';
import { colormap } from '../math/colormap';
import { fmt, piFraction, texAngle } from '../math/format';

describe('expression parser', () => {
  it('evaluates supported expressions', () => {
    const r = compileExpression('A * sin(w * t + phi)', ['A', 'w', 't', 'phi']);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.evaluate({ A: 2, w: 1, t: Math.PI / 2, phi: 0 })).toBeCloseTo(2, 12);
    const s = compileExpression('exp(-x^2-y^2)', ['x', 'y']);
    if (!s.ok) throw new Error(s.error);
    expect(s.evaluate({ x: 0, y: 0 })).toBe(1);
  });
  it('supports constants and implicit multiplication', () => {
    const r = compileExpression('2pi*x + e', ['x']);
    if (!r.ok) throw new Error(r.error);
    expect(r.evaluate({ x: 1 })).toBeCloseTo(2 * Math.PI + Math.E, 12);
  });
  it('returns NaN for non-real results instead of complex numbers', () => {
    const r = compileExpression('sqrt(x)', ['x']);
    if (!r.ok) throw new Error(r.error);
    expect(Number.isNaN(r.evaluate({ x: -1 }))).toBe(true);
    const l = compileExpression('log(x)', ['x']);
    if (!l.ok) throw new Error(l.error);
    expect(Number.isNaN(l.evaluate({ x: -1 }))).toBe(true);
    const d = compileExpression('1/x', ['x']);
    if (!d.ok) throw new Error(d.error);
    expect(d.evaluate({ x: 0 })).toBe(Infinity);
  });
  it('reports syntax errors usefully', () => {
    const r = compileExpression('sin(x', ['x']);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.toLowerCase()).toContain('parenthesis');
  });
  it('rejects unknown variables and functions', () => {
    const r = compileExpression('x + q', ['x']);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain('q');
    const f = compileExpression('evaluate("1")', ['x']);
    expect(f.ok).toBe(false);
  });
  it('rejects assignments, objects and property access', () => {
    for (const bad of ['x = 2', 'f(x) = x', '{a: 1}', '[1,2]', 'x.y', 'import("fs")', 'x > 1 ? 1 : 0']) {
      expect(compileExpression(bad, ['x']).ok).toBe(false);
    }
  });
  it('limits expression size', () => {
    expect(compileExpression('x+'.repeat(200) + 'x', ['x']).ok).toBe(false);
    expect(compileExpression('', ['x']).ok).toBe(false);
  });
  it('rejects wrong arity at compile time', () => {
    expect(compileExpression('atan2(x)', ['x']).ok).toBe(false);
  });
});

describe('grid sampling and contours', () => {
  it('counts undefined samples', () => {
    const g = sampleGrid((x) => Math.sqrt(x), -1, 1, -1, 1, 3, 3);
    expect(g.invalidCount).toBe(3);
  });
  it('marching squares traces the unit circle for x² + y² = 1', () => {
    const g = sampleGrid((x, y) => x * x + y * y, -2, 2, -2, 2, 81, 81);
    const segs = marchingSquares(g, 1);
    expect(segs.length).toBeGreaterThan(40);
    for (let i = 0; i < segs.length; i += 2) expect(Math.hypot(segs[i], segs[i + 1])).toBeCloseTo(1, 2);
  });
  it('gradient of x² + y²', () => {
    const [gx, gy] = gradient((x, y) => x * x + y * y, 1, 2);
    expect(gx).toBeCloseTo(2, 6);
    expect(gy).toBeCloseTo(4, 6);
  });
  it('contour levels lie strictly inside the range', () => {
    expect(contourLevels(0, 10, 4)).toEqual([2, 4, 6, 8]);
    expect(contourLevels(1, 1, 4)).toEqual([]);
  });
});

describe('formatting helpers', () => {
  it('formats numbers sensibly', () => {
    expect(fmt(-0.0000001, 3)).toBe('0.000');
    expect(fmt(NaN)).toBe('undefined');
    expect(fmt(-1.5, 2)).toBe('−1.50');
  });
  it('recognises π fractions', () => {
    expect(piFraction(Math.PI / 2)).toBe('\\tfrac{\\pi}{2}');
    expect(piFraction(-Math.PI)).toBe('-\\pi');
    expect(piFraction(0.1234)).toBeNull();
    expect(texAngle(0.5)).toBe('0.500');
  });
  it('colour map clamps and handles NaN', () => {
    expect(colormap(-1)).toEqual(colormap(0));
    expect(colormap(NaN)).toEqual(colormap(0));
  });
});
