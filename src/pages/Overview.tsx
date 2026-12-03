import { useEffect } from 'react';
import { Onboarding } from '../components/discovery/Onboarding';
import { ArrowRight, BookOpen, Brain, Cpu, MousePointer2, Share2 } from 'lucide-react';
import { MODULES, NAV_ORDER } from '../app/modules';
import { type ModuleId, useRoute } from '../app/routes';
import { useRuntimeStore } from '../store/useRuntimeStore';
import { runCapabilityCheck } from '../scenes/shared/renderer';
import { FOURIER_PRESETS, fourierPartialSum } from '../math/fourier';

const SQUARE9 = FOURIER_PRESETS.square.exact(9);
import { Tex } from '../components/equations/Tex';

const C = { cyan: 'var(--cyan)', magenta: 'var(--magenta)', gold: 'var(--gold)', green: 'var(--green)', dim: 'var(--border-strong)', x: 'var(--x)', y: 'var(--y)', z: 'var(--z)' };

const path = (pts: [number, number][]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
const sample = (n: number, f: (s: number) => [number, number]) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));

/** Small diagrams computed from the same formulas the explorers use (no bitmaps). */
function Art({ id }: { id: ModuleId }) {
  const W = 260, H = 86;
  let body: React.ReactNode = null;
  switch (id) {
    case 'waveform':
      body = (
        <>
          <path d={`M10 ${H / 2}H${W - 10}`} stroke={C.dim} />
          <path d={path(sample(160, (s) => [10 + s * (W - 20), H / 2 - 30 * Math.sin(s * 4 * Math.PI)]))} stroke={C.cyan} fill="none" strokeWidth={2} />
          <path d={path(sample(160, (s) => [10 + s * (W - 20), H / 2 - 30 * Math.cos(s * 4 * Math.PI)]))} stroke={C.magenta} fill="none" strokeWidth={2} opacity={0.85} />
        </>
      );
      break;
    case 'polynomial': {
      const cx = W / 2, cy = H / 2, r = 30;
      body = (
        <>
          <path d={`M${cx - 70} ${cy}H${cx + 70}M${cx} 6V${H - 6}`} stroke={C.dim} />
          <circle cx={cx} cy={cy} r={r} fill="none" stroke={C.dim} strokeDasharray="3 3" />
          {[0, 1, 2].map((k) => {
            const a = (2 * Math.PI * k) / 3;
            const x = cx + r * Math.cos(a), y = cy - r * Math.sin(a);
            return (
              <g key={k}>
                <path d={`M${cx} ${cy}L${x} ${y}`} stroke={k ? C.magenta : C.cyan} strokeWidth={1.5} />
                <circle cx={x} cy={y} r={5} fill={k ? C.magenta : C.cyan} />
              </g>
            );
          })}
          <path d={`M${cx + r * Math.cos(2.094)} ${cy - r * Math.sin(2.094)}L${cx + r * Math.cos(4.189)} ${cy - r * Math.sin(4.189)}`} stroke={C.gold} strokeDasharray="2 3" />
        </>
      );
      break;
    }
    case 'planetary':
      body = (
        <>
          <path d={path(sample(300, (s) => { const t = s * 6 * Math.PI; return [14 + s * (W - 28) + 18 * Math.cos(t) * 0.5, H / 2 - 26 * Math.sin(t)]; }))} stroke={C.cyan} fill="none" strokeWidth={1.8} />
          <path d={`M10 ${H / 2}H${W - 10}`} stroke={C.gold} strokeDasharray="4 4" opacity={0.6} />
          <circle cx={W - 26} cy={H / 2} r={6} fill={C.gold} />
        </>
      );
      break;
    case 'series':
      body = (
        <>
          <path d={`M10 ${H / 2}H${W - 10}`} stroke={C.dim} />
          <path d={path(sample(400, (s) => [10 + s * (W - 20), H / 2 - 28 * FOURIER_PRESETS.square.f(s * 4 * Math.PI - Math.PI)]))} stroke={C.dim} fill="none" strokeWidth={1.5} />
          <path d={path(sample(400, (s) => [10 + s * (W - 20), H / 2 - 28 * fourierPartialSum(SQUARE9, s * 4 * Math.PI - Math.PI, 9)]))} stroke={C.gold} fill="none" strokeWidth={2} />
        </>
      );
      break;
    case 'surfaces':
      body = (
        <>
          {[0.3, 0.6, 0.9, 1.2, 1.5].map((c, i) => (
            <g key={c} stroke={i % 2 ? C.cyan : C.green} fill="none" opacity={0.85 - i * 0.1}>
              <path d={path(sample(80, (s) => { const u = (s - 0.5) * 2.4; const v = Math.sqrt(u * u + c); return [W / 2 + 34 * u, H / 2 - 18 * v]; }))} />
              <path d={path(sample(80, (s) => { const u = (s - 0.5) * 2.4; const v = Math.sqrt(u * u + c); return [W / 2 + 34 * u, H / 2 + 18 * v]; }))} />
              <path d={path(sample(80, (s) => { const u = (s - 0.5) * 1.8; const v = Math.sqrt(u * u + c); return [W / 2 + 34 * v, H / 2 - 18 * u]; }))} stroke={C.magenta} />
              <path d={path(sample(80, (s) => { const u = (s - 0.5) * 1.8; const v = Math.sqrt(u * u + c); return [W / 2 - 34 * v, H / 2 - 18 * u]; }))} stroke={C.magenta} />
            </g>
          ))}
        </>
      );
      break;
    case 'vectors': {
      const arrows: React.ReactNode[] = [];
      for (let i = -4; i <= 4; i++)
        for (let j = -2; j <= 2; j++) {
          const x = i * 0.5, y = j * 0.5;
          const fx = -y, fy = x;
          const m = Math.hypot(fx, fy) || 1;
          const px = W / 2 + i * 26, py = H / 2 - j * 15;
          const L = 9;
          arrows.push(<path key={`${i}${j}`} d={`M${px - (fx / m) * L * 0.5} ${py + (fy / m) * L * 0.5}L${px + (fx / m) * L * 0.5} ${py - (fy / m) * L * 0.5}`} stroke={m > 1.2 ? C.gold : C.cyan} strokeWidth={1.6} markerEnd="url(#ah)" opacity={0.4 + Math.min(m, 2) * 0.3} />);
        }
      body = (
        <>
          <defs>
            <marker id="ah" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="4" markerHeight="4" orient="auto">
              <path d="M0 0L6 3L0 6z" fill={C.cyan} />
            </marker>
          </defs>
          {arrows}
        </>
      );
      break;
    }
    case 'neuron':
      body = <><circle cx="85" cy="43" r="14" stroke={C.cyan} /><path d="M72 42L48 24M74 35L60 15M72 49L50 67M99 43H206M112 37v12M145 37v12M178 37v12M206 43l14 -10m-14 10 14 10" stroke={C.cyan} strokeWidth={2} /><circle cx="158" cy="43" r="4" fill={C.gold} /></>;
      break;
    case 'brain':
      body = <Brain x={100} y={13} width={60} height={60} color={C.cyan} strokeWidth={1} />;
      break;
    case 'parametric':
      body = <path d={path(sample(400, (s) => { const t = s * 2 * Math.PI; return [W / 2 + 90 * Math.sin(3 * t + Math.PI / 2), H / 2 - 32 * Math.sin(2 * t)]; }))} stroke={C.magenta} fill="none" strokeWidth={1.8} />;
      break;
    default:
      body = null;
  }
  return (
    <svg className="card__art" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" aria-hidden fill="none">
      {body}
    </svg>
  );
}

