import { useCallback, useEffect, useMemo, useRef } from 'react';
import { ModuleLayout } from '../../components/layout/ModuleLayout';
import { ExpressionInput, Section, Segmented, Select, Slider, Toggle } from '../../components/controls/Controls';
import { Callout, Readout } from '../../components/hud/Readout';
import { LearningPanel, type LearningContent } from '../../components/hud/LearningPanel';
import { Tex } from '../../components/equations/Tex';
import { applyPreset } from '../../components/hud/CameraToolbar';
import { Viewport } from '../shared/Viewport';
import type { AxesConfig } from '../shared/Axes';
import { defaultPresets, type V3 } from '../shared/mapping';
import { useClockDriver, useClockValue } from '../../store/clock';
import { useCameraStore } from '../../store/useCameraStore';
import { useRuntimeStore } from '../../store/useRuntimeStore';
import { useReducedMotion } from '../../store/useSettingsStore';
import { FIELD_PRESETS, type Field, curl, divergence, integrateTrajectory, vlen } from '../../math/vectors';
import { compileExpression } from '../../math/parser';
import { fmt, fmtPlain } from '../../math/format';
import { gradientCss } from '../../math/colormap';
import { vecClock, vecParams } from './params';
import { VEC_COLORS, VectorScene } from './VectorScene';

const PRESETS = defaultPresets('z-up');
const VARS = ['x', 'y', 'z', 't', 'k'] as const;

