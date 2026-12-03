import { useUiColor } from '../../hooks/useUiColor';
import { useEffect, useMemo, useRef } from 'react';
import { ModuleLayout } from '../../components/layout/ModuleLayout';
import { ExpressionInput, Section, Segmented, Slider, Toggle } from '../../components/controls/Controls';
import { Callout, Readout } from '../../components/hud/Readout';
import { LearningPanel, type LearningContent } from '../../components/hud/LearningPanel';
import { Tex } from '../../components/equations/Tex';
import { applyPreset } from '../../components/hud/CameraToolbar';
import { Viewport } from '../shared/Viewport';
import type { AxesConfig } from '../shared/Axes';
import { defaultPresets } from '../shared/mapping';
import { useClockDriver, useClockValue } from '../../store/clock';
import { useCameraStore } from '../../store/useCameraStore';
import { useReducedMotion } from '../../store/useSettingsStore';
import { CURVE_PRESETS, SURFACE_PRESETS, curveLength, curveTangent, surfacePartials } from '../../math/parametric';
import { type V3, vdot, vlen } from '../../math/vectors';
import { compileExpression } from '../../math/parser';
import { fmt, fmtPlain, piLabel } from '../../math/format';
import { paraClock, paraParams } from './params';
import { CurveScene, PARA_COLORS, SurfaceParamScene } from './ParametricScene';

const PRESETS = defaultPresets('z-up');
const fv = (p: V3, d = 3) => `(${fmt(p[0], d)}, ${fmt(p[1], d)}, ${fmt(p[2], d)})`;
const piFmt = (x: number) => {
  const l = piLabel(x);
  return /π/.test(l) || l === '0' ? l : x.toFixed(2);
};

