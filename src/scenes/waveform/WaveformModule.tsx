import { useUiColor } from '../../hooks/useUiColor';
import { useEffect, useMemo, useState } from 'react';
import { useStore } from 'zustand';
import { ModuleLayout } from '../../components/layout/ModuleLayout';
import { Section, Slider, Toggle, ButtonRow } from '../../components/controls/Controls';
import { Readout, Callout } from '../../components/hud/Readout';
import { LearningPanel, type LearningContent } from '../../components/hud/LearningPanel';
import { LinePlot } from '../../components/charts/LinePlot';
import { Tex } from '../../components/equations/Tex';
import { Viewport } from '../shared/Viewport';
import type { AxesConfig } from '../shared/Axes';
import type { CameraPreset } from '../shared/mapping';
import { useClockDriver, useClockValue } from '../../store/clock';
import { useCameraStore } from '../../store/useCameraStore';
import { useReducedMotion } from '../../store/useSettingsStore';
import { applyPreset } from '../../components/hud/CameraToolbar';
import { complexValue, helixArcLength, helixPoint, helixTangent, period, sineComponent, cosineComponent, type WaveParams } from '../../math/waveform';
import { fmt, piLabel, texAngle, texTrim, fmtPlain } from '../../math/format';
import { waveClock, waveParams } from './params';
import { WaveformScene, WAVE_COLORS, circleX, wallOffset } from './WaveformScene';
import { toast } from '../../store/useRuntimeStore';

const PI = Math.PI;

export const WAVE_PRESETS: CameraPreset[] = [
  { id: 'iso', label: '3D Isometric', short: 'Iso', dir: [1, 1, 1], up: [0, 1, 0], projection: 'perspective', description: 'Reveals the full helix', key: '1' },
  { id: 'xy', label: 'XY · Sine', short: 'Sine', dir: [0, 0, 1], up: [0, 1, 0], projection: 'orthographic', description: 'Looking along −Z: t → right, Y = A·sin → up', key: '2' },
  { id: 'xz', label: 'XZ · Cosine', short: 'Cos', dir: [0, -1, 0], up: [0, 0, 1], projection: 'orthographic', description: 'Looking along +Y (from below): t → right, Z = A·cos → up', key: '3' },
  { id: 'yz', label: 'YZ · Complex plane', short: 'ℂ', dir: [-1, 0, 0], up: [0, 1, 0], projection: 'orthographic', description: 'Looking along +X: Re = Z → right, Im = Y → up', key: '4' },
];

function equationTex(p: WaveParams) {
  const A = Math.abs(p.A - 1) < 1e-9 ? '' : texTrim(p.A, 2);
  const w = Math.abs(p.omega - 1) < 1e-9 ? '' : texTrim(p.omega, 2);
  const phiAbs = Math.abs(p.phi);
  const ph = phiAbs < 1e-9 ? '' : ` ${p.phi < 0 ? '-' : '+'} ${texAngle(phiAbs, 2)}`;
  const arg = `${w}t${ph}`;
  return `\\mathbf r(t) = \\big(\\,t,\\ ${A}\\sin(${arg}),\\ ${A}\\cos(${arg})\\,\\big)`;
}

function equationPlain(p: WaveParams) {
  return `r(t) = ( t, ${fmtPlain(p.A, 3)}*sin(${fmtPlain(p.omega, 3)}*t + ${fmtPlain(p.phi, 4)}), ${fmtPlain(p.A, 3)}*cos(${fmtPlain(p.omega, 3)}*t + ${fmtPlain(p.phi, 4)}) )`;
}

