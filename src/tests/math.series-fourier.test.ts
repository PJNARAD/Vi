import {
  TAYLOR_FUNCTIONS, taylorCoefficients, taylorPartialSum, taylorPartialSumFractional, convergenceInfo, taylorError, maxErrorOn, taylorPolynomialTex,
} from '../math/series';
import {
  FOURIER_PRESETS, numericalCoefficients, fourierPartialSum, fourierErrorStats, peakOnInterval, GIBBS_FRACTION, wrapToPeriod, amplitudeSpectrum, harmonic,
} from '../math/fourier';

describe('Taylor series', () => {
  it('S_0 is the constant f(a)', () => {
    const fn = TAYLOR_FUNCTIONS.exp;
    const co = taylorCoefficients(fn, 0.5, 6);
    expect(taylorPartialSum(co, 0.5, 3, 0)).toBeCloseTo(Math.exp(0.5), 12);
  });
  it('Maclaurin coefficients of e^x are 1/k!', () => {
    const co = taylorCoefficients(TAYLOR_FUNCTIONS.exp, 0, 5);
    expect(co).toEqual([1, 1, 1 / 2, 1 / 6, 1 / 24, 1 / 120]);
  });
  it('sin x: only odd powers with alternating signs', () => {
    const co = taylorCoefficients(TAYLOR_FUNCTIONS.sin, 0, 7);
    expect(co[0]).toBeCloseTo(0);
    expect(co[1]).toBeCloseTo(1);
    expect(co[2]).toBeCloseTo(0);
    expect(co[3]).toBeCloseTo(-1 / 6);
    expect(co[5]).toBeCloseTo(1 / 120);
    expect(co[7]).toBeCloseTo(-1 / 5040);
  });
  it('cos x about a non-zero centre converges to cos', () => {
    const co = taylorCoefficients(TAYLOR_FUNCTIONS.cos, 1, 25);
    expect(taylorPartialSum(co, 1, 2.5)).toBeCloseTo(Math.cos(2.5), 10);
  });
  it('ln(1+x) converges inside (−1, 1] and has the right radius', () => {
    const fn = TAYLOR_FUNCTIONS.ln1p;
    const co = taylorCoefficients(fn, 0, 200);
    expect(taylorPartialSum(co, 0, 0.5)).toBeCloseTo(Math.log(1.5), 10);
    const info = convergenceInfo(fn, 0);
    expect(info.radius).toBe(1);
    expect(info.inside(1)).toBe(true); // alternating harmonic series converges
    expect(info.inside(-1)).toBe(false);
    expect(info.inside(1.5)).toBe(false);
    expect(Number.isNaN(taylorError(fn, co, 0, -2))).toBe(true); // outside the domain of f
  });
  it('1/(1−x) diverges outside |x − a| < |1 − a|', () => {
    const fn = TAYLOR_FUNCTIONS.geometric;
    const co = taylorCoefficients(fn, 0, 60);
    expect(taylorPartialSum(co, 0, 0.5)).toBeCloseTo(2, 10);
    // outside the radius the partial sums blow up
    expect(Math.abs(taylorPartialSum(co, 0, 1.5))).toBeGreaterThan(1e6);
    const info = convergenceInfo(fn, -1);
    expect(info.radius).toBe(2);
    expect(info.interval).toEqual([-3, 1]);
    expect(info.inside(1)).toBe(false);
  });
  it('error decreases with more terms (inside the interval)', () => {
    const fn = TAYLOR_FUNCTIONS.exp;
    const co = taylorCoefficients(fn, 0, 12);
    const e3 = maxErrorOn(fn, co, 0, -2, 2, 200, 3).max;
    const e8 = maxErrorOn(fn, co, 0, -2, 2, 200, 8).max;
    expect(e8).toBeLessThan(e3);
    expect(taylorError(fn, co, 0, 1, 1)).toBeCloseTo(Math.E - 2, 12);
  });
  it('fractional partial sums interpolate between S_n and S_{n+1}', () => {
    const co = taylorCoefficients(TAYLOR_FUNCTIONS.exp, 0, 5);
    const s2 = taylorPartialSum(co, 0, 1, 2);
    const s3 = taylorPartialSum(co, 0, 1, 3);
    expect(taylorPartialSumFractional(co, 0, 1, 2.5)).toBeCloseTo((s2 + s3) / 2, 12);
  });
  it('renders the polynomial in TeX', () => {
    const co = taylorCoefficients(TAYLOR_FUNCTIONS.exp, 0, 2);
    expect(taylorPolynomialTex(co, 0, 2)).toBe('1 + x + 0.5\\,x^{2}');
  });
});

