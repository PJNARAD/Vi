import { useUiColor } from '../../hooks/useUiColor';
import { useEffect, useMemo } from 'react';
import { useStore } from 'zustand';
import { ModuleLayout } from '../../components/layout/ModuleLayout';
import { Section, Segmented, Slider, Toggle } from '../../components/controls/Controls';
import { Callout, Readout } from '../../components/hud/Readout';
import { LearningPanel, type LearningContent } from '../../components/hud/LearningPanel';
import { BarChart, LinePlot } from '../../components/charts/LinePlot';
import { Tex } from '../../components/equations/Tex';
import { applyPreset } from '../../components/hud/CameraToolbar';
import { Viewport } from '../shared/Viewport';
import type { AxesConfig } from '../shared/Axes';
import type { CameraPreset, V3 } from '../shared/mapping';
import { useClockDriver, useClockValue } from '../../store/clock';
import { useCameraStore } from '../../store/useCameraStore';
import { TAYLOR_FUNCTIONS, convergenceInfo, maxErrorOn, taylorCoefficients, taylorPartialSum, taylorPartialSumFractional, taylorPolynomialTex } from '../../math/series';
import { FOURIER_PRESETS, GIBBS_FRACTION, amplitudeSpectrum, fourierErrorStats, fourierPartialSum, fourierPartialSumFractional, numericalCoefficients, peakOnInterval } from '../../math/fourier';
import { fmt, fmtPlain, piLabel, texTrim } from '../../math/format';
import { FOURIER_MAX, TAYLOR_MAX, fourierClock, seriesParams, taylorClock } from './params';
import { SERIES_COLORS, SeriesScene, type Slice } from './SeriesScene';

export const SERIES_CAMERA: CameraPreset[] = [
  { id: 'iso', label: '3D Slices', short: '3D', dir: [0.85, 0.55, 1.3], up: [0, 1, 0], projection: 'perspective', description: 'Components fanned out along the term axis', key: '1' },
  { id: 'xy', label: 'Front · Sum', short: 'Front', dir: [0, 0, 1], up: [0, 1, 0], projection: 'orthographic', description: 'All slices overlap: the classic 2D picture', key: '2' },
  { id: 'side', label: 'Side · Spectrum', short: 'Side', dir: [-1, 0, 0], up: [0, 1, 0], projection: 'orthographic', description: 'Looking along x: amplitudes per term', key: '3' },
  { id: 'top', label: 'Top', short: 'Top', dir: [0, 1, 0], up: [0, 0, -1], projection: 'orthographic', description: 'Looking down on the stack', key: '4' },
];

const TAYLOR_VIEW: Record<string, [number, number]> = { exp: [-3, 3], sin: [-2 * Math.PI, 2 * Math.PI], cos: [-2 * Math.PI, 2 * Math.PI], ln1p: [-1.5, 3], geometric: [-2.5, 2] };