function HeroArt() {
  // The waveform explorer's model r(t) = (t, sin t, cos t) in an oblique view, with the end-on unit
  // circle on the left and the cosine shadow on the back wall (computed, not drawn by hand).
  const W = 640, H = 400;
  const proj = (x: number, y: number, z: number): [number, number] => [160 + x * 19 + y * 40, 230 - z * 70 - y * 34];
  const T = 6 * Math.PI;
  const t0 = 3.3 * Math.PI;
  // split the helix into front (y < 0) and back (y > 0) pieces for a depth cue
  const pieces: { pts: [number, number][]; back: boolean }[] = [];
  for (let i = 0; i <= 600; i++) {
    const t = (i / 600) * T;
    const back = Math.sin(t) > 0;
    const last = pieces[pieces.length - 1];
    const pt = proj(t, Math.sin(t), Math.cos(t));
    if (!last || last.back !== back) {
      if (last) last.pts.push(pt);
      pieces.push({ pts: [pt], back });
    } else last.pts.push(pt);
  }
  const wall = sample(300, (s) => { const t = s * T; return proj(t, 2.1, Math.cos(t)); });
  const cc: [number, number] = [68, 230];
  const R = 46;
  const circ = (t: number): [number, number] => [cc[0] + R * Math.sin(t), cc[1] - R * Math.cos(t)];
  const p = proj(t0, Math.sin(t0), Math.cos(t0));
  const axis0 = proj(t0, 0, 0);
  const q = circ(t0);
  const grid: React.ReactNode[] = [];
  for (let i = 0; i <= 19; i++) grid.push(<path key={`g${i}`} d={path([proj(i, 2.1, -1.4), proj(i, 2.1, 1.4)])} stroke="var(--border)" />);
  return (
    <svg className="overview-hero__art" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="A helix whose projections are sine and cosine waves" fill="none">
      {grid}
      <path d={path([proj(0, 2.1, -1.4), proj(T + 0.4, 2.1, -1.4), proj(T + 0.4, 2.1, 1.4), proj(0, 2.1, 1.4), proj(0, 2.1, -1.4)])} stroke="var(--border)" />
      <path d={path(wall)} stroke={C.magenta} strokeWidth={2} opacity={0.75} />
      <path d={path([proj(0, 0, 0), proj(T + 0.8, 0, 0)])} stroke={C.x} strokeWidth={1.4} opacity={0.75} />
      {pieces.map((pc, i) => (
        <path key={i} d={path(pc.pts)} stroke="var(--text)" strokeWidth={pc.back ? 1.6 : 2.8} opacity={pc.back ? 0.45 : 1} />
      ))}
      <path d={`M${axis0[0]} ${axis0[1]}L${p[0]} ${p[1]}`} stroke={C.gold} strokeWidth={2.2} />
      <path d={`M${p[0]} ${p[1]}L${proj(t0, 2.1, Math.cos(t0))[0]} ${proj(t0, 2.1, Math.cos(t0))[1]}`} stroke={C.magenta} strokeDasharray="3 4" opacity={0.8} />
      <circle cx={cc[0]} cy={cc[1]} r={R} stroke="var(--border-strong)" />
      <path d={`M${cc[0] - R - 8} ${cc[1]}H${cc[0] + R + 8}M${cc[0]} ${cc[1] - R - 8}V${cc[1] + R + 8}`} stroke="var(--border)" />
      <path d={`M${cc[0]} ${cc[1]}L${q[0]} ${q[1]}`} stroke={C.gold} strokeWidth={2} />
      <path d={`M${q[0]} ${q[1]}L${q[0]} ${cc[1]}`} stroke={C.cyan} strokeWidth={2} />
      <circle cx={q[0]} cy={q[1]} r={5} fill={C.gold} />
      <circle cx={p[0]} cy={p[1]} r={7} fill={C.gold} />
      <text x={proj(T + 0.9, 0, 0)[0]} y={proj(T + 0.9, 0, 0)[1] + 5} fill={C.x} fontSize={16} fontWeight={700}>t</text>
      <text x={cc[0] - 40} y={cc[1] + R + 30} fill="var(--text-2)" fontSize={13}>end view: e^(iθ)</text>
      <text x={proj(T * 0.55, 2.1, 1.4)[0]} y={proj(T * 0.55, 2.1, 1.4)[1] - 10} fill={C.magenta} fontSize={13}>cos t on the back wall</text>
    </svg>
  );
}