export default function WaveformModule() {
  const uiColor = useUiColor();
  const v = waveParams.use((s) => s);
  const p = useMemo<WaveParams>(() => ({ A: v.A, omega: v.omega, phi: v.phi }), [v.A, v.omega, v.phi]);
  const tMin = v.tMin;
  const tMax = Math.max(v.tMax, v.tMin + 0.5);
  const reduced = useReducedMotion();
  const [hover, setHover] = useState<{ t: number; x: number; y: number } | null>(null);

  useClockDriver(waveClock);
  useEffect(() => {
    waveClock.getState().setRange(tMin, tMax);
  }, [tMin, tMax]);
  useEffect(() => {
    // gentle autoplay unless the user prefers reduced motion
    if (!reduced) waveClock.getState().play();
    return () => waveClock.getState().pause();
  }, [reduced]);

  const W = wallOffset(p.A);
  const XC = circleX(tMin);
  const bounds = useMemo(() => ({ min: [XC - 0.2, -W - 0.2, -W - 0.2] as [number, number, number], max: [tMax + 0.3, p.A + 0.4, p.A + 0.4] as [number, number, number] }), [XC, W, tMax, p.A]);
  const axes = useMemo<AxesConfig>(
    () => ({
      x: [XC - 0.6, tMax + 1],
      y: [-W, p.A + 1],
      z: [-W, p.A + 1],
      labels: { x: 't', y: 'Y = A·sin', z: 'Z = A·cos' },
      step: { x: tMax - tMin > 4.5 * PI ? PI : PI / 2, y: p.A > 1.6 ? 1 : 0.5, z: p.A > 1.6 ? 1 : 0.5 },
      format: { x: piLabel },
      grid: 'none',
      labelSize: 0.26,
    }),
    [XC, tMax, tMin, W, p.A],
  );

  const time = useClockValue(waveClock, (s) => s.time, 80);
  const P = helixPoint(time, p);
  const z = complexValue(time, p);
  const T = helixTangent(time, p);
  const theta = p.omega * time + p.phi;
  const thetaWrapped = ((theta % (2 * PI)) + 2 * PI) % (2 * PI);
  const per = period(p);

  const plot = useMemo(() => {
    const m = 240;
    const s: Array<[number, number]> = [];
    const c: Array<[number, number]> = [];
    for (let i = 0; i < m; i++) {
      const t = tMin + ((tMax - tMin) * i) / (m - 1);
      s.push([t, sineComponent(t, p)]);
      c.push([t, cosineComponent(t, p)]);
    }
    return { s, c };
  }, [p, tMin, tMax]);

  const validation = [0, PI / 2, PI, 2 * PI].map((t) => {
    const q = { A: 1, omega: 1, phi: 0 };
    const s = sineComponent(t, q);
    const c = cosineComponent(t, q);
    const exp = t === 0 ? [0, 1] : t === PI / 2 ? [1, 0] : t === PI ? [0, -1] : [0, 1];
    const ok = Math.abs(s - exp[0]) < 1e-12 && Math.abs(c - exp[1]) < 1e-12;
    return { label: piLabel(t), s, c, ok };
  });

  const set = waveParams.set;
  const show = { sine: v.sine, cosine: v.cosine, circle: v.circle, radius: v.radius, tangent: v.tangent, lines: v.lines, planes: v.planes };

  const learn: LearningContent = {
    concept: <p>Circular motion, complex exponentials, sine/cosine waves and helices are four views of one object. Here the parameter t is turned into a spatial axis so the circle is “unrolled” into a helix.</p>,
    definition: (
      <>
        <Tex tex="e^{i\theta} = \cos\theta + i\sin\theta" block />
        <Tex tex="\mathbf r(t) = \big(t,\ A\sin(\omega t+\phi),\ A\cos(\omega t+\phi)\big)" block />
        <p>
          X is the parameter <em>t</em>; Y carries the imaginary part <Tex tex="A\sin(\omega t+\phi)" />; Z carries the real part <Tex tex="A\cos(\omega t+\phi)" />. The point <Tex tex="(\mathrm{Re}, \mathrm{Im}) = (Z, Y)" /> is the complex number <Tex tex="Ae^{i(\omega t+\phi)}" />.
        </p>
      </>
    ),
    geometry: (
      <p>
        Looking along X collapses t, leaving the circle of radius A in the complex plane (YZ). Looking along Z discards the real part and leaves the sine graph; looking along Y discards the imaginary part and leaves the cosine graph. The helix itself is a <em>lifted</em> picture — the extra axis is the parameter, not a hidden dimension of sine.
      </p>
    ),
    controls: (
      <ul>
        <li><strong>A</strong> scales the radius of the circle and both wave amplitudes.</li>
        <li><strong>ω</strong> sets how fast the angle turns: the period is 2π/ω, so the helix pitch shrinks as ω grows.</li>
        <li><strong>φ</strong> rotates the whole helix about the X axis (a time shift of −φ/ω).</li>
        <li>The scrubber moves the point; clicking the helix jumps to that t.</li>
      </ul>
    ),
    observe: (
      <ul>
        <li>The sine and cosine projections are the same curve shifted by a quarter period.</li>
        <li>In the complex-plane view the point never leaves the circle: <Tex tex="\cos^2+\sin^2 = 1" /> (times A²).</li>
        <li>The tangent always has X-component 1: the helix advances uniformly in t.</li>
      </ul>
    ),
    experiments: [
      {
        id: 'wave-phase',
        title: 'Shift the phase by π/2',
        steps: ['Set up the scene (φ = 0, Sine view).', 'Note where the magenta sine curve starts at t = 0.', 'Press “Apply φ = π/2” in the Parameters panel.'],
        setup: () => {
          set({ A: 1, omega: 1, phi: 0 });
          waveClock.getState().setTime(0);
          applyPreset(WAVE_PRESETS[1]);
        },
        observe: 'After the shift, the curve in the sine view starts at its maximum 1 — it is exactly the cosine curve.',
        explain: (
          <>
            <Tex tex="\sin(t + \tfrac{\pi}{2}) = \cos t" />. Adding φ rotates every point of the helix by φ about the X axis; a quarter turn moves the imaginary part into the place of the real part.
          </>
        ),
      },
      {
        id: 'wave-circle',
        title: 'The unit circle in the complex plane',
        steps: ['Set A = 1 and open the YZ · Complex plane view.', 'Play the animation.', 'Watch |z| in the Measurements tab.'],
        setup: () => {
          set({ A: 1, omega: 1, phi: 0 });
          applyPreset(WAVE_PRESETS[3]);
          waveClock.getState().play();
        },
        observe: 'The point traces the unit circle counter-clockwise (Re to the right, Im up) and |z| stays exactly 1.',
        explain: 'The helix projects onto the circle because the X coordinate (t) is discarded. |e^{iθ}| = 1 for every real θ.',
      },
      {
        id: 'wave-frequency',
        title: 'Double the frequency',
        steps: ['Set ω = 2.', 'Compare the helix pitch and the period readout.'],
        setup: () => set({ omega: 2 }),
        observe: 'The helix winds twice as tightly; the period halves from 2π to π.',
        explain: 'The angle ωt + φ turns twice as fast per unit t, so one full turn needs only half the parameter length.',
      },
    ],
    explanation: <p>Sine and cosine are the Y and Z shadows of uniform circular motion. Because the motion is circular, the two shadows are identical up to a quarter-turn — that is the phase difference of π/2.</p>,
    limitations: (
      <ul>
        <li>Axes use equal scales in all directions (no distortion).</li>
        <li>Projections are drawn on offset walls parallel to the coordinate planes (z = −{fmt(W, 2)}, y = −{fmt(W, 2)}, x = {fmt(XC, 2)}) so they do not overlap the helix; they are orthogonal projections translated along the viewing axis.</li>
        <li>The helix is a parametric visualisation; sine itself is a 1D real function.</li>
      </ul>
    ),
  };

  const measurements = (
    <>
      <Readout
        title="Current point"
        copyAll={`t=${fmtPlain(time)}, x=${fmtPlain(P.x)}, y=${fmtPlain(P.y)}, z=${fmtPlain(P.z)}`}
        rows={[
          { label: 't', value: fmt(time, 3), copy: fmtPlain(time) },
          { label: 'θ = ωt + φ (mod 2π)', value: `${fmt(thetaWrapped, 3)} rad` },
          { label: <span style={{ color: uiColor(WAVE_COLORS.sine) }}>Y = A·sin θ</span>, value: fmt(P.y, 4), copy: fmtPlain(P.y) },
          { label: <span style={{ color: uiColor(WAVE_COLORS.cosine) }}>Z = A·cos θ</span>, value: fmt(P.z, 4), copy: fmtPlain(P.z) },
          { label: 'z = A·e^{iθ}', value: `${fmt(z.re, 3)} ${z.im < 0 ? '−' : '+'} ${fmt(Math.abs(z.im), 3)}i` },
          { label: '|z|', value: fmt(Math.hypot(z.re, z.im), 4), hint: 'Always equal to A' },
          { label: "r'(t)", value: `(${fmt(T.x, 2)}, ${fmt(T.y, 2)}, ${fmt(T.z, 2)})` },
          { label: 'Arc length from t₀', value: fmt(helixArcLength(tMin, time, p), 3) },
          { label: 'Period 2π/ω', value: Number.isFinite(per) ? `${fmt(per, 4)}` : '∞' },
        ]}
      />
      <LinePlot
        title="Sine and cosine components versus t"
        series={[
          { points: plot.s, color: WAVE_COLORS.sine, label: 'A·sin(ωt+φ)' },
          { points: plot.c, color: WAVE_COLORS.cosine, label: 'A·cos(ωt+φ)' },
        ]}
        xRange={[tMin, tMax]}
        vlines={[{ x: time, color: '#F3F6FA' }]}
        xLabel="t"
      />
      <div className="readout">
        <div className="readout__head">
          <h4>Verification · A = 1, ω = 1, φ = 0</h4>
        </div>
        <table className="table">
          <thead>
            <tr>
              <th>t</th>
              <th>sin t</th>
              <th>cos t</th>
              <th>check</th>
            </tr>
          </thead>
          <tbody>
            {validation.map((r) => (
              <tr key={r.label}>
                <td>{r.label}</td>
                <td className="mono">{fmt(r.s, 6)}</td>
                <td className="mono">{fmt(r.c, 6)}</td>
                <td className={r.ok ? 'ok' : 'bad'}>{r.ok ? '✓ exact (≤1e−12)' : '✗'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );

  const controls = (
    <>
      <Section title="Parameters">
        <Slider label={<Tex tex="A" />} value={v.A} min={0.1} max={3} step={0.05} onChange={(A) => set({ A })} tip="Amplitude: radius of the circle and height of both waves" defaultValue={1} testId="slider-A" />
        <Slider label={<Tex tex="\omega" />} value={v.omega} min={0.1} max={4} step={0.05} onChange={(omega) => set({ omega })} unit="rad/unit t" tip="Angular frequency: radians turned per unit of t" defaultValue={1} testId="slider-omega" />
        <Slider label={<Tex tex="\phi" />} value={v.phi} min={-2 * PI} max={2 * PI} step={PI / 48} onChange={(phi) => set({ phi })} unit="rad" tip="Phase: rotates the helix about the X axis" format={(x) => x.toFixed(3)} defaultValue={0} testId="slider-phi" />
        <ButtonRow>
          <button className="btn btn--small" onClick={() => set({ phi: v.phi + PI / 2 })}>Apply φ + π/2</button>
          <button className="btn btn--small btn--ghost" onClick={() => set({ phi: PI / 2 })}>Apply φ = π/2</button>
          <button className="btn btn--small btn--ghost" onClick={() => set({ phi: 0 })}>φ = 0</button>
        </ButtonRow>
      </Section>
      <Section title="Parameter range">
        <Slider label="t start" value={v.tMin} min={-4 * PI} max={0} step={PI / 8} onChange={(tMin) => set({ tMin })} format={(x) => piLabel(x)} defaultValue={0} />
        <Slider
          label="t end"
          value={v.tMax}
          min={PI / 2}
          max={8 * PI}
          step={PI / 8}
          onChange={(t) => {
            set({ tMax: t });
            if (t <= v.tMin + 0.5) toast('t end must exceed t start; the range was adjusted.', 'error');
          }}
          format={(x) => piLabel(x)}
          defaultValue={4 * PI}
        />
      </Section>
      <Section title="Display">
        <Toggle label={<span><i className="swatch" style={{ background: WAVE_COLORS.sine }} />Sine projection (XY)</span>} checked={v.sine} onChange={(sine) => set({ sine })} />
        <Toggle label={<span><i className="swatch" style={{ background: WAVE_COLORS.cosine }} />Cosine projection (XZ)</span>} checked={v.cosine} onChange={(cosine) => set({ cosine })} />
        <Toggle label={<span><i className="swatch" style={{ background: WAVE_COLORS.circle }} />Complex-plane circle (YZ)</span>} checked={v.circle} onChange={(circle) => set({ circle })} />
        <Toggle label="Radius vectors" checked={v.radius} onChange={(radius) => set({ radius })} />
        <Toggle label={<span><i className="swatch" style={{ background: WAVE_COLORS.tangent }} />Tangent vector</span>} checked={v.tangent} onChange={(tangent) => set({ tangent })} />
        <Toggle label="Projection lines" checked={v.lines} onChange={(lines) => set({ lines })} />
        <Toggle label="Projection planes" checked={v.planes} onChange={(planes) => set({ planes })} />
      </Section>
    </>
  );

  const stage = (
    <Viewport
      mapping="y-up"
      bounds={bounds}
      presets={WAVE_PRESETS}
      axes={axes}
      ariaLabel={`3D helix r(t) = (t, ${fmt(p.A, 2)} sin(${fmt(p.omega, 2)} t + ${fmt(p.phi, 2)}), ${fmt(p.A, 2)} cos(…)), current t = ${fmt(time, 2)}`}
      overlay={
        hover && (
          <div className="hover-tip" style={{ left: hover.x + 14, top: hover.y + 14 }} role="status">
            <div>t = {fmt(hover.t, 3)}</div>
            <div style={{ color: uiColor(WAVE_COLORS.sine) }}>A·sin = {fmt(sineComponent(hover.t, p), 3)}</div>
            <div style={{ color: uiColor(WAVE_COLORS.cosine) }}>A·cos = {fmt(cosineComponent(hover.t, p), 3)}</div>
            <div className="dim">click to move the point here</div>
          </div>
        )
      }
    >
      <WaveformScene p={p} tMin={tMin} tMax={tMax} show={show} clock={waveClock} onHover={setHover} onPick={(t) => waveClock.getState().setTime(t)} />
    </Viewport>
  );

  const playing = useStore(waveClock, (s) => s.playing);

  return (
    <ModuleLayout
      id="waveform"
      title="Waveforms & Complex Numbers"
      subtitle="Euler's formula as a helix: one circular motion, three projections."
      equation={{ tex: equationTex(p), plain: equationPlain(p) }}
      assumptions={['X = t (parameter)', 'Y = Im = A·sin', 'Z = Re = A·cos', 'Equal axis scales', playing ? 'Animating' : 'Paused']}
      controls={controls}
      stage={stage}
      presets={WAVE_PRESETS}
      playback={{ clock: waveClock, stepSize: PI / 24, label: 't =', format: (t) => t.toFixed(3) }}
      measurements={
        <>
          {p.A !== 1 && <Callout tone="info">With A = {fmt(p.A, 2)} the complex-plane curve is a circle of radius {fmt(p.A, 2)}, not the unit circle.</Callout>}
          {measurements}
        </>
      }
      learn={<LearningPanel content={learn} />}
      onReset={() => {
        waveParams.reset();
        waveClock.getState().reset();
        useCameraStore.getState().requestReset();
      }}
      exportCsv={() => {
        const rows: number[][] = [];
        const m = 361;
        for (let i = 0; i < m; i++) {
          const t = tMin + ((tMax - tMin) * i) / (m - 1);
          const q = helixPoint(t, p);
          rows.push([t, q.x, q.y, q.z, q.z, q.y]);
        }
        return {
          filename: 'helix_samples.csv',
          header: ['t', 'x', 'y_A_sin', 'z_A_cos', 'Re', 'Im'],
          rows,
          notes: [`r(t) = (t, A sin(wt+phi), A cos(wt+phi)) with A=${p.A}, w=${p.omega}, phi=${p.phi}`],
        };
      }}
    />
  );
}
