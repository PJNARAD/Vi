import { useUiColor } from '../../hooks/useUiColor';
import { useMemo, useState } from 'react';
import { ModuleLayout } from '../../components/layout/ModuleLayout';
import { NumberField, Section, Segmented, Slider, Toggle } from '../../components/controls/Controls';
import { Callout } from '../../components/hud/Readout';
import { LearningPanel, type LearningContent } from '../../components/hud/LearningPanel';
import { Tex } from '../../components/equations/Tex';
import { applyPreset } from '../../components/hud/CameraToolbar';
import { Viewport } from '../shared/Viewport';
import type { AxesConfig } from '../shared/Axes';
import type { CameraPreset } from '../shared/mapping';
import { type Complex, abs, formatComplex, isReal, texComplex } from '../../math/complex';
import { MAX_DEGREE, ROOT_TOL, coefficientsFromRoots, conjugatePairs, evaluate, factoredTex, findRoots, groupRoots, hasRealCoefficients, polynomialTex, vietaRelation } from '../../math/polynomial';
import { fmt, fmtPlain } from '../../math/format';
import { gradientCss } from '../../math/colormap';
import { useCameraStore } from '../../store/useCameraStore';
import { useRuntimeStore } from '../../store/useRuntimeStore';
import { MAX_DEG, POLY_PRESETS, applyPolyPreset, polyParams } from './params';
import { POLY_COLORS, PolynomialScene, buildMagnitudeSurface, sub } from './PolynomialScene';

export const POLY_CAMERA: CameraPreset[] = [
  { id: 'iso', label: '3D Isometric', short: 'Iso', dir: [1.1, -1.4, 1.2], up: [0, 0, 1], projection: 'perspective', description: 'Magnitude surface above the complex plane', key: '1' },
  { id: 'xy', label: 'Top · Complex plane', short: 'ℂ', dir: [0, 0, 1], up: [0, 1, 0], projection: 'orthographic', description: 'Looking down: Re → right, Im → up (best for dragging roots)', key: '2' },
  { id: 'xz', label: 'Front · Re vs height', short: 'Re', dir: [0, -1, 0], up: [0, 0, 1], projection: 'orthographic', description: 'Re z → right, surface height → up', key: '3' },
  { id: 'yz', label: 'Side · Im vs height', short: 'Im', dir: [1, 0, 0], up: [0, 0, 1], projection: 'orthographic', description: 'Im z → right, surface height → up', key: '4' },
];

const c0: Complex = { re: 0, im: 0 };
const cplxText = (z: Complex, d = 3) => formatComplex(z, d);
const KIND_TEX = ['', 'sum', 'sum of pairwise products', 'sum of triple products', 'sum of 4-fold products', 'product'];