export default function Overview() {
  const go = useRoute((s) => s.go);
  const r = useRuntimeStore((s) => s.renderer);
  useEffect(() => {
    void runCapabilityCheck();
  }, []);
  const explorers = NAV_ORDER.filter((id) => MODULES[id].group === 'core' || MODULES[id].group === 'more');
  return (
    <div className="page">
      <div className="page__inner">
        <div className="overview-hero">
          <div>
            <div className="eyebrow">Interactive 3D mathematics</div>
            <h1>See the structure behind the formulas.</h1>
            <p className="lead">
              Vi brings together seven live mathematical explorers, a neuron model, and an anatomical brain atlas. In the math explorers, every curve, root and surface is computed from the equation on screen — move a slider and the geometry, equation and measured values update together. The brain explorer uses a referenced cortical-surface dataset.
            </p>
            <div style={{ margin: '14px 0', fontSize: 15 }}>
              <Tex tex="e^{i\theta} = \cos\theta + i\sin\theta" />
            </div>
            <div className="btn-row">
              <button className="btn btn--primary" onClick={() => go('waveform')} data-testid="start-waveform">
                Start with waveforms <ArrowRight size={15} aria-hidden />
              </button>
              <button className="btn" onClick={() => go('learn')}>
                <BookOpen size={15} aria-hidden /> Guided experiments
              </button>
            </div>
          </div>
          <HeroArt />
        </div>

        <Onboarding />
        <h2>Explorers</h2>
        <div className="cards">
          {explorers.map((id) => {
            const m = MODULES[id];
            const Icon = m.icon;
            return (
              <button key={id} className="card" onClick={() => go(id)} data-testid={`card-${id}`}>
                <Art id={id} />
                <h3>
                  <Icon size={16} aria-hidden /> {m.title}
                </h3>
                <p>{m.description}</p>
                <span className="card__cta">
                  Open explorer <ArrowRight size={12} aria-hidden style={{ verticalAlign: -1 }} />
                </span>
              </button>
            );
          })}
        </div>

        <h2>How each explorer works</h2>
        <div className="cycle" aria-label="Learning cycle">
          <span>Equation</span><i>→</i><span>Change a parameter</span><i>→</i><span>See the geometry</span><i>→</i><span>Read measured values</span><i>→</i><span>Explain why</span>
        </div>
        <div className="grid-2">
          <div className="settings-card">
            <h3 style={{ display: 'flex', gap: 8, alignItems: 'center' }}><MousePointer2 size={15} aria-hidden /> Layout &amp; camera</h3>
            <p className="dim" style={{ margin: 0, fontSize: 13 }}>
              Parameters on the left, the 3D view in the centre, measurements and the explanation on the right, camera and playback along the bottom. Drag to orbit, right-drag or two fingers to pan, scroll or pinch to zoom. Keys <span className="kbd">1</span>–<span className="kbd">4</span> jump to camera presets, <span className="kbd">Space</span> plays/pauses.
            </p>
          </div>
          <div className="settings-card">
            <h3>Axis conventions</h3>
            <p className="dim" style={{ margin: 0, fontSize: 13 }}>
              Axes are always colour-coded <b style={{ color: C.x }}>x</b>, <b style={{ color: C.y }}>y</b>, <b style={{ color: C.z }}>z</b>. Most explorers use a right-handed, z-up frame; the waveform explorer uses the time axis t as x. Each explorer lists its own assumptions under the equation.
            </p>
          </div>
          <div className="settings-card">
            <h3 style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Share2 size={15} aria-hidden /> Share &amp; export</h3>
            <p className="dim" style={{ margin: 0, fontSize: 13 }}>The address bar always encodes the current parameters and camera. Each explorer can export a PNG of the view, CSV of the computed data, and copy the equation as LaTeX or plain text.</p>
          </div>
          <div className="settings-card">
            <h3 style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Cpu size={15} aria-hidden /> Renderer</h3>
            <p className="dim" style={{ margin: 0, fontSize: 13 }} data-testid="overview-renderer">
              {!r.checked
                ? 'Checking graphics capabilities…'
                : r.webgpuAvailable
                  ? 'WebGPU is available in this browser; explorers try it first and fall back to WebGL2 if initialisation fails.'
                  : `WebGPU is not available here (${r.webgpuReason}); explorers render with WebGL2.`}{' '}
              <button className="linklike" onClick={() => go('settings')}>Rendering details</button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