describe('Fourier series', () => {
  it('wraps to the principal period', () => {
    expect(wrapToPeriod(3 * Math.PI / 2)).toBeCloseTo(-Math.PI / 2, 12);
    expect(wrapToPeriod(Math.PI)).toBeCloseTo(Math.PI, 12);
  });
  it('numerical coefficients match closed forms for every preset', () => {
    for (const p of Object.values(FOURIER_PRESETS)) {
      const ex = p.exact(15);
      const num = numericalCoefficients(p.f, 15, 8192);
      for (let n = 0; n <= 15; n++) {
        expect(num.a[n]).toBeCloseTo(ex.a[n], 4);
        expect(num.b[n]).toBeCloseTo(ex.b[n], 4);
      }
    }
  });
  it('zero-term approximation is the mean value a0/2', () => {
    const co = numericalCoefficients((x) => 2 + Math.sin(x), 3);
    expect(fourierPartialSum(co, 1.234, 0)).toBeCloseTo(2, 8);
  });
  it('one-term square-wave sum is (4/π) sin x', () => {
    const co = FOURIER_PRESETS.square.exact(5);
    expect(fourierPartialSum(co, 0.7, 1)).toBeCloseTo((4 / Math.PI) * Math.sin(0.7), 12);
    expect(fourierPartialSum(co, 0.7, 2)).toBeCloseTo((4 / Math.PI) * Math.sin(0.7), 12); // b_2 = 0
  });
  it('symmetry: odd functions have a_n = 0, even functions have b_n = 0', () => {
    const odd = numericalCoefficients((x) => x * x * x, 6);
    odd.a.forEach((v) => expect(Math.abs(v)).toBeLessThan(1e-9));
    const even = numericalCoefficients((x) => Math.abs(x), 6);
    even.b.forEach((v) => expect(Math.abs(v)).toBeLessThan(1e-9));
    expect(even.a[0] / 2).toBeCloseTo(Math.PI / 2, 5);
  });
  it('square wave shows Gibbs overshoot ≈ 8.95% of the jump', () => {
    const co = FOURIER_PRESETS.square.exact(201);
    const peak = peakOnInterval(co, 201, 0, 0.2, 8000);
    // jump = 2, so the peak approaches 1 + 2·0.0895 = 1.179
    expect(peak.value).toBeGreaterThan(1.17);
    expect(peak.value).toBeLessThan(1 + 2 * GIBBS_FRACTION + 0.002);
  });
  it('triangle wave converges uniformly (error shrinks)', () => {
    const p = FOURIER_PRESETS.triangle;
    const co = p.exact(41);
    const e5 = fourierErrorStats(p.f, co, 5).maxAbs;
    const e41 = fourierErrorStats(p.f, co, 41).maxAbs;
    expect(e41).toBeLessThan(e5);
    expect(e41).toBeLessThan(0.02);
  });
  it('square-wave max error does not shrink (Gibbs) while RMS does', () => {
    const p = FOURIER_PRESETS.square;
    const co = p.exact(101);
    const s9 = fourierErrorStats(p.f, co, 9, -Math.PI, Math.PI, 4000);
    const s101 = fourierErrorStats(p.f, co, 101, -Math.PI, Math.PI, 4000);
    expect(s101.rms).toBeLessThan(s9.rms);
    expect(s101.maxAbs).toBeGreaterThan(0.15);
  });
  it('spectrum and harmonic helpers', () => {
    const co = FOURIER_PRESETS.square.exact(3);
    const s = amplitudeSpectrum(co);
    expect(s[1]).toBeCloseTo(4 / Math.PI, 12);
    expect(s[2]).toBe(0);
    expect(harmonic(co, 3, Math.PI / 2)).toBeCloseTo((4 / (3 * Math.PI)) * Math.sin((3 * Math.PI) / 2), 12);
  });
  it('custom functions with undefined samples are reported', () => {
    const r = numericalCoefficients((x) => Math.sqrt(x), 2, 1000);
    expect(r.invalidSamples).toBe(500);
  });
});
