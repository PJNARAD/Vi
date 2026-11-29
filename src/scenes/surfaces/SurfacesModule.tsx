import { useCallback, useMemo, useRef, useState } from 'react';
import { ModuleLayout } from '../../components/layout/ModuleLayout';
import { ExpressionInput, Section, Segmented, Slider, Toggle } from '../../components/controls/Controls';
import { Callout, Readout } from '../../components/hud/Readout';
import { LearningPanel, type LearningContent } from '../../components/hud/LearningPanel';
import { LinePlot } from '../../components/charts/LinePlot';
import { Tex } from '../../components/equations/Tex';
import { applyPreset } from '../../components/hud/CameraToolbar';
import { Viewport } from '../shared/Viewport';
import type { AxesConfig } from '../shared/Axes';
import { defaultPresets, type V3 } from '../shared/mapping';
import { type CompiledExpression, compileExpression } from '../../math/parser';
import { contourLevels, gradient, sampleGrid } from '../../math/sampling';
import { fmt, fmtPlain } from '../../math/format';
import { gradientCss } from '../../math/colormap';
import { useCameraStore } from '../../store/useCameraStore';
import { useRuntimeStore } from '../../store/useRuntimeStore';
import { SURFACE_PRESETS, surfParams } from './params';
import { SURF_COLORS, SurfaceScene } from './SurfaceScene';

const PRESETS = defaultPresets('z-up');
const DEFAULT_EXPR = 'sin(x) * cos(y)';