export default function VectorsModule() {
  const v = vecParams.use((s) => s);
  const set = vecParams.set;
  const adaptive = useRuntimeStore((s) => s.adaptiveScale);
  const reduced = useReducedMotion();
  useClockDriver(vecClock);
  useEffect(() => {
    if (!reduced) vecClock.getState().play();
    return () => vecClock.getState().pause();
  }, [reduced]);

  const isCustom = v.preset === 'custom';
  const preset = v.preset === 'custom' ? null : FIELD_PRESETS[v.preset];
  const cx = useMemo(() => compileExpression(v.fx, VARS), [v.fx]);
  const cy = useMemo(() => compileExpression(v.fy, VARS), [v.fy]);
  const cz = useMemo(() => compileExpression(v.fz, VARS), [v.fz]);
  const customOk = cx.ok && cy.ok && cz.ok;
  const customUsesZ = isCustom && customOk && ([cx, cy, cz].some((c) => c.ok && c.variables.includes('z')) || (cz.ok && cz.source.trim() !== '0'));
  const customUsesT = isCustom && customOk && [cx, cy, cz].some((c) => c.ok && c.variables.includes('t'));
  const dims: 2 | 3 = preset ? preset.dims : customUsesZ ? 3 : 2;
  const timeDependent = preset ? preset.timeDependent : customUsesT;

  const lastGood = useRef<Field | null>(null);
  const F: Field = useMemo(() => {
    if (preset) return preset.make(v.k);
    if (customOk && cx.ok && cy.ok && cz.ok) {
      const k = v.k;
      const scope = { x: 0, y: 0, z: 0, t: 0, k };
      const f: Field = (x, y, z, t) => {
        scope.x = x; scope.y = y; scope.z = dims === 3 ? z : 0; scope.t = t;
        return [cx.evaluate(scope), cy.evaluate(scope), dims === 3 ? cz.evaluate(scope) : 0];
      };
      return f;
    }
    return lastGood.current ?? FIELD_PRESETS.rotational.make(1);
  }, [preset, v.k, customOk, cx, cy, cz, dims]);
  lastGood.current = F;

  // time for the (throttled) field snapshot: only matters for time-dependent fields
  const tLive = useClockValue(vecClock, (s) => s.time, timeDependent ? 90 : 100000);
  const tField = timeDependent ? tLive : 0;
  const L = v.extent;
  const density = Math.max(5, Math.round(v.density * (adaptive < 1 ? 0.75 : 1)));
  const p0: V3 = useMemo(() => [Math.max(-L, Math.min(L, v.x0)), Math.max(-L, Math.min(L, v.y0)), dims === 3 ? Math.max(-L, Math.min(L, v.z0)) : 0], [v.x0, v.y0, v.z0, L, dims]);
  const maxMagRef = useRef(0);

  const Fp = F(p0[0], p0[1], p0[2], tField);
  const div = divergence(F, p0, tField);
  const cu = curl(F, p0, tField);
  const traj = useMemo(() => integrateTrajectory(F, p0, 0, v.duration, Math.min(4000, Math.max(200, Math.round(v.duration * 120))), { min: [-L, -L, dims === 3 ? -L : -0.01], max: [L, L, dims === 3 ? L : 0.01] }), [F, p0, v.duration, L, dims]);
  const end = traj[traj.length - 1];
  const exited = traj.length < Math.min(4000, Math.max(200, Math.round(v.duration * 120))) + 1;

  const bounds = useMemo(() => ({ min: [-L, -L, dims === 3 ? -L : -0.2] as V3, max: [L, L, dims === 3 ? L : 0.2] as V3 }), [L, dims]);
  const axes = useMemo<AxesConfig>(() => ({ x: [-L, L + 0.4], y: [-L, L + 0.4], z: [dims === 3 ? -L : 0, dims === 3 ? L + 0.4 : 1], labels: { x: 'x', y: 'y', z: 'z' }, step: { x: L > 4 ? 2 : 1, y: L > 4 ? 2 : 1, z: L > 4 ? 2 : 1 }, grid: 'none', labelSize: L * 0.06, hide: { z: dims === 2 } }), [L, dims]);
  const onPick = useCallback((x: number, y: number) => set({ x0: Number(x.toFixed(3)), y0: Number(y.toFixed(3)), trajectory: true }), [set]);

  const fieldTex = preset ? preset.tex : `\\mathbf F = \\big(${cx.ok ? cx.tex : '?'},\\ ${cy.ok ? cy.tex : '?'},\\ ${dims === 3 && cz.ok ? cz.tex : '0'}\\big)`;

  const learn: LearningContent = {
    concept: <p>A vector field attaches an arrow to every point. Four related but different ideas: the <strong>field</strong> (all arrows at once), a single <strong>vector</strong> F(p), a <strong>trajectory</strong> (the path a particle follows as time runs), and a <strong>streamline</strong> (a curve tangent to the field frozen at one instant).</p>,
    definition: (
      <>
        <Tex block tex="\frac{d\mathbf x}{dt} = \mathbf F(\mathbf x, t)" />
        <Tex block tex="\nabla\cdot\mathbf F = \partial_x F_x + \partial_y F_y + \partial_z F_z,\qquad \nabla\times\mathbf F = \big(\partial_y F_z - \partial_z F_y,\ \dots\big)" />
        <p>Trajectories are integrated with the classical 4th-order Runge–Kutta method (RK4).</p>
      </>
    ),
    geometry: <p>Arrows are coloured by magnitude (and, in proportional mode, scaled by it). Cyan curves are streamlines; white streaks are particles carried by the flow. The gold curve is the trajectory from the chosen initial condition, with a moving gold point; the dashed magenta curve is the streamline through the same point at the current time.</p>,
    controls: <ul><li>Click the plane to set the initial condition (x₀, y₀).</li><li>Strength k scales the preset (sign reverses it).</li><li>Custom fields accept expressions in x, y, z, t, k — evaluated by mathjs, never by JavaScript eval.</li><li>Arrow density adapts to performance automatically.</li></ul>,
    observe: <ul><li>For steady fields the gold trajectory runs along the dashed streamline: they coincide.</li><li>For the rotating uniform field they do not: streamlines are straight lines at every instant, but the particle moves on a circle.</li><li>Divergence measures net outflow, curl measures local spinning.</li></ul>,
    experiments: [
      {
        id: 'vec-unsteady',
        title: 'Streamline ≠ trajectory',
        steps: ['Load the rotating uniform field.', 'Watch the dashed streamline and the gold trajectory.'],
        setup: () => { set({ preset: 'rotating', k: 1, x0: 0, y0: -1, trajectory: true, duration: 6.5 }); vecClock.getState().setTime(0); vecClock.getState().play(); applyPreset(PRESETS[1]); },
        observe: 'The streamline is always a straight line (the field is uniform in space), but the particle traces a circle of radius 1/k.',
        explain: <>For an unsteady field <Tex tex="\mathbf F(t) = (\cos kt, \sin kt)" />, integrating <Tex tex="\dot{\mathbf x} = \mathbf F(t)" /> gives <Tex tex="\mathbf x(t) = \mathbf x_0 + \tfrac1k(\sin kt, 1-\cos kt)" /> — a circle.</>,
      },
      {
        id: 'vec-vortex',
        title: 'Rigid rotation vs vortex',
        steps: ['Compare Rotational and Circular flow at the same point.', 'Read curl and speed.'],
        setup: () => { set({ preset: 'vortex', k: 1, x0: 1.5, y0: 0 }); applyPreset(PRESETS[1]); },
        observe: 'Both have circular streamlines, but the vortex has curl 0 away from the origin and speed falling like 1/r, while rigid rotation has curl 2k and speed growing with r.',
        explain: 'Circulating flow does not imply local spin: a tiny paddle wheel in the irrotational vortex would orbit without turning.',
      },
      {
        id: 'vec-helix',
        title: 'Helices in 3D',
        steps: ['Load the helical 3D field.', 'Look at the gold trajectory in the iso view.'],
        setup: () => { set({ preset: 'helical3d', k: 0.3, x0: 1.5, y0: 0, z0: -2.5, duration: 16 }); applyPreset(PRESETS[0]); },
        observe: 'The trajectory is a helix: circular motion around z plus a uniform drift k.',
        explain: 'F = (−y, x, k) decouples into a rotation in the xy-plane and constant speed along z — the same structure as the waveform helix.',
      },
    ],
    explanation: <p>A streamline answers “which way does the flow point right now?”, a trajectory answers “where does a particle actually go?”. They agree exactly when the field does not change in time.</p>,
    limitations: <ul><li>RK4 with a fixed step ({fmt(v.duration / Math.min(4000, Math.max(200, Math.round(v.duration * 120))), 4)} time units); trajectories stop at the domain boundary or where F is undefined.</li><li>Arrow lengths in proportional mode are scaled relative to the 95th-percentile magnitude and capped to avoid clutter near singularities.</li><li>Derivatives (div, curl) use central differences (h = 1e−4).</li>{preset?.singularity && <li>{preset.singularity}</li>}</ul>,
  };

  const measurements = (
    <>
      {isCustom && !customOk && <Callout tone="error" title="Expression error">{[cx, cy, cz].map((c, i) => (!c.ok ? `F${'xyz'[i]}: ${c.error}` : null)).filter(Boolean).join(' · ')} — showing the last valid field.</Callout>}
      {preset && <Callout>{preset.note}</Callout>}
      {timeDependent && <Callout tone="warn">Time-dependent field: arrows and streamlines show the field at the current t = {fmt(tField, 2)}.</Callout>}
      <Readout
        title="At the initial point"
        copyAll={`p0=(${p0.map((x) => fmtPlain(x)).join(', ')}) F=(${Fp.map((x) => fmtPlain(x)).join(', ')})`}
        rows={[
          { label: 'x₀', value: `(${fmt(p0[0], 3)}, ${fmt(p0[1], 3)}, ${fmt(p0[2], 3)})` },
          { label: 'F(x₀)', value: Fp.every(Number.isFinite) ? `(${fmt(Fp[0], 3)}, ${fmt(Fp[1], 3)}, ${fmt(Fp[2], 3)})` : 'undefined', tone: Fp.every(Number.isFinite) ? 'default' : 'error' },
          { label: '|F|', value: fmt(vlen(Fp), 4) },
          { label: '∇·F', value: fmt(div, 4) },
          { label: '∇×F', value: `(${fmt(cu[0], 3)}, ${fmt(cu[1], 3)}, ${fmt(cu[2], 3)})` },
        ]}
      />
      <Readout
        title="Trajectory (RK4)"
        rows={[
          { label: 'duration', value: `${fmt(v.duration, 2)}` },
          { label: 'points', value: String(traj.length) },
          { label: 'end point', value: `(${fmt(end[0], 3)}, ${fmt(end[1], 3)}, ${fmt(end[2], 3)})` },
          { label: 'status', value: exited ? 'left the domain / undefined' : 'completed', tone: exited ? 'warn' : 'ok' },
        ]}
      />
      <Readout title="Field" rows={[{ label: 'dimension', value: dims === 3 ? '3D' : '2D (z = 0 plane)' }, { label: 'max |F| on arrow grid', value: fmt(maxMagRef.current, 4) }, { label: 'arrows', value: `${density}² ${dims === 3 ? `× ${Math.max(3, Math.round(density / 2))}` : ''}` }]} />
    </>
  );

  const controls = (
    <>
      <Section title="Field">
        <Select label="Preset" value={v.preset} options={[...Object.values(FIELD_PRESETS).map((p) => ({ value: p.id, label: p.label })), { value: 'custom', label: 'Custom expression…' }]} onChange={(preset) => set({ preset })} />
        <Slider label="Strength k" value={v.k} min={-3} max={3} step={0.05} onChange={(k) => set({ k })} defaultValue={1} />
        {isCustom && (
          <>
            <ExpressionInput label={<Tex tex="F_x =" />} value={v.fx} onCommit={(fx) => set({ fx })} error={cx.ok ? null : cx.error} variables={[...VARS]} examples={['-y', 'x', 'sin(y)', 'x - x^3']} testId="expr-fx" />
            <ExpressionInput label={<Tex tex="F_y =" />} value={v.fy} onCommit={(fy) => set({ fy })} error={cy.ok ? null : cy.error} variables={[...VARS]} examples={['x', '-y', 'cos(x + t)']} testId="expr-fy" />
            <ExpressionInput label={<Tex tex="F_z =" />} value={v.fz} onCommit={(fz) => set({ fz })} error={cz.ok ? null : cz.error} variables={[...VARS]} examples={['0', 'k', '-z']} testId="expr-fz" />
          </>
        )}
      </Section>
      <Section title="Visualisation">
        <Toggle label="Arrows" checked={v.arrows} onChange={(arrows) => set({ arrows })} />
        <Slider label="Arrow density" value={v.density} min={5} max={25} step={1} onChange={(density) => set({ density })} defaultValue={13} format={(x) => `${x}/axis`} />
        <Segmented label="Arrow length" value={v.scaleMode} options={[{ value: 'proportional', label: '∝ |F|' }, { value: 'normalized', label: 'Direction only' }]} onChange={(scaleMode) => set({ scaleMode })} />
        <Toggle label={<span><i className="swatch" style={{ background: VEC_COLORS.stream }} />Streamlines</span>} checked={v.streamlines} onChange={(streamlines) => set({ streamlines })} />
        <Slider label="Streamline seeds" value={v.seeds} min={2} max={30} step={1} onChange={(seeds) => set({ seeds })} defaultValue={7} format={(x) => `${x}²`} />
        <Toggle label="Particles" checked={v.particles} onChange={(particles) => set({ particles })} />
        <Slider label="Particle count" value={v.nParticles} min={0} max={600} step={10} onChange={(nParticles) => set({ nParticles })} defaultValue={160} />
        <Slider label="Domain ±" value={v.extent} min={1} max={8} step={0.5} onChange={(extent) => set({ extent })} defaultValue={3} />
      </Section>
      <Section title="Initial condition">
        <Toggle label={<span><i className="swatch" style={{ background: VEC_COLORS.trajectory }} />Trajectory + streamline</span>} checked={v.trajectory} onChange={(trajectory) => set({ trajectory })} />
        <Slider label="x₀" value={p0[0]} min={-L} max={L} step={0.05} onChange={(x0) => set({ x0 })} defaultValue={1.5} />
        <Slider label="y₀" value={p0[1]} min={-L} max={L} step={0.05} onChange={(y0) => set({ y0 })} defaultValue={0} />
        {dims === 3 && <Slider label="z₀" value={p0[2]} min={-L} max={L} step={0.05} onChange={(z0) => set({ z0 })} defaultValue={0} />}
        <Slider label="Duration" value={v.duration} min={0.5} max={30} step={0.5} onChange={(duration) => set({ duration })} defaultValue={8} />
      </Section>
    </>
  );

  const stage = (
    <Viewport
      mapping="z-up"
      bounds={bounds}
      presets={PRESETS}
      axes={axes}
      ariaLabel={`Vector field ${preset ? preset.label : 'custom'} with ${density} arrows per axis`}
      overlay={
        <div className="legend">
          <div>|F|</div>
          <div className="legend__bar" style={{ background: gradientCss('viridis') }} />
          <div className="legend__item"><i style={{ background: VEC_COLORS.stream }} />streamline (t frozen)</div>
          <div className="legend__item"><i style={{ background: VEC_COLORS.trajectory }} />trajectory</div>
          <div className="legend__item"><i style={{ background: VEC_COLORS.streamAt }} />streamline through x₀</div>
          <div className="legend__item"><i style={{ background: VEC_COLORS.particle }} />particles</div>
        </div>
      }
    >
      <VectorScene F={F} dims={dims} L={L} density={density} scaleMode={v.scaleMode} t={tField} timeDependent={timeDependent} show={{ arrows: v.arrows, streamlines: v.streamlines, particles: v.particles, trajectory: v.trajectory }} seeds={v.seeds} nParticles={v.nParticles} clock={vecClock} p0={p0} duration={v.duration} onPick={onPick} maxMagRef={maxMagRef} />
    </Viewport>
  );

  return (
    <ModuleLayout
      id="vectors"
      title="Vector Fields & Motion"
      subtitle="Fields, streamlines, particles and RK4 trajectories."
      equation={{ tex: fieldTex, plain: preset ? `F = (${preset.expr.join(', ')}), k = ${v.k}` : `F = (${v.fx}, ${v.fy}, ${v.fz})` }}
      assumptions={['z up', dims === 3 ? '3D field' : 'planar field (z = 0)', timeDependent ? 'time-dependent' : 'steady', 'RK4']}
      controls={controls}
      stage={stage}
      presets={PRESETS}
      playback={{ clock: vecClock, stepSize: 0.05, label: 't =', format: (x) => x.toFixed(2), speeds: [0.25, 0.5, 1, 2] }}
      measurements={measurements}
      learn={<LearningPanel content={learn} />}
      onReset={() => {
        vecParams.reset();
        vecClock.getState().reset();
        useCameraStore.getState().requestReset();
      }}
      exportCsv={() => ({ filename: 'trajectory.csv', header: ['step', 't', 'x', 'y', 'z'], rows: traj.map((p, i) => [i, (i * v.duration) / Math.min(4000, Math.max(200, Math.round(v.duration * 120))), p[0], p[1], p[2]]), notes: [`field: ${preset ? preset.label : `(${v.fx}, ${v.fy}, ${v.fz})`}, k=${v.k}`, 'RK4'] })}
    />
  );
}