export default function PolynomialModule() {
  const uiColor = useUiColor();
  const v = polyParams.use((s) => s);
  const set = polyParams.set;
  const adaptive = useRuntimeStore((s) => s.adaptiveScale);
  const deg = v.degree;
  const [selected, setSelected] = useState<number | null>(null);
  const [hover, setHover] = useState<{ z: Complex; x: number; y: number } | null>(null);

  // ----- derive roots & coefficients from the active mode -----
  const model = useMemo(() => {
    if (v.mode === 'roots') {
      const roots = v.roots.slice(0, deg);
      const lead = { re: v.leadRe, im: v.leadIm };
      if (abs(lead) < 1e-12) return { roots, coeffs: coefficientsFromRoots(roots, { re: 1, im: 0 }), lead: { re: 1, im: 0 }, error: 'Leading coefficient aₙ must be non-zero — using aₙ = 1.', solver: null };
      return { roots, coeffs: coefficientsFromRoots(roots, lead), lead, error: null, solver: null };
    }
    const coeffs = v.coeffs.slice(0, deg + 1);
    const lead = coeffs[deg];
    if (abs(lead) < 1e-12) {
      return { roots: v.roots.slice(0, deg), coeffs: coefficientsFromRoots(v.roots.slice(0, deg)), lead: { re: 1, im: 0 }, error: `a${sub(deg)} = 0: the polynomial would not have degree ${deg}. Enter a non-zero leading coefficient.`, solver: null };
    }
    const res = findRoots(coeffs);
    const residual = Math.max(...res.roots.map((r) => abs(evaluate(coeffs, r))));
    return { roots: res.roots, coeffs, lead, error: null, solver: { ...res, residual } };
  }, [v.mode, v.roots, v.coeffs, v.leadRe, v.leadIm, deg]);
  const { roots, coeffs, lead } = model;
  const sel = selected !== null && selected < deg ? selected : null;

  const pairs = useMemo(() => conjugatePairs(roots), [roots]);
  const groups = useMemo(() => groupRoots(roots), [roots]);
  const realCoeffs = hasRealCoefficients(coeffs);
  const k = Math.min(v.vietaK, deg);
  const vieta = useMemo(() => Array.from({ length: deg }, (_, i) => vietaRelation(roots, coeffs, i + 1)), [roots, coeffs, deg]);
  const vk = vieta[k - 1];

  const res = Math.max(24, Math.round((v.res * adaptive) / 2) * 2);
  const surface = useMemo(() => (v.surface === 'off' ? null : buildMagnitudeSurface(coeffs, v.domain, res, v.height, v.clipMax, v.surface === 'heatmap')), [coeffs, v.domain, res, v.height, v.clipMax, v.surface]);

  const D = v.domain;
  const zTop = v.surface === 'surface' && surface ? D * 1.25 : 0.6;
  const bounds = useMemo(() => ({ min: [-D, -D, 0] as [number, number, number], max: [D, D, zTop] as [number, number, number] }), [D, zTop]);
  const axes = useMemo<AxesConfig>(
    () => ({
      x: [-D, D + 0.3],
      y: [-D, D + 0.3],
      z: [0, Math.max(0.5, zTop)],
      labels: { x: 'Re z', y: 'Im z', z: v.height === 'log' ? 'log(1+|P|)' : '|P|' },
      step: { x: D > 3 ? 1 : 0.5, y: D > 3 ? 1 : 0.5, z: 1 },
      grid: 'none',
      labelSize: D * 0.07,
      hide: { z: v.surface !== 'surface' },
    }),
    [D, zTop, v.height, v.surface],
  );

  // ----- editing helpers -----
  const snap = (x: number) => (v.snap ? Math.round(x * 4) / 4 : x);
  const editRoot = (i: number, z: Complex) => {
    const zz = { re: Math.max(-D, Math.min(D, snap(z.re))), im: Math.max(-D, Math.min(D, snap(z.im))) };
    const next = [...v.roots];
    if (v.lockConj) {
      const pair = pairs.find(([a, b]) => a === i || b === i);
      if (pair) {
        const j = pair[0] === i ? pair[1] : pair[0];
        if (Math.abs(zz.im) < 0.02) zz.im = 0.02 * Math.sign(v.roots[i].im || 1);
        next[j] = { re: zz.re, im: -zz.im };
      } else if (isReal(v.roots[i], 1e-9)) zz.im = 0;
    }
    next[i] = zz;
    set({ roots: next });
  };
  const switchMode = (mode: 'roots' | 'coeffs') => {
    if (mode === v.mode) return;
    if (mode === 'coeffs') {
      const padded = [...coeffs, ...Array.from({ length: MAX_DEG + 1 - coeffs.length }, () => c0)];
      set({ mode, coeffs: padded });
    } else {
      const next = [...roots.map((r) => ({ re: Number(r.re.toFixed(10)), im: Number(r.im.toFixed(10)) })), ...v.roots.slice(deg)].slice(0, MAX_DEG);
      set({ mode, roots: next, leadRe: lead.re, leadIm: lead.im });
    }
  };
  const setDegree = (d: number) => {
    if (v.mode === 'coeffs') {
      const next = [...v.coeffs];
      if (abs(next[d]) < 1e-12) next[d] = { re: 1, im: 0 };
      set({ degree: d, coeffs: next, vietaK: Math.min(v.vietaK, d) });
    } else set({ degree: d, vietaK: Math.min(v.vietaK, d) });
  };

  const hoverP = hover ? evaluate(coeffs, hover.z) : null;

  // ----- learning content -----
  const learn: LearningContent = {
    concept: <p>A polynomial of degree n is completely determined by its n roots (counted with multiplicity) and its leading coefficient. Moving a root reshapes every coefficient at once — and Vieta's formulas say exactly how.</p>,
    definition: (
      <>
        <Tex block tex="P(z) = a_n\prod_{j=1}^{n}(z-r_j) = \sum_{k=0}^{n} a_k z^k" />
        <Tex block tex="e_k(r_1,\dots,r_n) = \sum_{i_1<\dots<i_k} r_{i_1}\cdots r_{i_k} = (-1)^k\,\frac{a_{n-k}}{a_n}" />
        <p>In particular the sum of roots is <Tex tex="-a_{n-1}/a_n" /> and the product is <Tex tex="(-1)^n a_0/a_n" />.</p>
      </>
    ),
    geometry: (
      <>
        <p>The horizontal plane is the complex plane (Re → x, Im → y). The surface above it is <Tex tex="|P(x+iy)|" /> (optionally log-scaled); it touches height 0 exactly at the roots and grows like <Tex tex="|a_n||z|^n" /> far away.</p>
        <p>For k = 1 the gold arrows add the root vectors head-to-tail: the tip is the sum of roots, and the gold diamond (centroid) is that sum divided by n. The green ring marks the value predicted from the coefficients.</p>
      </>
    ),
    controls: (
      <ul>
        <li>Drag a root marker (best in the top “ℂ” view, key 2). Snap rounds to multiples of 0.25.</li>
        <li><strong>Lock conjugates</strong> moves a conjugate partner with the dragged root so the coefficients stay real.</li>
        <li><strong>Edit coefficients</strong> mode finds the roots numerically (Durand–Kerner, then Newton polishing).</li>
        <li>The Vieta selector k chooses which elementary symmetric polynomial is drawn.</li>
      </ul>
    ),
    observe: (
      <ul>
        <li>Spheres (cyan) are real roots; octahedra (magenta) are non-real roots. With real coefficients non-real roots always appear in conjugate pairs (mirror images across the real axis).</li>
        <li>Push two real roots together: they merge into a double root, the surface touches 0 tangentially, and the discriminant vanishes.</li>
        <li>Changing aₙ scales the surface but never moves the roots.</li>
      </ul>
    ),
    experiments: [
      {
        id: 'poly-split',
        title: 'Real roots versus a conjugate pair',
        steps: ['Set up: x² − 1 in the top view (roots ±1).', 'Note the root types and where the centroid sits.', 'Click the “x² + 1” preset and compare.'],
        setup: () => {
          applyPolyPreset(POLY_PRESETS[0]);
          set({ vietaK: 1 });
          applyPreset(POLY_CAMERA[1]);
        },
        observe: 'For x² − 1 the roots sit on the real axis; for x² + 1 they sit at ±i, mirrored across the real axis. Both have sum 0 (centroid at the origin) because a₁ = 0.',
        explain: <>Sum of roots = <Tex tex="-a_1/a_2" />. Both polynomials have no z term, so the roots must be symmetric about 0. Real coefficients force non-real roots to come as <Tex tex="r, \bar r" />.</>,
      },
      {
        id: 'poly-cube',
        title: 'Roots of unity balance out',
        steps: ['Load z³ − 1.', 'Look at the gold Vieta chain for k = 1 and then k = 2.'],
        setup: () => {
          applyPolyPreset(POLY_PRESETS[3]);
          set({ vietaK: 1 });
          applyPreset(POLY_CAMERA[1]);
        },
        observe: 'The three root vectors form a closed triangle when added — e₁ = 0, and e₂ = 0 too. Only the product e₃ = 1 is non-zero.',
        explain: <>z³ − 1 has a₂ = a₁ = 0, so <Tex tex="e_1 = -a_2/a_3 = 0" /> and <Tex tex="e_2 = a_1/a_3 = 0" />, while <Tex tex="e_3 = -a_0/a_3 = 1" />.</>,
      },
      {
        id: 'poly-lead',
        title: 'Non-monic polynomials',
        steps: ['Load 2z³ − 2z.', 'Compare the sum and product of roots with a₂/a₃ and a₀/a₃.'],
        setup: () => applyPolyPreset(POLY_PRESETS[6]),
        observe: 'Roots are −1, 0, 1 even though every coefficient doubled; Vieta still holds because it divides by aₙ.',
        explain: 'Scaling P by a constant multiplies all coefficients but leaves the roots — and the ratios aₖ/aₙ — unchanged.',
      },
    ],
    explanation: <p>Expanding <Tex tex="a_n(z-r_1)\cdots(z-r_n)" /> collects, for each power of z, the sum of all products of the roots taken k at a time — with alternating signs. That is all Vieta's formulas are, and the table on the right checks them numerically for the current roots.</p>,
    limitations: (
      <ul>
        <li>Degree is limited to 1–{MAX_DEGREE}. Roots are kept inside the visible domain while dragging.</li>
        <li>Roots are considered equal (multiplicity) when they agree within {ROOT_TOL.toExponential(0)} relative; “real” means |Im| ≤ 1e−6.</li>
        <li>In coefficient mode roots are numerical approximations; repeated roots converge more slowly and are typically accurate to ~1e−6–1e−8.</li>
        <li>Surface heights are visually scaled (see the legend); log mode shows log(1+|P|), clip mode caps |P| at the chosen value.</li>
      </ul>
    ),
  };

  // ----- right panel -----
  const measurements = (
    <>
      {model.error && <Callout tone="error" title="Invalid polynomial">{model.error}</Callout>}
      {model.solver && (
        <Callout tone={model.solver.converged ? 'info' : 'warn'} title="Roots computed numerically">
          Durand–Kerner + Newton · {model.solver.iterations} iterations · max |P(rⱼ)| = {model.solver.residual.toExponential(2)}
          {!model.solver.converged && ' · did not fully converge'}
        </Callout>
      )}
      <div className="readout">
        <div className="readout__head"><h4>Polynomial</h4></div>
        <div className="tex-scroll"><Tex tex={`P(z) = ${factoredTex(roots, lead, 'z', 3)}`} block /></div>
        <div className="tex-scroll"><Tex tex={`= ${polynomialTex(coeffs, 'z', 4)}`} block /></div>
        <div className="dim" style={{ fontSize: 12 }}>{realCoeffs ? 'All coefficients are real.' : 'Some coefficients are non-real (roots need not come in conjugate pairs).'}</div>
      </div>
      <div className="readout">
        <div className="readout__head"><h4>Roots</h4></div>
        <table className="table" data-testid="root-table">
          <thead><tr><th>root</th><th>value</th><th>type</th><th>mult.</th><th>|P(r)|</th></tr></thead>
          <tbody>
            {roots.map((r, i) => {
              const g = groups.find((gr) => gr.indices.includes(i));
              const real = isReal(r, 1e-6);
              return (
                <tr key={i} className={sel === i ? 'is-active' : ''} onClick={() => setSelected(i)}>
                  <td style={{ color: uiColor(real ? POLY_COLORS.real : POLY_COLORS.complex) }}>r{sub(i + 1)}</td>
                  <td className="mono">{cplxText(r, 4)}</td>
                  <td>{real ? 'real' : 'complex'}</td>
                  <td>{g?.multiplicity ?? 1}</td>
                  <td className="mono">{abs(evaluate(coeffs, r)).toExponential(1)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="readout">
        <div className="readout__head"><h4>Coefficients (aₖ multiplies zᵏ)</h4></div>
        <table className="table" data-testid="coeff-table">
          <tbody>
            {coeffs.map((_, i) => coeffs.length - 1 - i).map((kk) => (
              <tr key={kk}><td>a{sub(kk)}</td><td className="mono">{cplxText(coeffs[kk], 5)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="readout" data-testid="vieta">
        <div className="readout__head"><h4>Vieta check · e{sub(k)} ({KIND_TEX[k === deg ? 5 : k] ?? `${k}-fold products`})</h4></div>
        <Tex block tex={`e_{${k}} = (-1)^{${k}}\\frac{a_{${deg - k}}}{a_{${deg}}}`} />
        <dl>
          <div className="readout__row tone-accent"><dt>from roots</dt><dd className="mono">{cplxText(vk.fromRoots, 6)}</dd></div>
          <div className="readout__row"><dt style={{ color: uiColor(POLY_COLORS.expected) }}>from coefficients</dt><dd className="mono">{cplxText(vk.fromCoefficients, 6)}</dd></div>
          <div className={`readout__row ${vk.error < 1e-9 * Math.max(1, abs(vk.fromRoots)) ? 'tone-ok' : 'tone-warn'}`}><dt>|difference|</dt><dd className="mono">{vk.error.toExponential(2)}</dd></div>
        </dl>
        <table className="table" style={{ marginTop: 6 }}>
          <thead><tr><th>k</th><th>eₖ</th><th>error</th></tr></thead>
          <tbody>
            {vieta.map((r) => (
              <tr key={r.k} className={r.k === k ? 'is-active' : ''} onClick={() => set({ vietaK: r.k })} style={{ cursor: 'pointer' }}>
                <td>{r.k}</td><td className="mono">{cplxText(r.fromRoots, 4)}</td><td className="mono">{r.error.toExponential(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {surface && (
        <div className="readout">
          <div className="readout__head"><h4>Magnitude surface</h4></div>
          <dl>
            <div className="readout__row"><dt>max |P| on domain</dt><dd className="mono">{fmt(surface.rawMax, 4)}</dd></div>
            <div className="readout__row"><dt>grid</dt><dd className="mono">{surface.res} × {surface.res}</dd></div>
            <div className="readout__row"><dt>vertical scale</dt><dd className="mono">×{fmt(surface.scale, 3)}</dd></div>
          </dl>
        </div>
      )}
    </>
  );

  // ----- left controls -----
  const controls = (
    <>
      <Section title="Polynomial">
        <Segmented label="Degree" value={String(deg) as '1'} options={[1, 2, 3, 4, 5].map((d) => ({ value: String(d) as '1', label: String(d) }))} onChange={(d) => setDegree(Number(d))} />
        <Segmented
          label="Edit"
          value={v.mode}
          options={[{ value: 'roots', label: 'Roots (exact)' }, { value: 'coeffs', label: 'Coefficients (numeric)' }]}
          onChange={switchMode}
          tip="Roots mode builds the coefficients by exact complex multiplication. Coefficient mode solves for the roots numerically."
        />
        <div className="control">
          <div className="control__label">Presets</div>
          <div className="expr__examples">
            {POLY_PRESETS.map((p) => (
              <button key={p.id} className="chip" onClick={() => applyPolyPreset(p)} data-testid={`poly-preset-${p.id}`}>{p.label}</button>
            ))}
          </div>
        </div>
      </Section>
      {v.mode === 'roots' ? (
        <Section title="Roots">
          {v.roots.slice(0, deg).map((r, i) => (
            <div key={i} className={`root-row ${sel === i ? 'is-active' : ''}`} onFocus={() => setSelected(i)}>
              <span className="root-row__name" style={{ color: uiColor(isReal(r, 1e-6) ? POLY_COLORS.real : POLY_COLORS.complex) }}>r{sub(i + 1)}</span>
              <NumberField ariaLabel={`Real part of root ${i + 1}`} value={r.re} step={0.05} min={-D} max={D} onChange={(re) => editRoot(i, { re, im: r.im })} />
              <span className="unit">+</span>
              <NumberField ariaLabel={`Imaginary part of root ${i + 1}`} value={r.im} step={0.05} min={-D} max={D} onChange={(im) => editRoot(i, { re: r.re, im })} />
              <span className="unit">i</span>
            </div>
          ))}
          <div className="root-row">
            <span className="root-row__name">a{sub(deg)}</span>
            <NumberField ariaLabel="Real part of leading coefficient" value={v.leadRe} step={0.1} min={-10} max={10} onChange={(leadRe) => set({ leadRe })} />
            <span className="unit">+</span>
            <NumberField ariaLabel="Imaginary part of leading coefficient" value={v.leadIm} step={0.1} min={-10} max={10} onChange={(leadIm) => set({ leadIm })} />
            <span className="unit">i</span>
          </div>
          <Toggle label="Snap to 0.25 grid" checked={v.snap} onChange={(snapV) => set({ snap: snapV })} />
          <Toggle label="Lock conjugate pairs" checked={v.lockConj} onChange={(lockConj) => set({ lockConj })} tip="Dragging a non-real root moves its mirror image so the coefficients stay real" />
        </Section>
      ) : (
        <Section title="Coefficients">
          {Array.from({ length: deg + 1 }, (_, i) => deg - i).map((kk) => (
            <div key={kk} className="root-row">
              <span className="root-row__name">a{sub(kk)}</span>
              <NumberField ariaLabel={`Real part of a${kk}`} value={v.coeffs[kk].re} step={0.1} min={-1e4} max={1e4} onChange={(re) => { const n = [...v.coeffs]; n[kk] = { re, im: n[kk].im }; set({ coeffs: n }); }} />
              <span className="unit">+</span>
              <NumberField ariaLabel={`Imaginary part of a${kk}`} value={v.coeffs[kk].im} step={0.1} min={-1e4} max={1e4} onChange={(im) => { const n = [...v.coeffs]; n[kk] = { re: n[kk].re, im }; set({ coeffs: n }); }} />
              <span className="unit">i</span>
            </div>
          ))}
          <p className="dim" style={{ fontSize: 12 }}>Roots are found numerically. Switch back to roots mode to drag them.</p>
        </Section>
      )}
      <Section title="Vieta's formulas">
        <Segmented label={<>Show e<sub>k</sub> for k =</>} value={String(k) as '1'} options={Array.from({ length: deg }, (_, i) => ({ value: String(i + 1) as '1', label: String(i + 1) }))} onChange={(x) => set({ vietaK: Number(x) })} />
        <Toggle label={<span><i className="swatch" style={{ background: POLY_COLORS.sum }} />Products added head-to-tail</span>} checked={v.vietaSum} onChange={(vietaSum) => set({ vietaSum })} />
        <Toggle label={<span><i className="swatch" style={{ background: POLY_COLORS.centroid }} />Centroid of roots</span>} checked={v.centroid} onChange={(centroid) => set({ centroid })} />
      </Section>
      <Section title="Magnitude |P(x + iy)|">
        <Segmented value={v.surface} options={[{ value: 'surface', label: '3D surface' }, { value: 'heatmap', label: 'Heatmap' }, { value: 'off', label: 'Off' }]} onChange={(surfaceV) => set({ surface: surfaceV })} />
        <Segmented label="Height" value={v.height} options={[{ value: 'log', label: 'log(1+|P|)' }, { value: 'linear', label: '|P|' }, { value: 'clip', label: 'clip' }]} onChange={(height) => set({ height })} tip="Linear heights grow like |z|ⁿ; log and clip keep the surface readable" />
        {v.height === 'clip' && <Slider label="Clip at" value={v.clipMax} min={0.5} max={50} step={0.5} onChange={(clipMax) => set({ clipMax })} defaultValue={6} />}
        <Slider label="Domain ±" value={v.domain} min={1} max={6} step={0.25} onChange={(domain) => set({ domain })} defaultValue={2.5} tip="Half-width of the square region of the complex plane" />
        <Slider label="Resolution" value={v.res} min={24} max={160} step={8} onChange={(r) => set({ res: r })} defaultValue={96} format={(x) => `${x}²`} />
        <Toggle label="Wire grid" checked={v.wire} onChange={(wire) => set({ wire })} />
      </Section>
      <Section title="Display">
        <Toggle label="Root vectors" checked={v.vectors} onChange={(vectors) => set({ vectors })} />
        <Toggle label="Labels" checked={v.labels} onChange={(labels) => set({ labels })} />
        <Toggle label="Conjugate connectors" checked={v.conjugates} onChange={(conjugates) => set({ conjugates })} />
      </Section>
    </>
  );

  const legend = surface && (
    <div className="legend">
      <div>{v.height === 'log' ? 'log(1+|P|)' : v.height === 'clip' ? `min(|P|, ${v.clipMax})` : '|P|'}</div>
      <div className="legend__bar" style={{ background: gradientCss('viridis') }} />
      <div className="legend__row"><span>0</span><span>{fmt(surface.tMax, 3)}</span></div>
      {v.surface === 'surface' && <div className="dim">height ×{fmt(surface.scale, 3)}</div>}
      <div className="legend__item"><i style={{ background: POLY_COLORS.real }} />real root ●</div>
      <div className="legend__item"><i style={{ background: POLY_COLORS.complex }} />non-real root ◆</div>
    </div>
  );

  const stage = (
    <Viewport
      mapping="z-up"
      bounds={bounds}
      presets={POLY_CAMERA}
      axes={axes}
      ariaLabel={`Complex plane with ${deg} roots: ${roots.map((r) => cplxText(r, 2)).join(', ')}`}
      gizmoLabels={{ x: 'Re', y: 'Im', z: 'h' }}
      overlay={
        <>
          {legend}
          {hover && hoverP && (
            <div className="hover-tip" style={{ left: hover.x + 14, top: hover.y + 14 }}>
              <div>z = {cplxText(hover.z, 3)}</div>
              <div>P(z) = {cplxText(hoverP, 3)}</div>
              <div>|P(z)| = {fmt(abs(hoverP), 4)}</div>
            </div>
          )}
        </>
      }
      onPointerMissed={() => setSelected(null)}
    >
      <PolynomialScene
        roots={roots}
        coeffs={coeffs}
        D={D}
        surface={surface}
        surfaceMode={v.surface}
        wire={v.wire}
        show={{ vectors: v.vectors, labels: v.labels, conjugates: v.conjugates, vietaSum: v.vietaSum, centroid: v.centroid }}
        pairs={pairs}
        vietaK={k}
        expected={vk.fromCoefficients}
        draggable={v.mode === 'roots'}
        selected={sel}
        onSelect={setSelected}
        onDrag={editRoot}
        onHover={(z, s) => setHover(z && s ? { z, ...s } : null)}
      />
    </Viewport>
  );

  return (
    <ModuleLayout
      id="polynomial"
      title="Polynomial Roots"
      subtitle="Drag roots in the complex plane; coefficients, Vieta sums and |P(z)| follow."
      equation={{ tex: `P(z) = ${polynomialTex(coeffs, 'z', 3)}`, plain: `P(z) = ${coeffs.map((a, i) => `(${fmtPlain(a.re, 6)}${a.im ? `${a.im < 0 ? '-' : '+'}${fmtPlain(Math.abs(a.im), 6)}i` : ''})*z^${i}`).reverse().join(' + ')}` }}
      assumptions={['Re z → x', 'Im z → y', `degree ${deg}`, v.mode === 'roots' ? 'exact expansion' : 'numerical roots', realCoeffs ? 'real coefficients' : 'complex coefficients']}
      controls={
        <>
          {model.error && <Callout tone="error">{model.error}</Callout>}
          {controls}
        </>
      }
      stage={stage}
      presets={POLY_CAMERA}
      measurements={measurements}
      learn={<LearningPanel content={learn} />}
      onReset={() => {
        polyParams.reset();
        setSelected(null);
        useCameraStore.getState().requestReset();
      }}
      exportCsv={() => ({
        filename: 'polynomial.csv',
        header: ['kind', 'index', 're', 'im'],
        rows: [...roots.map((r, i) => ['root', i + 1, r.re, r.im]), ...coeffs.map((a, i) => ['coefficient', i, a.re, a.im]), ...vieta.map((x) => [`e_${x.k}`, x.k, x.fromRoots.re, x.fromRoots.im])],
        notes: [`P(z) = ${polynomialTex(coeffs, 'z', 6)}`, `mode=${v.mode}`],
      })}
    />
  );
}

export { texComplex };