export default function ParametricModule() {
  const uiColor = useUiColor();
  const v = paraParams.use((s) => s);
  const set = paraParams.set;
  const reduced = useReducedMotion();
  useClockDriver(paraClock);
  useEffect(() => {
    if (!reduced) paraClock.getState().play();
    return () => paraClock.getState().pause();
  }, [reduced]);

  const isCurve = v.kind === 'curve';
  const cPreset = v.curve === 'custom' ? null : CURVE_PRESETS.find((p) => p.id === v.curve)!;
  const sPreset = SURFACE_PRESETS.find((p) => p.id === v.surface)!;
  const params = isCurve ? (cPreset?.params ?? { a: [0, 6, 1, 'a'] as [number, number, number, string], b: [0, 6, 1, 'b'] as [number, number, number, string] }) : sPreset.params;
  const a = Math.max(params.a[0], Math.min(params.a[1], v.a));
  const b = Math.max(params.b[0], Math.min(params.b[1], v.b));

  // custom curve
  const ce = useMemo(() => [v.cx, v.cy, v.cz].map((s) => compileExpression(s, ['t', 'a', 'b'])), [v.cx, v.cy, v.cz]);
  const customOk = ce.every((c) => c.ok);
  const lastCustom = useRef<((t: number) => V3) | null>(null);
  const rCurve = useMemo<(t: number) => V3>(() => {
    if (cPreset) return (t: number) => cPreset.r(t, a, b);
    if (customOk) {
      const scope = { t: 0, a, b };
      const f = (t: number): V3 => {
        scope.t = t;
        return ce.map((c) => (c.ok ? c.evaluate(scope) : NaN)) as V3;
      };
      lastCustom.current = f;
      return f;
    }
    return lastCustom.current ?? ((t: number) => [Math.cos(t), Math.sin(t), 0] as V3);
  }, [cPreset, a, b, customOk, ce]);
  const vRange: [number, number] = sPreset.id === 'mobius' ? [-b, b] : sPreset.vRange;
  const rSurf = useMemo(() => (u: number, vv: number) => sPreset.r(u, vv, a, b), [sPreset, a, b]);

  const t0 = isCurve ? (cPreset && v.curve !== 'helix' ? cPreset.range[0] : Math.min(v.tMin, v.tMax - 0.1)) : sPreset.uRange[0];
  const t1 = isCurve ? (cPreset && v.curve !== 'helix' ? cPreset.range[1] : Math.max(v.tMax, v.tMin + 0.1)) : sPreset.uRange[1];
  useEffect(() => {
    paraClock.getState().setRange(t0, t1);
  }, [t0, t1]);
  const t = useClockValue(paraClock, (s) => s.time, 80);
  const vProbe = Math.max(vRange[0], Math.min(vRange[1], v.v0));

  // bounding box from samples
  const bbox = useMemo(() => {
    const lo: V3 = [Infinity, Infinity, Infinity], hi: V3 = [-Infinity, -Infinity, -Infinity];
    const add = (p: V3) => p.forEach((x, i) => { if (Number.isFinite(x)) { lo[i] = Math.min(lo[i], x); hi[i] = Math.max(hi[i], x); } });
    if (isCurve) for (let i = 0; i <= 400; i++) add(rCurve(t0 + ((t1 - t0) * i) / 400));
    else for (let j = 0; j <= 30; j++) for (let i = 0; i <= 30; i++) add(rSurf(t0 + ((t1 - t0) * i) / 30, vRange[0] + ((vRange[1] - vRange[0]) * j) / 30));
    for (let i = 0; i < 3; i++) if (!Number.isFinite(lo[i])) { lo[i] = -1; hi[i] = 1; }
    return { min: lo, max: hi };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCurve, rCurve, rSurf, t0, t1, vRange[0], vRange[1]]);
  const scale = Math.max(1, ...bbox.max.map((x, i) => x - bbox.min[i]));
  const axes = useMemo<AxesConfig>(() => {
    const m = Math.max(...bbox.max.map(Math.abs), ...bbox.min.map(Math.abs)) * 1.15 + 0.3;
    const step = m > 8 ? 2 : m > 3 ? 1 : 0.5;
    return { x: [-m, m], y: [-m, m], z: [Math.min(-0.5, bbox.min[2] - 0.3), Math.max(0.5, bbox.max[2] + 0.3)], labels: { x: 'x', y: 'y', z: 'z' }, step: { x: step, y: step, z: step }, grid: 'xy', labelSize: scale * 0.03 };
  }, [bbox, scale]);

  // readouts
  const p = isCurve ? rCurve(t) : rSurf(t, vProbe);
  const d1 = isCurve ? curveTangent(rCurve, t, 1e-5) : null;
  const part = !isCurve ? surfacePartials(rSurf, t, vProbe, 1e-5) : null;
  const arc = useMemo(() => (isCurve ? curveLength(rCurve, t0, t, 1500) : 0), [isCurve, rCurve, t0, t]);
  const total = useMemo(() => (isCurve ? curveLength(rCurve, t0, t1, 3000) : 0), [isCurve, rCurve, t0, t1]);
  const seam = useMemo(() => {
    if (isCurve || sPreset.id !== 'mobius') return null;
    const n0 = surfacePartials(rSurf, 0, vProbe).normal;
    const n1 = surfacePartials(rSurf, 2 * Math.PI, -vProbe).normal;
    const p0 = rSurf(0, vProbe), p1 = rSurf(2 * Math.PI, -vProbe);
    return { gap: Math.hypot(p0[0] - p1[0], p0[1] - p1[1], p0[2] - p1[2]), dot: vdot(n0, n1) };
  }, [isCurve, sPreset, rSurf, vProbe]);
  const poleWarn = !isCurve && sPreset.id === 'sphere' && part && vlen(part.ru) < 1e-3;

  const presetTex = isCurve ? (cPreset ? cPreset.tex : `\\mathbf r(t) = \\big(${ce.map((c) => (c.ok ? c.tex : '?')).join(',\\ ')}\\big)`) : sPreset.tex;

  const learn: LearningContent = {
    concept: <p>A parametric curve is a moving point r(t); a parametric surface is a sheet r(u, v) swept out by two parameters. The same shape can have many parameterisations — the parameter is a coordinate we choose, not part of the geometry.</p>,
    definition: isCurve ? (
      <>
        <Tex block tex="\mathbf r(t) = (x(t), y(t), z(t)),\quad \mathbf T = \frac{\mathbf r'(t)}{|\mathbf r'(t)|},\quad s(t) = \int_{t_0}^{t} |\mathbf r'(\tau)|\,d\tau" />
        <p>The principal normal N points toward the centre of curvature and B = T × N completes the Frenet frame.</p>
      </>
    ) : (
      <>
        <Tex block tex="\mathbf r(u, v),\qquad \mathbf n = \frac{\mathbf r_u \times \mathbf r_v}{|\mathbf r_u \times \mathbf r_v|}" />
        <p>r_u and r_v span the tangent plane; their cross product gives the normal. Where r_u × r_v = 0 the parameterisation is singular (e.g. the poles of the sphere).</p>
      </>
    ),
    geometry: isCurve ? <p>The gold point moves with t; the orange arrow is the unit tangent T, magenta the principal normal N and green the binormal B. The gold trace shows the part of the curve already swept.</p> : <p>The gold point moves along u at fixed v = v₀ (gold trace). Red and green arrows are the directions of r_u and r_v; magenta is the unit normal. Colour varies with v so you can see how the parameter lines wrap.</p>,
    controls: <ul><li>Pick a preset; a and b change its shape (labels describe each).</li><li>Play moves the point along t (or u); the scrubber sets it exactly.</li>{isCurve && <li>The custom curve accepts expressions in t, a, b (mathjs, no eval).</li>}</ul>,
    observe: <ul><li>For the helix, |r'(t)| is constant: the parameter is proportional to arc length.</li><li>For Lissajous curves |r'| varies, so the point speeds up and slows down although t advances uniformly.</li><li>On the Möbius strip the normal comes back reversed after one trip around.</li></ul>,
    experiments: [
      {
        id: 'para-mobius',
        title: 'One side only',
        steps: ['Load the Möbius strip.', 'Play: the point travels once around at v = 0.3.', 'Watch the magenta normal when u returns to 2π.'],
        setup: () => { set({ kind: 'surface', surface: 'mobius', a: 2, b: 1, v0: 0.3 }); paraClock.getState().setTime(0); paraClock.getState().play(); applyPreset(PRESETS[0]); },
        observe: 'After a full turn the point arrives on the opposite edge position (v → −v) and the normal points the other way — the seam check reports n(0,v)·n(2π,−v) = −1.',
        explain: 'r(2π, v) = r(0, −v): the strip is glued with a half twist, so there is no consistent choice of normal — the surface is non-orientable.',
      },
      {
        id: 'para-speed',
        title: 'Same curve, different speed',
        steps: ['Load the Lissajous curve.', 'Watch |r′(t)| in the readouts while playing.'],
        setup: () => { set({ kind: 'curve', curve: 'lissajous', a: 3, b: 2 }); paraClock.getState().play(); applyPreset(PRESETS[1]); },
        observe: '|r′(t)| changes along the curve: the point moves fastest through the centre and slows near the edges.',
        explain: 'Uniform steps in t are not uniform steps in arc length unless |r′(t)| is constant.',
      },
    ],
    explanation: <p>Tangent vectors come from differentiating the parameterisation, so they depend on how fast you traverse the shape; the unit tangent and the normal do not. That is why geometric quantities (curvature, normals, area) are always built from normalised or cross-product combinations.</p>,
    limitations: <ul><li>Derivatives use central finite differences (h = 1e−5); the Frenet normal is undefined where the curvature vanishes (shown as no arrow).</li><li>Surfaces are sampled on a {v.res}-column grid; very thin features may need a higher resolution.</li></ul>,
  };

  const measurements = (
    <>
      {isCurve && v.curve === 'custom' && !customOk && <Callout tone="error" title="Expression error">{ce.map((c, i) => (!c.ok ? `${'xyz'[i]}(t): ${c.error}` : null)).filter(Boolean).join(' · ')}</Callout>}
      <Callout>{isCurve ? (cPreset ? cPreset.note : 'Custom curve with parameters a, b.') : sPreset.note}</Callout>
      {poleWarn && <Callout tone="warn">At the pole r_u = 0: the normal from r_u × r_v is undefined here.</Callout>}
      {isCurve && d1 ? (
        <Readout
          title={`At t = ${fmt(t, 3)}`}
          copyAll={`t=${fmtPlain(t)} r=(${p.map((x) => fmtPlain(x)).join(', ')})`}
          rows={[
            { label: 'r(t)', value: fv(p) },
            { label: "r'(t)", value: fv(d1) },
            { label: "|r'(t)| (speed)", value: fmt(vlen(d1), 4) },
            { label: 'arc length from t₀', value: fmt(arc, 4) },
            { label: 'total length', value: fmt(total, 4) },
          ]}
        />
      ) : part ? (
        <Readout
          title={`At (u, v) = (${fmt(t, 3)}, ${fmt(vProbe, 3)})`}
          rows={[
            { label: 'r(u, v)', value: fv(p) },
            { label: <span style={{ color: uiColor(PARA_COLORS.ru) }}>r_u</span>, value: fv(part.ru) },
            { label: <span style={{ color: uiColor(PARA_COLORS.rv) }}>r_v</span>, value: fv(part.rv) },
            { label: <span style={{ color: uiColor(PARA_COLORS.normal) }}>n</span>, value: fv(part.normal) },
            { label: '|r_u × r_v| (area factor)', value: fmt(vlen([part.ru[1] * part.rv[2] - part.ru[2] * part.rv[1], part.ru[2] * part.rv[0] - part.ru[0] * part.rv[2], part.ru[0] * part.rv[1] - part.ru[1] * part.rv[0]]), 4) },
          ]}
        />
      ) : null}
      {seam && (
        <Readout
          title="Möbius seam check"
          rows={[
            { label: '|r(0, v) − r(2π, −v)|', value: seam.gap.toExponential(1), tone: seam.gap < 1e-9 ? 'ok' : 'error' },
            { label: 'n(0, v) · n(2π, −v)', value: fmt(seam.dot, 6), tone: seam.dot < -0.999 ? 'accent' : 'default', hint: '−1 ⇒ normal reversed (non-orientable)' },
          ]}
        />
      )}
    </>
  );

  const controls = (
    <>
      <Section title="Object">
        <Segmented value={v.kind} options={[{ value: 'curve', label: 'Curve r(t)' }, { value: 'surface', label: 'Surface r(u, v)' }]} onChange={(kind) => {
          const pr = kind === 'curve' ? (CURVE_PRESETS.find((c) => c.id === v.curve)?.params ?? params) : sPreset.params;
          set({ kind, a: pr.a[2], b: pr.b[2] });
        }} />
        {isCurve ? (
          <Segmented label="Curve" value={v.curve} options={[...CURVE_PRESETS.map((c) => ({ value: c.id as 'circle', label: c.label })), { value: 'custom' as const, label: 'Custom' }]} onChange={(curve) => {
            const pr = CURVE_PRESETS.find((c) => c.id === curve);
            set({ curve, ...(pr ? { a: pr.params.a[2], b: pr.params.b[2] } : { a: 1, b: 1, tMin: 0, tMax: 4 * Math.PI }) });
          }} />
        ) : (
          <Segmented label="Surface" value={v.surface} options={SURFACE_PRESETS.map((s) => ({ value: s.id as 'sphere', label: s.label }))} onChange={(surface) => {
            const pr = SURFACE_PRESETS.find((s) => s.id === surface)!;
            set({ surface, a: pr.params.a[2], b: pr.params.b[2], v0: surface === 'mobius' ? 0.3 : surface === 'sphere' ? 1.2 : 0.6 });
          }} />
        )}
        {isCurve && v.curve === 'custom' && (
          <>
            <ExpressionInput label={<Tex tex="x(t) =" />} value={v.cx} onCommit={(cx) => set({ cx })} error={ce[0].ok ? null : ce[0].error} variables={['t', 'a', 'b']} examples={['cos(t)', 'a*cos(3*t)']} testId="expr-cx" />
            <ExpressionInput label={<Tex tex="y(t) =" />} value={v.cy} onCommit={(cy) => set({ cy })} error={ce[1].ok ? null : ce[1].error} variables={['t', 'a', 'b']} examples={['sin(t)', 'b*sin(2*t)']} />
            <ExpressionInput label={<Tex tex="z(t) =" />} value={v.cz} onCommit={(cz) => set({ cz })} error={ce[2].ok ? null : ce[2].error} variables={['t', 'a', 'b']} examples={['0', 't/(2*pi)', 'sin(5*t)/3']} />
          </>
        )}
        {(params.a[3] ?? '').indexOf('unused') < 0 && <Slider label={params.a[3]} value={a} min={params.a[0]} max={params.a[1]} step={0.05} onChange={(x) => set({ a: x })} defaultValue={params.a[2]} />}
        {(params.b[3] ?? '').indexOf('unused') < 0 && <Slider label={params.b[3]} value={b} min={params.b[0]} max={params.b[1]} step={0.01} onChange={(x) => set({ b: x })} defaultValue={params.b[2]} />}
      </Section>
      <Section title={isCurve ? 'Parameter range' : 'Probe & sampling'}>
        {isCurve && (v.curve === 'helix' || v.curve === 'custom') ? (
          <>
            <Slider label="t start" value={v.tMin} min={-40} max={40} step={Math.PI / 8} onChange={(tMin) => set({ tMin })} format={piFmt} defaultValue={-4 * Math.PI} />
            <Slider label="t end" value={v.tMax} min={-40} max={40} step={Math.PI / 8} onChange={(tMax) => set({ tMax })} format={piFmt} defaultValue={4 * Math.PI} />
            {v.tMin >= v.tMax && <Callout tone="warn">t start must be below t end — the range was adjusted.</Callout>}
          </>
        ) : isCurve ? (
          <p className="dim" style={{ fontSize: 12.5 }}>Range <Tex tex={cPreset!.rangeTex} /> (one full period).</p>
        ) : (
          <>
            <p className="dim" style={{ fontSize: 12.5, margin: 0 }}><Tex tex={sPreset.id === 'mobius' ? `u \\in [0, 2\\pi],\\ v \\in [-${fmt(b, 2)}, ${fmt(b, 2)}]` : sPreset.rangeTex} /></p>
            <Slider label="v₀ (probe)" value={vProbe} min={vRange[0]} max={vRange[1]} step={0.01} onChange={(v0) => set({ v0 })} defaultValue={0} />
            <Slider label="Resolution" value={v.res} min={12} max={160} step={4} onChange={(r) => set({ res: r })} defaultValue={72} />
            <Toggle label="Parameter grid lines" checked={v.wire} onChange={(wire) => set({ wire })} />
          </>
        )}
      </Section>
      <Section title="Vectors">
        <Toggle label={<span><i className="swatch" style={{ background: PARA_COLORS.tangent }} />{isCurve ? 'Unit tangent T' : 'Tangents r_u, r_v'}</span>} checked={v.tangent} onChange={(tangent) => set({ tangent })} />
        <Toggle label={<span><i className="swatch" style={{ background: PARA_COLORS.normal }} />{isCurve ? 'Normal N & binormal B' : 'Unit normal n'}</span>} checked={v.normal} onChange={(normal) => set({ normal })} />
        <Toggle label="Trace swept part" checked={v.trace} onChange={(trace) => set({ trace })} />
      </Section>
    </>
  );

  const stage = (
    <Viewport mapping="z-up" bounds={bbox} presets={PRESETS} axes={axes} ariaLabel={`Parametric ${isCurve ? 'curve' : 'surface'}: ${isCurve ? (cPreset?.label ?? 'custom') : sPreset.label}`}>
      {isCurve ? <CurveScene r={rCurve} t0={t0} t1={t1} clock={paraClock} show={{ tangent: v.tangent, normal: v.normal, trace: v.trace }} scale={scale} /> : <SurfaceParamScene r={rSurf} u={[t0, t1]} v={vRange} res={v.res} clock={paraClock} vProbe={vProbe} show={{ tangent: v.tangent, normal: v.normal, wire: v.wire, trace: v.trace }} scale={scale} />}
    </Viewport>
  );

  return (
    <ModuleLayout
      id="parametric"
      title="Parametric Geometry"
      subtitle="Curves r(t) and surfaces r(u, v) with their tangent frames."
      equation={{ tex: presetTex, plain: isCurve ? (cPreset ? `${cPreset.expr.join(', ')} (a=${a}, b=${b})` : `(${v.cx}, ${v.cy}, ${v.cz})`) : `${sPreset.expr.join(', ')} (a=${a}, b=${b})` }}
      assumptions={['z up', isCurve ? `t ∈ [${piFmt(t0)}, ${piFmt(t1)}]` : 'u ∈ [0, 2π]', `a = ${fmt(a, 2)}`, `b = ${fmt(b, 2)}`]}
      controls={controls}
      stage={stage}
      presets={PRESETS}
      playback={{ clock: paraClock, stepSize: (t1 - t0) / 120, label: isCurve ? 't =' : 'u =', format: (x) => x.toFixed(3), speeds: [0.25, 0.5, 1, 2] }}
      measurements={measurements}
      learn={<LearningPanel content={learn} />}
      onReset={() => {
        paraParams.reset();
        paraClock.getState().reset();
        useCameraStore.getState().requestReset();
      }}
      exportCsv={() => {
        const rows: number[][] = [];
        if (isCurve) for (let i = 0; i <= 400; i++) { const tt = t0 + ((t1 - t0) * i) / 400; rows.push([tt, ...rCurve(tt)]); }
        else for (let j = 0; j <= 30; j++) for (let i = 0; i <= 60; i++) { const u = t0 + ((t1 - t0) * i) / 60; const vv = vRange[0] + ((vRange[1] - vRange[0]) * j) / 30; rows.push([u, vv, ...rSurf(u, vv)]); }
        return { filename: isCurve ? `curve_${v.curve}.csv` : `surface_${v.surface}.csv`, header: isCurve ? ['t', 'x', 'y', 'z'] : ['u', 'v', 'x', 'y', 'z'], rows, notes: [`a=${a}, b=${b}`] };
      }}
    />
  );
}