export default function SurfacesModule() {
  const v = surfParams.use((s) => s);
  const set = surfParams.set;
  const adaptive = useRuntimeStore((s) => s.adaptiveScale);
  const [hover, setHover] = useState<{ x: number; y: number; sx: number; sy: number } | null>(null);

  const parsed = useMemo(() => compileExpression(v.expr, ['x', 'y']), [v.expr]);
  const lastGood = useRef<CompiledExpression | null>(null);
  if (parsed.ok) lastGood.current = parsed;
  const compiled = parsed.ok ? parsed : (lastGood.current ?? (compileExpression(DEFAULT_EXPR, ['x', 'y']) as CompiledExpression));
  const f = useCallback((x: number, y: number) => compiled.evaluate({ x, y }), [compiled]);

  const xMin = Math.min(v.xMin, v.xMax - 0.5), xMax = Math.max(v.xMax, v.xMin + 0.5);
  const yMin = Math.min(v.yMin, v.yMax - 0.5), yMax = Math.max(v.yMax, v.yMin + 0.5);
  const domainError = v.xMin >= v.xMax || v.yMin >= v.yMax ? 'Each domain minimum must be smaller than its maximum — the range was widened to keep the surface valid.' : null;
  const res = Math.max(12, Math.round(v.res * adaptive));
  const grid = useMemo(() => {
    const g = sampleGrid(f, xMin, xMax, yMin, yMax, res, res);
    // values beyond the limit are treated as clipped (gaps), so recompute visible extremes
    let min = Infinity, max = -Infinity, clipped = 0;
    for (const val of g.values) {
      if (!Number.isFinite(val)) continue;
      if (Math.abs(val) > v.zLimit) { clipped++; continue; }
      if (val < min) min = val;
      if (val > max) max = val;
    }
    return { ...g, min: Number.isFinite(min) ? min : 0, max: Number.isFinite(max) ? max : 0, clipped, rawMin: g.min, rawMax: g.max };
  }, [f, xMin, xMax, yMin, yMax, res, v.zLimit]);
  const total = res * res;
  const allInvalid = grid.invalidCount + grid.clipped >= total;

  const levels = useMemo(() => contourLevels(grid.min, grid.max, v.contours), [grid.min, grid.max, v.contours]);
  const zLo = grid.min * v.zScale, zHi = grid.max * v.zScale;
  const span = Math.max(xMax - xMin, yMax - yMin);
  const floor = Math.min(zLo, 0) - Math.max(0.15 * span, 0.25 * (zHi - zLo));
  const bounds = useMemo(() => ({ min: [xMin, yMin, floor] as V3, max: [xMax, yMax, Math.max(zHi, 0.1)] as V3 }), [xMin, yMin, xMax, yMax, floor, zHi]);
  const axes = useMemo<AxesConfig>(() => {
    const step = (r: number) => (r > 16 ? 4 : r > 8 ? 2 : r > 3 ? 1 : 0.5);
    return {
      x: [Math.min(0, xMin), Math.max(0, xMax) + span * 0.08],
      y: [Math.min(0, yMin), Math.max(0, yMax) + span * 0.08],
      z: [Math.min(0, floor), Math.max(zHi, 0.5) + span * 0.06],
      labels: { x: 'x', y: 'y', z: 'z' },
      step: { x: step(xMax - xMin), y: step(yMax - yMin), z: step(Math.max(zHi, 0.5) - Math.min(0, floor)) },
      grid: 'none',
      labelSize: span * 0.035,
    };
  }, [xMin, xMax, yMin, yMax, floor, zHi, span]);

  const px = Math.max(xMin, Math.min(xMax, v.px));
  const py = Math.max(yMin, Math.min(yMax, v.py));
  const pz = f(px, py);
  const g = gradient(f, px, py);
  const preset = SURFACE_PRESETS.find((p) => p.expr.replace(/\s/g, '') === v.expr.replace(/\s/g, ''));

  const sections = useMemo(() => {
    const n = 200;
    const sx: Array<[number, number]> = [], sy: Array<[number, number]> = [];
    for (let i = 0; i < n; i++) {
      const x = xMin + ((xMax - xMin) * i) / (n - 1);
      const y = yMin + ((yMax - yMin) * i) / (n - 1);
      sx.push([x, f(x, py)]);
      sy.push([y, f(px, y)]);
    }
    return { sx, sy };
  }, [f, xMin, xMax, yMin, yMax, px, py]);

  const learn: LearningContent = {
    concept: <p>A function of two variables assigns a height to every point of a plane region. Its graph is a surface; slicing it horizontally gives contour lines, slicing it vertically gives ordinary one-variable curves.</p>,
    definition: (
      <>
        <Tex block tex="z = f(x, y),\qquad \nabla f = \Big(\frac{\partial f}{\partial x}, \frac{\partial f}{\partial y}\Big)" />
        <p>The gradient points in the direction of steepest ascent and is perpendicular to the contour line through the point; its length is the slope in that direction.</p>
      </>
    ),
    geometry: <p>The probe (gold) sits on the surface with a dashed projection to the floor, where the orange arrow shows ∇f. The magenta curve is the cross-section y = y₀ (a function of x); the green curve is x = x₀. Contours on the floor are the level sets f = c projected straight down.</p>,
    controls: <ul><li>Type any expression in x and y (mathjs syntax; no JavaScript is evaluated). Errors are shown inline and the last valid surface stays on screen.</li><li>Click the surface to move the probe; hover for values.</li><li>Vertical scale exaggerates heights for visibility — readouts always show true values.</li></ul>,
    observe: <ul><li>Contours crowd together where the surface is steep.</li><li>For x² − y² the cross-sections at the origin curve up in x and down in y — a saddle.</li><li>The cone √(x²+y²) has a kink at the origin: the gradient length stays 1 everywhere else and the direction jumps there.</li></ul>,
    experiments: [
      {
        id: 'surf-saddle',
        title: 'Find the saddle',
        steps: ['Load x² − y² and put the probe at (0, 0).', 'Show both cross-sections.'],
        setup: () => { set({ expr: 'x^2 - y^2', px: 0, py: 0, crossX: true, crossY: true }); applyPreset(PRESETS[0]); },
        observe: 'The gradient vanishes at the origin, yet the x-section is a parabola opening up and the y-section one opening down.',
        explain: 'A critical point with mixed curvature (Hessian with eigenvalues of opposite sign) is a saddle — neither maximum nor minimum.',
      },
      {
        id: 'surf-gradient',
        title: 'Gradient ⟂ contours',
        steps: ['Load the Gaussian bump with contours on the floor.', 'Look from the top (key 2) and click a few points.'],
        setup: () => { set({ expr: 'exp(-(x^2 + y^2))', contours: 10, contourOn: 'floor', gradient: true, px: 0.8, py: 0.4 }); applyPreset(PRESETS[1]); },
        observe: 'The orange arrow always crosses the circular contours at right angles and points toward the peak.',
        explain: 'Along a contour f is constant, so the directional derivative along it is 0 = ∇f · t; hence ∇f ⟂ t.',
      },
      {
        id: 'surf-undefined',
        title: 'Undefined regions',
        steps: ['Load log(x·y).'],
        setup: () => set({ expr: 'log(x * y)' }),
        observe: 'Only the first and third quadrants are drawn; the readout counts undefined samples.',
        explain: 'log is only defined for positive arguments. Undefined samples are left as gaps instead of being replaced by fake values.',
      },
    ],
    explanation: <p>The surface is sampled on a regular grid and triangulated; any cell touching an undefined or clipped sample is skipped, so gaps in the drawing are honest gaps in the function. Contours use marching squares on the same grid.</p>,
    limitations: <ul><li>Sampling can miss features smaller than the grid spacing ({fmt((xMax - xMin) / (res - 1), 3)} in x); increase the resolution if in doubt.</li><li>|z| above the clip limit ({v.zLimit}) is not drawn.</li><li>Derivatives are central finite differences (h = 1e−4); at kinks they report a one-sided mixture.</li></ul>,
  };

  const measurements = (
    <>
      {!parsed.ok && <Callout tone="error" title="Expression error">{parsed.error} — showing the last valid surface.</Callout>}
      {allInvalid && <Callout tone="error" title="Nothing to draw">f is undefined or clipped on the entire domain. Change the domain or the expression.</Callout>}
      {!allInvalid && grid.invalidCount > 0 && <Callout tone="warn">f is undefined at {grid.invalidCount} of {total} samples ({fmt((100 * grid.invalidCount) / total, 1)}%) — shown as gaps.</Callout>}
      {grid.clipped > 0 && <Callout tone="warn">{grid.clipped} samples exceed |z| ≤ {v.zLimit} and are clipped.</Callout>}
      <Readout
        title="Probe"
        copyAll={`(${fmtPlain(px)}, ${fmtPlain(py)}, ${fmtPlain(pz)})`}
        rows={[
          { label: '(x₀, y₀)', value: `(${fmt(px, 3)}, ${fmt(py, 3)})` },
          { label: 'f(x₀, y₀)', value: Number.isFinite(pz) ? fmt(pz, 6) : 'undefined', tone: Number.isFinite(pz) ? 'accent' : 'error' },
          { label: '∂f/∂x', value: fmt(g[0], 4) },
          { label: '∂f/∂y', value: fmt(g[1], 4) },
          { label: '|∇f|', value: fmt(Math.hypot(g[0], g[1]), 4) },
        ]}
      />
      <Readout
        title="Surface"
        rows={[
          { label: 'min / max (drawn)', value: `${fmt(grid.min, 4)} / ${fmt(grid.max, 4)}` },
          { label: 'grid', value: `${res} × ${res} = ${total.toLocaleString()} samples` },
          { label: 'vertical scale', value: `×${fmt(v.zScale, 2)}` },
          { label: 'contour levels', value: levels.length ? `${levels.length} from ${fmt(levels[0], 3)} to ${fmt(levels[levels.length - 1], 3)}` : 'none' },
        ]}
      />
      <LinePlot title={`Cross-section y = ${fmt(py, 2)}`} series={[{ points: sections.sx, color: SURF_COLORS.crossX, label: `f(x, ${fmt(py, 2)})`, breakJump: Math.max(1, grid.max - grid.min) }]} xRange={[xMin, xMax]} vlines={[{ x: px, color: SURF_COLORS.probe }]} xLabel="x" height={120} />
      <LinePlot title={`Cross-section x = ${fmt(px, 2)}`} series={[{ points: sections.sy, color: SURF_COLORS.crossY, label: `f(${fmt(px, 2)}, y)`, breakJump: Math.max(1, grid.max - grid.min) }]} xRange={[yMin, yMax]} vlines={[{ x: py, color: SURF_COLORS.probe }]} xLabel="y" height={120} />
    </>
  );

  const controls = (
    <>
      <Section title="Function">
        <ExpressionInput
          label={<Tex tex="f(x, y) =" />}
          value={v.expr}
          onCommit={(expr) => set({ expr })}
          error={parsed.ok ? null : parsed.error}
          variables={['x', 'y']}
          examples={SURFACE_PRESETS.map((p) => p.expr)}
          testId="surface-expr"
        />
        {preset && <p className="dim" style={{ fontSize: 12, margin: 0 }}>{preset.note}</p>}
      </Section>
      <Section title="Domain & sampling">
        <Slider label="x min" value={v.xMin} min={-20} max={20} step={0.5} onChange={(xMin) => set({ xMin })} defaultValue={-3} />
        <Slider label="x max" value={v.xMax} min={-20} max={20} step={0.5} onChange={(xMax) => set({ xMax })} defaultValue={3} />
        <Slider label="y min" value={v.yMin} min={-20} max={20} step={0.5} onChange={(yMin) => set({ yMin })} defaultValue={-3} />
        <Slider label="y max" value={v.yMax} min={-20} max={20} step={0.5} onChange={(yMax) => set({ yMax })} defaultValue={3} />
        {domainError && <Callout tone="warn">{domainError}</Callout>}
        <Slider label="Resolution" value={v.res} min={12} max={200} step={4} onChange={(r) => set({ res: r })} defaultValue={80} format={(x) => `${x}²`} />
        <Slider label="Vertical scale" value={v.zScale} min={0.1} max={4} step={0.05} onChange={(zScale) => set({ zScale })} defaultValue={1} unit="×" />
        <Slider label="Clip |z| above" value={v.zLimit} min={0.5} max={100} step={0.5} onChange={(zLimit) => set({ zLimit })} defaultValue={10} />
      </Section>
      <Section title="Appearance">
        <Toggle label="Solid surface" checked={v.solid} onChange={(solid) => set({ solid })} />
        <Toggle label="Wireframe" checked={v.wire} onChange={(wire) => set({ wire })} />
        <Segmented label="Colour by" value={v.colorBy} options={[{ value: 'height', label: 'Height' }, { value: 'slope', label: 'Slope |∇f|' }, { value: 'solid', label: 'Plain' }]} onChange={(colorBy) => set({ colorBy })} />
        <Slider label="Contour lines" value={v.contours} min={0} max={30} step={1} onChange={(contours) => set({ contours })} defaultValue={10} />
        <Segmented value={v.contourOn} options={[{ value: 'surface', label: 'On surface' }, { value: 'floor', label: 'On floor' }, { value: 'both', label: 'Both' }]} onChange={(contourOn) => set({ contourOn })} />
      </Section>
      <Section title="Probe & sections">
        <Toggle label="Sample point" checked={v.probe} onChange={(probe) => set({ probe })} />
        <Slider label="x₀" value={px} min={xMin} max={xMax} step={0.01} onChange={(x) => set({ px: x })} defaultValue={1} />
        <Slider label="y₀" value={py} min={yMin} max={yMax} step={0.01} onChange={(y) => set({ py: y })} defaultValue={0.5} />
        <Toggle label={<span><i className="swatch" style={{ background: SURF_COLORS.gradient }} />Gradient arrow (floor)</span>} checked={v.gradient} onChange={(gradientV) => set({ gradient: gradientV })} />
        <Toggle label={<span><i className="swatch" style={{ background: SURF_COLORS.crossX }} />Section y = y₀</span>} checked={v.crossX} onChange={(crossX) => set({ crossX })} />
        <Toggle label={<span><i className="swatch" style={{ background: SURF_COLORS.crossY }} />Section x = x₀</span>} checked={v.crossY} onChange={(crossY) => set({ crossY })} />
      </Section>
    </>
  );

  const hoverZ = hover ? f(hover.x, hover.y) : NaN;
  const stage = (
    <Viewport
      mapping="z-up"
      bounds={bounds}
      presets={PRESETS}
      axes={axes}
      ariaLabel={`Surface z = ${compiled.source} over x in [${xMin}, ${xMax}], y in [${yMin}, ${yMax}]`}
      overlay={
        <>
          {v.colorBy !== 'solid' && (
            <div className="legend">
              <div>{v.colorBy === 'height' ? 'height z' : 'slope |∇f|'}</div>
              <div className="legend__bar" style={{ background: gradientCss(v.colorBy === 'height' ? 'viridis' : 'aurora') }} />
              {v.colorBy === 'height' && <div className="legend__row"><span>{fmt(grid.min, 3)}</span><span>{fmt(grid.max, 3)}</span></div>}
            </div>
          )}
          {hover && (
            <div className="hover-tip" style={{ left: hover.sx + 14, top: hover.sy + 14 }}>
              <div>x = {fmt(hover.x, 3)}, y = {fmt(hover.y, 3)}</div>
              <div>f = {Number.isFinite(hoverZ) ? fmt(hoverZ, 4) : 'undefined'}</div>
              <div className="dim">click to place the probe</div>
            </div>
          )}
        </>
      }
    >
      <SurfaceScene
        grid={grid}
        f={f}
        zScale={v.zScale}
        zLimit={v.zLimit}
        floor={floor}
        solid={v.solid}
        wire={v.wire}
        colorBy={v.colorBy}
        levels={levels}
        contourOn={v.contourOn}
        probe={v.probe ? { x: px, y: py } : null}
        showGradient={v.gradient}
        crossX={v.crossX}
        crossY={v.crossY}
        onPick={(x, y) => set({ px: x, py: y, probe: true })}
        onHover={setHover}
      />
    </Viewport>
  );

  return (
    <ModuleLayout
      id="surfaces"
      title="3D Surfaces"
      subtitle="Graphs of z = f(x, y): contours, cross-sections and the gradient."
      equation={{ tex: `z = ${compiled.tex}`, plain: `z = ${compiled.source}` }}
      assumptions={['z up', `x ∈ [${xMin}, ${xMax}]`, `y ∈ [${yMin}, ${yMax}]`, `z ×${fmt(v.zScale, 2)}`, 'mathjs (no eval)']}
      controls={controls}
      stage={stage}
      presets={PRESETS}
      measurements={measurements}
      learn={<LearningPanel content={learn} />}
      onReset={() => {
        surfParams.reset();
        useCameraStore.getState().requestReset();
      }}
      exportCsv={() => {
        const rows: number[][] = [];
        const step = Math.max(1, Math.round(res / 60));
        for (let j = 0; j < res; j += step) for (let i = 0; i < res; i += step) rows.push([xMin + ((xMax - xMin) * i) / (res - 1), yMin + ((yMax - yMin) * j) / (res - 1), grid.values[j * res + i]]);
        return { filename: 'surface_samples.csv', header: ['x', 'y', 'z'], rows, notes: [`z = ${compiled.source}`, 'NaN = undefined'] };
      }}
    />
  );
}