export default function SeriesModule() {
  const uiColor = useUiColor();
  const v = seriesParams.use((s) => s);
  const set = seriesParams.set;
  const isT = v.tab === 'taylor';
  const clock = isT ? taylorClock : fourierClock;
  useClockDriver(clock);

  // clock ↔ integer parameter (URL state)
  useEffect(() => {
    clock.getState().pause();
    clock.getState().setTime(isT ? seriesParams.get().n : seriesParams.get().N);
    return clock.subscribe((s) => {
      if (s.playing) return;
      const r = Math.round(s.time);
      const key = isT ? 'n' : 'N';
      if (Math.abs(s.time - r) > 1e-9) clock.setState({ time: r });
      if (seriesParams.get()[key] !== r) set({ [key]: r });
    });
  }, [clock, isT, set]);
  const nLive = useClockValue(clock, (s) => s.time, 60);
  const playing = useStore(clock, (s) => s.playing);
  const nInt = Math.floor(nLive + 1e-9);

  // ---------------- Taylor model ----------------
  const fn = TAYLOR_FUNCTIONS[v.fn];
  const a = Math.max(fn.centerRange[0], Math.min(fn.centerRange[1], v.center));
  const tc = useMemo(() => taylorCoefficients(fn, a, TAYLOR_MAX), [fn, a]);
  const conv = useMemo(() => convergenceInfo(fn, a), [fn, a]);

  // ---------------- Fourier model ----------------
  const wave = FOURIER_PRESETS[v.wave];
  const exact = useMemo(() => wave.exact(FOURIER_MAX), [wave]);
  const numeric = useMemo(() => numericalCoefficients(wave.f, FOURIER_MAX, 4096), [wave]);
  const fc = v.coeffs === 'exact' ? exact : numeric;
  const coeffDiff = useMemo(() => Math.max(...exact.a.map((x, i) => Math.abs(x - numeric.a[i])), ...exact.b.map((x, i) => Math.abs(x - numeric.b[i]))), [exact, numeric]);

  // ---------------- scene inputs ----------------
  const xr: [number, number] = isT ? TAYLOR_VIEW[v.fn] : [-2 * Math.PI, 2 * Math.PI];
  const yr: [number, number] = useMemo(() => {
    if (!isT) return [-1.6, 1.6];
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i <= 200; i++) {
      const x = xr[0] + ((xr[1] - xr[0]) * i) / 200;
      const y = fn.domain(x) ? fn.f(x) : NaN;
      if (Number.isFinite(y)) { lo = Math.min(lo, y); hi = Math.max(hi, y); }
    }
    return [Math.max(-6, Math.min(lo, -1) - 0.6), Math.min(6, Math.max(hi, 1) + 0.6)];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isT, v.fn]);
  const xKey = `${xr[0]},${xr[1]}`;
  const xMemo = useMemo<[number, number]>(() => xr, [xKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const target = useMemo(() => (isT ? (x: number) => (fn.domain(x) ? fn.f(x) : NaN) : wave.f), [isT, fn, wave]);
  const partial = useMemo(() => (isT ? (x: number, n: number) => taylorPartialSumFractional(tc, a, x, n) : (x: number, n: number) => fourierPartialSumFractional(fc, x, n)), [isT, tc, a, fc]);
  const slices: Slice[] = useMemo(() => {
    if (isT) return Array.from({ length: TAYLOR_MAX + 1 }, (_, k) => ({ index: k, f: (x: number) => tc[k] * Math.pow(x - a, k), amplitude: Math.abs(tc[k]), zero: Math.abs(tc[k]) < 1e-14 }));
    return Array.from({ length: FOURIER_MAX }, (_, i) => {
      const n = i + 1;
      return { index: n, f: (x: number) => fc.a[n] * Math.cos(n * x) + fc.b[n] * Math.sin(n * x), amplitude: Math.hypot(fc.a[n], fc.b[n]), zero: Math.hypot(fc.a[n], fc.b[n]) < 1e-9 };
    });
  }, [isT, tc, a, fc]);
  const maxIdx = isT ? Math.max(v.n, nInt) : Math.max(v.N, nInt);
  const visibleSlices = useMemo(() => slices.filter((s) => s.index <= Math.max(maxIdx + 1, 1)), [slices, maxIdx]);
  const depth = (Math.max(maxIdx, 1) + 1) * v.spacing;
  const bounds = useMemo(() => ({ min: [xr[0] - 0.6, yr[0], v.layout === 'flat' ? -0.1 : -depth] as V3, max: [xr[1] + 0.8, yr[1], 0.1] as V3 }), [xr, yr, depth, v.layout]);
  const axes = useMemo<AxesConfig>(() => ({
    x: [xr[0], xr[1] + 0.3],
    y: [yr[0], yr[1]],
    z: [v.layout === 'flat' ? 0 : -depth, 0.01],
    labels: { x: 'x', y: isT ? 'y' : 'f(x)', z: '' },
    step: { x: isT && v.fn !== 'sin' && v.fn !== 'cos' ? 1 : Math.PI, y: yr[1] - yr[0] > 6 ? 2 : 1, z: 100 },
    format: isT && v.fn !== 'sin' && v.fn !== 'cos' ? undefined : { x: piLabel },
    grid: 'none',
    labelSize: 0.22,
    hide: { z: true },
  }), [xr, yr, depth, v.layout, isT, v.fn]);

  // ---------------- measurements ----------------
  const N = isT ? v.n : v.N;
  const probe = Math.max(xr[0], Math.min(xr[1], v.probe));
  const fP = target(probe);
  const sP = isT ? taylorPartialSum(tc, a, probe, N) : fourierPartialSum(fc, probe, N);
  const taylorMax = useMemo(() => (isT ? maxErrorOn(fn, tc, a, xr[0], xr[1], 500, v.n) : null), [isT, fn, tc, a, xKey, v.n]); // eslint-disable-line react-hooks/exhaustive-deps
  const fStats = useMemo(() => (!isT ? fourierErrorStats(wave.f, fc, v.N, -Math.PI, Math.PI, 2000) : null), [isT, wave, fc, v.N]);
  const gibbs = useMemo(() => {
    if (isT || !wave.discontinuous || v.N < 1) return null;
    const peak = v.wave === 'square' ? peakOnInterval(fc, v.N, 0, Math.PI / 2) : peakOnInterval(fc, v.N, Math.PI / 2, Math.PI);
    const jumpHalf = 1; // square jumps −1→1, sawtooth 1→−1: half-jump 1
    return { peak, overshoot: peak.value - jumpHalf, limit: 2 * GIBBS_FRACTION };
  }, [isT, wave, fc, v.N, v.wave]);

  const plotSeries = useMemo(() => {
    const pts = 300;
    const T: Array<[number, number]> = [], S: Array<[number, number]> = [], E: Array<[number, number]> = [];
    for (let i = 0; i < pts; i++) {
      const x = xr[0] + ((xr[1] - xr[0]) * i) / (pts - 1);
      const f = target(x);
      const s = isT ? taylorPartialSum(tc, a, x, N) : fourierPartialSum(fc, x, N);
      T.push([x, f]);
      S.push([x, Math.max(yr[0] - 1, Math.min(yr[1] + 1, s))]);
      E.push([x, Math.abs(f - s)]);
    }
    return { T, S, E };
  }, [xKey, target, isT, tc, a, fc, N, yr]); // eslint-disable-line react-hooks/exhaustive-deps

  const bands: Array<[number, number]> = isT && Number.isFinite(conv.radius) ? [conv.interval] : [];
  const probeOutside = isT && !conv.inside(probe);

  const equationTex = isT
    ? `T_{${N}}(x) = \\sum_{k=0}^{${N}} \\frac{f^{(k)}(${texTrim(a, 2)})}{k!}${Math.abs(a) < 1e-12 ? 'x' : `(x ${a < 0 ? '+' : '-'} ${texTrim(Math.abs(a), 2)})`}^k${N <= 5 ? ` = ${taylorPolynomialTex(tc, a, N)}` : ''}`
    : `S_{${N}}(x) = \\frac{a_0}{2} + \\sum_{n=1}^{${N}} \\big(a_n\\cos nx + b_n\\sin nx\\big)`;

  // ---------------- learning ----------------
  const learn: LearningContent = isT
    ? {
        concept: <p>A Taylor polynomial matches a function's value and first n derivatives at one point. Adding terms improves the match near the centre — but only inside the interval of convergence does the infinite series actually equal the function.</p>,
        definition: (
          <>
            <Tex block tex="T_n(x) = \sum_{k=0}^{n} \frac{f^{(k)}(a)}{k!}(x-a)^k" />
            <p>For <Tex tex={fn.tex} /> about a = {fmt(a, 2)} the general term is <Tex tex={fn.termTex} />; the radius of convergence is {Number.isFinite(conv.radius) ? fmt(conv.radius, 3) : '∞'} and the interval is <Tex tex={conv.intervalTex} />.</p>
          </>
        ),
        geometry: <p>Each magenta slice behind the front plane is one term <Tex tex="c_k(x-a)^k" />, placed at depth k. The cyan curve on the front plane is their sum. In the front view (key 2) all slices overlap and you see the usual 2D graph; the green band marks the interval of convergence.</p>,
        controls: <ul><li>Function and centre a choose the expansion.</li><li>The term slider (or play) adds terms one at a time; playing interpolates smoothly between n and n+1.</li><li>The probe x reports f, Tₙ and the error at one point.</li></ul>,
        observe: <ul><li>For eˣ, sin and cos the error shrinks everywhere as n grows (entire functions).</li><li>For ln(1+x) and 1/(1−x) the partial sums peel away beyond the convergence interval no matter how many terms you add.</li><li>Moving the centre a moves the interval with it.</li></ul>,
        experiments: [
          {
            id: 'taylor-geometric',
            title: 'Watch the geometric series diverge',
            steps: ['Select 1/(1−x) about a = 0.', 'Animate from 0 terms.'],
            setup: () => { set({ tab: 'taylor', fn: 'geometric', center: 0 }); taylorClock.getState().setTime(0); setTimeout(() => taylorClock.getState().play(), 50); applyPreset(SERIES_CAMERA[1]); },
            observe: 'Inside (−1, 1) the cyan curve hugs the target; outside it swings ever more wildly with alternating sign for x < −1.',
            explain: <>The series <Tex tex="\sum x^k" /> converges only for |x| &lt; 1: its terms do not go to zero elsewhere.</>,
          },
          {
            id: 'taylor-ln',
            title: 'Endpoints matter: ln(1 + x)',
            steps: ['Select ln(1+x) about 0 with n = 20.', 'Probe x = 1 and x = −0.99.'],
            setup: () => { set({ tab: 'taylor', fn: 'ln1p', center: 0, n: 20, probe: 1 }); taylorClock.getState().setTime(20); },
            observe: 'At x = 1 the error is small but shrinks slowly (alternating harmonic series); near x = −1 convergence is very slow and the function itself blows up.',
            explain: 'The interval of convergence is (−1, 1]: the right endpoint is included (conditionally convergent), the left is not.',
          },
        ],
        explanation: <p>Taylor coefficients are local information (derivatives at a). Whether that local information determines the function far away depends on the nearest singularity in the complex plane: for 1/(1−x) and ln(1+x) it sits at distance 1 from 0, which is exactly the radius of convergence.</p>,
        limitations: <ul><li>Curves are clipped to the visible y-range; clipped regions are not drawn rather than squashed.</li><li>Maximum error is evaluated on 500 samples of the visible x-range, restricted to the convergence interval and the domain of f.</li><li>Terms are evaluated in double precision; for very large |x − a| and n round-off can dominate.</li></ul>,
      }
    : {
        concept: <p>Fourier series write a periodic function as a sum of sines and cosines of integer frequencies. Each harmonic is one simple wave; the partial sum S_N combines the first N.</p>,
        definition: (
          <>
            <Tex block tex="S_N(x) = \frac{a_0}{2} + \sum_{n=1}^{N}\big(a_n\cos nx + b_n\sin nx\big)" />
            <Tex block tex="a_n = \frac1\pi\int_{-\pi}^{\pi} f(x)\cos nx\,dx,\quad b_n = \frac1\pi\int_{-\pi}^{\pi} f(x)\sin nx\,dx" />
            <p>For this wave: <Tex tex={wave.coefficientTex} /></p>
          </>
        ),
        geometry: <p>Slice n (depth n) shows the n-th harmonic <Tex tex="a_n\cos nx + b_n\sin nx" />. The gold bars at the left edge form the amplitude spectrum along the harmonic axis. The front plane holds the target (white) and the partial sum (cyan).</p>,
        controls: <ul><li>N chooses how many harmonics are summed; play animates the accumulation.</li><li>Coefficients can be the exact closed form or computed numerically (midpoint rule, 4096 samples) — the difference is reported.</li><li>Slice spacing spreads the harmonic axis.</li></ul>,
        observe: <ul><li>Square and sawtooth waves (jumps) need many harmonics and their coefficients decay like 1/n; the continuous triangle wave converges much faster (1/n²).</li><li>Near each jump S_N overshoots by about 9% of the jump, however large N is — the Gibbs phenomenon. The overshoot gets narrower but not smaller.</li></ul>,
        experiments: [
          {
            id: 'fourier-gibbs',
            title: 'The Gibbs overshoot does not go away',
            steps: ['Square wave, front view.', 'Compare the peak readout at N = 5, 15, 39.'],
            setup: () => { set({ tab: 'fourier', wave: 'square', N: 39 }); fourierClock.getState().setTime(39); applyPreset(SERIES_CAMERA[1]); },
            observe: `The peak stays near 1.18 (overshoot ≈ ${fmt(2 * GIBBS_FRACTION, 3)}, i.e. ≈ 9% of the jump 2) while the ripples crowd toward the jump.`,
            explain: <>Pointwise the series converges away from jumps, but not uniformly: the overshoot tends to <Tex tex="\frac{2}{\pi}\mathrm{Si}(\pi) - 1 \approx 0.179" /> for a jump of 2.</>,
          },
          {
            id: 'fourier-triangle',
            title: 'Smoothness = fast convergence',
            steps: ['Set N = 5 for the triangle wave, then for the square wave.', 'Compare the RMS errors.'],
            setup: () => { set({ tab: 'fourier', wave: 'triangle', N: 5 }); fourierClock.getState().setTime(5); },
            observe: 'With only 3 non-zero harmonics the triangle approximation is already visually exact, unlike the square wave.',
            explain: 'Coefficients of a continuous, piecewise-smooth periodic function decay like 1/n²; a jump limits decay to 1/n.',
          },
        ],
        explanation: <p>Sines and cosines of different integer frequencies are orthogonal on [−π, π], so each coefficient is just the projection of f onto one harmonic. Truncating after N harmonics gives the best mean-square approximation with those frequencies — which is why the RMS error always decreases, even where the pointwise error (Gibbs) does not.</p>,
        limitations: <ul><li>Period fixed at 2π; two periods are shown.</li><li>At a jump the series converges to the midpoint (0), which is the value used for the target there.</li><li>Error statistics use 2000 midpoint samples of one period.</li></ul>,
      };

  // ---------------- panels ----------------
  const measurements = (
    <>
      {probeOutside && <Callout tone="warn" title="Outside the interval of convergence">x = {fmt(probe, 3)} is outside <Tex tex={conv.intervalTex} />: the Taylor series diverges here, so adding terms will not reduce the error.</Callout>}
      {isT && !fn.domain(probe) && <Callout tone="error">f is undefined at x = {fmt(probe, 3)} (domain <Tex tex={fn.domainTex} />).</Callout>}
      <Readout
        title={isT ? `Taylor · ${N} term${N === 1 ? '' : 's'} beyond c₀` : `Fourier · N = ${N}`}
        copyAll={`x=${fmtPlain(probe)} f=${fmtPlain(fP)} S=${fmtPlain(sP)}`}
        rows={[
          { label: 'probe x', value: fmt(probe, 4) },
          { label: 'f(x)', value: Number.isFinite(fP) ? fmt(fP, 6) : 'undefined' },
          { label: <span style={{ color: uiColor(SERIES_COLORS.sum) }}>{isT ? `T${N}(x)` : `S${N}(x)`}</span>, value: fmt(sP, 6) },
          { label: '|error| at x', value: Number.isFinite(fP) ? Math.abs(fP - sP).toExponential(3) : '—', tone: probeOutside ? 'warn' : 'default' },
          ...(isT
            ? [
                { label: 'radius of convergence', value: Number.isFinite(conv.radius) ? fmt(conv.radius, 4) : '∞' },
                { label: 'interval', value: <Tex tex={conv.intervalTex} /> },
                { label: 'max error (visible ∩ interval)', value: taylorMax ? `${taylorMax.max.toExponential(2)} at x=${fmt(taylorMax.at, 2)}` : '—' },
              ]
            : [
                { label: 'max error (one period)', value: fStats ? `${fmt(fStats.maxAbs, 4)} at x=${fmt(fStats.maxAt, 3)}` : '—', hint: 'Near jumps this does not go to 0 (Gibbs)' },
                { label: 'RMS error', value: fStats ? fStats.rms.toExponential(3) : '—' },
                { label: 'coefficients', value: v.coeffs === 'exact' ? 'exact closed form' : 'numerical (4096-pt midpoint)' },
                { label: 'max |exact − numeric|', value: coeffDiff.toExponential(2), tone: (coeffDiff < 1e-5 ? 'ok' : 'warn') as 'ok' | 'warn' },
              ]),
        ]}
      />
      {gibbs && (
        <Readout
          title="Gibbs phenomenon"
          rows={[
            { label: 'peak of S_N near jump', value: `${fmt(gibbs.peak.value, 5)} at x=${fmt(gibbs.peak.at, 4)}` },
            { label: 'overshoot', value: `${fmt(gibbs.overshoot, 5)} (${fmt((gibbs.overshoot / 2) * 100, 2)}% of jump)` },
            { label: 'limit N → ∞', value: `${fmt(gibbs.limit, 5)} (${fmt(GIBBS_FRACTION * 100, 2)}%)`, tone: 'accent' },
          ]}
        />
      )}
      <LinePlot
        title={isT ? 'Target and Taylor polynomial' : 'Target and partial sum'}
        series={[
          { points: plotSeries.T, color: SERIES_COLORS.target, label: 'f(x)', breakJump: 0.8 },
          { points: plotSeries.S, color: SERIES_COLORS.sum, label: isT ? `T${N}` : `S${N}` },
        ]}
        xRange={xr}
        yRange={yr}
        bands={bands.map(([lo, hi]) => ({ from: lo, to: hi, color: SERIES_COLORS.band, label: 'convergence' }))}
        vlines={[{ x: probe, color: '#FFD166' }]}
        xLabel="x"
      />
      <LinePlot title="Absolute error (log scale)" series={[{ points: plotSeries.E, color: SERIES_COLORS.error, label: '|f − partial sum|' }]} xRange={xr} logY xLabel="x" height={120} />
      {isT ? (
        <BarChart title="|cₖ| (Taylor coefficients)" values={tc.map(Math.abs)} labels={tc.map((_, k) => String(k))} color={SERIES_COLORS.component} highlightUpTo={N} />
      ) : (
        <BarChart title="Amplitude spectrum √(aₙ² + bₙ²)" values={amplitudeSpectrum(fc).slice(0, Math.max(16, N + 1))} labels={amplitudeSpectrum(fc).slice(0, Math.max(16, N + 1)).map((_, i) => String(i))} color={SERIES_COLORS.spectrum} highlightUpTo={N} />
      )}
    </>
  );

  const controls = (
    <>
      <Section title="Series">
        <Segmented value={v.tab} options={[{ value: 'taylor', label: 'Taylor' }, { value: 'fourier', label: 'Fourier' }]} onChange={(tab) => set({ tab })} />
        {isT ? (
          <>
            <Segmented label="Function" value={v.fn} options={(['exp', 'sin', 'cos', 'ln1p', 'geometric'] as const).map((id) => ({ value: id, label: TAYLOR_FUNCTIONS[id].label }))} onChange={(f) => set({ fn: f, center: Math.max(TAYLOR_FUNCTIONS[f].centerRange[0], Math.min(TAYLOR_FUNCTIONS[f].centerRange[1], v.center)) })} />
            <Slider label="Centre a" value={a} min={fn.centerRange[0]} max={fn.centerRange[1]} step={0.05} onChange={(center) => set({ center })} defaultValue={0} tip="Expansion point" />
            <Slider label="Terms n" value={v.n} min={0} max={TAYLOR_MAX} step={1} onChange={(n) => { taylorClock.getState().pause(); taylorClock.getState().setTime(n); set({ n }); }} defaultValue={5} testId="slider-terms" />
          </>
        ) : (
          <>
            <Segmented label="Waveform" value={v.wave} options={(['square', 'sawtooth', 'triangle', 'sine'] as const).map((id) => ({ value: id, label: FOURIER_PRESETS[id].label }))} onChange={(wave) => set({ wave })} />
            <Slider label="Harmonics N" value={v.N} min={0} max={FOURIER_MAX} step={1} onChange={(n) => { fourierClock.getState().pause(); fourierClock.getState().setTime(n); set({ N: n }); }} defaultValue={7} testId="slider-terms" />
            <Segmented label="Coefficients" value={v.coeffs} options={[{ value: 'exact', label: 'Exact' }, { value: 'numeric', label: 'Numerical' }]} onChange={(coeffs) => set({ coeffs })} />
          </>
        )}
        <Slider label="Probe x" value={probe} min={xr[0]} max={xr[1]} step={0.01} onChange={(p) => set({ probe: p })} defaultValue={1} />
      </Section>
      <Section title="3D layout">
        <Segmented value={v.layout} options={[{ value: 'slices', label: 'Slices by term' }, { value: 'flat', label: 'Overlay (2D)' }]} onChange={(layout) => set({ layout })} />
        <Slider label="Slice spacing" value={v.spacing} min={0.2} max={2} step={0.05} onChange={(spacing) => set({ spacing })} defaultValue={0.7} disabled={v.layout === 'flat'} />
      </Section>
      <Section title="Display">
        <Toggle label={<span><i className="swatch" style={{ background: SERIES_COLORS.target }} />Target f(x)</span>} checked={v.target} onChange={(target) => set({ target })} />
        <Toggle label={<span><i className="swatch" style={{ background: SERIES_COLORS.sum }} />Partial sum</span>} checked={v.sum} onChange={(sum) => set({ sum })} />
        <Toggle label={<span><i className="swatch" style={{ background: SERIES_COLORS.component }} />Components</span>} checked={v.components} onChange={(components) => set({ components })} />
        <Toggle label={<span><i className="swatch" style={{ background: SERIES_COLORS.error }} />Error |f − S|</span>} checked={v.error} onChange={(error) => set({ error })} />
        <Toggle label={<span><i className="swatch" style={{ background: SERIES_COLORS.spectrum }} />Spectrum bars</span>} checked={v.spectrum} onChange={(spectrum) => set({ spectrum })} />
      </Section>
    </>
  );

  const stage = (
    <Viewport
      mapping="y-up"
      bounds={bounds}
      presets={SERIES_CAMERA}
      axes={axes}
      ariaLabel={`${isT ? `Taylor polynomial of ${fn.label} with ${N} terms` : `Fourier partial sum of the ${wave.label.toLowerCase()} wave with ${N} harmonics`}, components arranged in depth.`}
      gizmoLabels={{ x: 'x', y: 'y', z: isT ? 'k' : 'n' }}
      overlay={
        <div className="legend">
          <div className="legend__item"><i style={{ background: SERIES_COLORS.target }} />target</div>
          <div className="legend__item"><i style={{ background: SERIES_COLORS.sum }} />{isT ? 'Tₙ' : 'S_N'} {playing ? `(n = ${nLive.toFixed(2)})` : ''}</div>
          <div className="legend__item"><i style={{ background: SERIES_COLORS.component }} />{isT ? 'terms cₖ(x−a)ᵏ' : 'harmonics'}</div>
          {bands.length > 0 && <div className="legend__item"><i style={{ background: SERIES_COLORS.band }} />convergence interval</div>}
        </div>
      }
    >
      <SeriesScene x={xMemo} y={yr} target={target} partial={partial} slices={visibleSlices} clock={clock} spacing={v.spacing} flat={v.layout === 'flat'} jump={isT ? Infinity : 0.9} show={{ components: v.components, sum: v.sum, target: v.target, error: v.error, spectrum: v.spectrum }} bands={bands} probe={probe} indexLabel={isT ? 'k' : 'n'} />
    </Viewport>
  );

  return (
    <ModuleLayout
      id="series"
      title="Series & Fourier"
      subtitle={isT ? 'Taylor polynomials: local derivatives, global approximation — inside the convergence interval.' : 'Fourier synthesis: harmonics stacked along a third axis.'}
      equation={{ tex: equationTex, plain: isT ? `T_${N}(x) = sum_{k=0}^{${N}} f^(k)(${a})/k! (x-${a})^k` : `S_${N}(x) = a0/2 + sum_{n=1}^{${N}} (a_n cos(nx) + b_n sin(nx))` }}
      assumptions={isT ? [`f = ${fn.label}`, `a = ${fmt(a, 2)}`, 'x → right', 'term index → depth'] : [`${wave.label} wave`, 'period 2π', 'harmonic n → depth', v.coeffs]}
      controls={controls}
      stage={stage}
      presets={SERIES_CAMERA}
      playback={{ clock, stepSize: 1, label: isT ? 'n =' : 'N =', format: (t) => t.toFixed(2), speeds: [0.5, 1, 2, 4] }}
      measurements={measurements}
      learn={<LearningPanel content={learn} />}
      onReset={() => {
        seriesParams.reset();
        taylorClock.getState().reset();
        fourierClock.getState().reset();
        useCameraStore.getState().requestReset();
      }}
      exportCsv={() => ({
        filename: isT ? `taylor_${v.fn}_n${N}.csv` : `fourier_${v.wave}_N${N}.csv`,
        header: ['x', 'f', 'partial_sum', 'abs_error'],
        rows: plotSeries.T.map(([x, f], i) => [x, f, plotSeries.S[i][1], plotSeries.E[i][1]]),
        notes: [isT ? `Taylor ${fn.label} about a=${a}, n=${N}` : `Fourier ${wave.label}, N=${N}, coefficients=${v.coeffs}`],
      })}
    />
  );
}
