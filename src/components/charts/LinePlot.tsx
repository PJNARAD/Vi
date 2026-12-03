import { useMemo } from 'react';
import { useSettingsStore } from '../../store/useSettingsStore';
import { colorOnWhite } from '../../utils/contrast';

export interface Series {
  points: Array<[number, number]>;
  color: string;
  label: string;
  width?: number;
  dashed?: boolean;
  /** break the path where |Δy| exceeds this (discontinuities) */
  breakJump?: number;
}

export interface Band {
  from: number;
  to: number;
  color: string;
  label?: string;
}

export interface LinePlotProps {
  series: Series[];
  xRange: [number, number];
  yRange?: [number, number];
  height?: number;
  xLabel?: string;
  yLabel?: string;
  bands?: Band[];
  vlines?: Array<{ x: number; color: string; label?: string }>;
  title: string;
  logY?: boolean;
}

const W = 320;

function niceTicks(lo: number, hi: number, n = 4): number[] {
  const span = hi - lo;
  if (!(span > 0)) return [lo];
  const raw = span / n;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(Math.abs(v) < step * 1e-6 ? 0 : v);
  return out;
}

const fmtTick = (v: number) => {
  const a = Math.abs(v);
  if (a !== 0 && (a >= 1e4 || a < 1e-2)) return v.toExponential(0).replace('-', '−');
  return Number(v.toPrecision(3)).toString().replace('-', '−');
};

/** Lightweight, accessible SVG line chart for 2D companion plots. */
export function LinePlot({ series, xRange, yRange, height = 150, xLabel, yLabel, bands, vlines, title, logY }: LinePlotProps) {
  const light = useSettingsStore(s => s.appearance === 'white');
  const plotColor = (color: string) => light ? colorOnWhite(color) : color;
  const pad = { l: 38, r: 8, t: 8, b: 22 };
  const H = height;
  const yr = useMemo<[number, number]>(() => {
    if (yRange) return yRange;
    let lo = Infinity;
    let hi = -Infinity;
    for (const s of series)
      for (const [, y] of s.points) {
        const v = logY ? Math.log10(Math.max(y, 1e-16)) : y;
        if (Number.isFinite(v)) {
          lo = Math.min(lo, v);
          hi = Math.max(hi, v);
        }
      }
    if (!Number.isFinite(lo)) return [0, 1];
    if (hi - lo < 1e-9) return [lo - 1, hi + 1];
    const m = (hi - lo) * 0.08;
    return [lo - m, hi + m];
  }, [series, yRange, logY]);
  const sx = (x: number) => pad.l + ((x - xRange[0]) / (xRange[1] - xRange[0])) * (W - pad.l - pad.r);
  const sy = (y: number) => {
    const v = logY ? Math.log10(Math.max(y, 1e-16)) : y;
    const c = Math.min(yr[1], Math.max(yr[0], v));
    return pad.t + (1 - (c - yr[0]) / (yr[1] - yr[0])) * (H - pad.t - pad.b);
  };
  const paths = series.map((s) => {
    let d = '';
    let pen = false;
    let prevY = NaN;
    for (const [x, y] of s.points) {
      const v = logY ? Math.log10(Math.max(y, 1e-16)) : y;
      const ok = Number.isFinite(x) && Number.isFinite(v);
      const jump = s.breakJump !== undefined && Number.isFinite(prevY) && Math.abs(y - prevY) > s.breakJump;
      if (!ok || jump) pen = false;
      if (ok) {
        d += `${pen ? 'L' : 'M'}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`;
        pen = true;
      }
      prevY = y;
    }
    return d;
  });
  const xt = niceTicks(xRange[0], xRange[1], 5);
  const yt = niceTicks(yr[0], yr[1], 4);
  return (
    <figure className="plot">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title}>
        <title>{title}</title>
        <rect x={pad.l} y={pad.t} width={W - pad.l - pad.r} height={H - pad.t - pad.b} fill="rgba(255,255,255,0.02)" />
        {bands?.map((b, i) => (
          <rect key={i} x={sx(Math.max(b.from, xRange[0]))} y={pad.t} width={Math.max(0, sx(Math.min(b.to, xRange[1])) - sx(Math.max(b.from, xRange[0])))} height={H - pad.t - pad.b} fill={plotColor(b.color)} fillOpacity={0.14} />
        ))}
        {yt.map((v) => (
          <g key={`y${v}`}>
            <line x1={pad.l} x2={W - pad.r} y1={sy(logY ? Math.pow(10, v) : v)} y2={sy(logY ? Math.pow(10, v) : v)} stroke="var(--border)" />
            <text x={pad.l - 4} y={sy(logY ? Math.pow(10, v) : v) + 3} textAnchor="end" className="plot__tick">
              {logY ? `1e${v.toFixed(0)}` : fmtTick(v)}
            </text>
          </g>
        ))}
        {xt.map((v) => (
          <g key={`x${v}`}>
            <line y1={pad.t} y2={H - pad.b} x1={sx(v)} x2={sx(v)} stroke="var(--border)" />
            <text x={sx(v)} y={H - pad.b + 12} textAnchor="middle" className="plot__tick">
              {fmtTick(v)}
            </text>
          </g>
        ))}
        {!logY && yr[0] < 0 && yr[1] > 0 && <line x1={pad.l} x2={W - pad.r} y1={sy(0)} y2={sy(0)} stroke="var(--border-strong)" />}
        {vlines?.map((l, i) => <line key={i} x1={sx(l.x)} x2={sx(l.x)} y1={pad.t} y2={H - pad.b} stroke={plotColor(l.color)} strokeDasharray="3 3" />)}
        {paths.map((d, i) => (
          <path key={i} d={d} fill="none" stroke={plotColor(series[i].color)} strokeWidth={series[i].width ?? 1.6} strokeDasharray={series[i].dashed ? '4 3' : undefined} strokeLinejoin="round" />
        ))}
        {xLabel && (
          <text x={W - pad.r} y={H - 2} textAnchor="end" className="plot__axis">
            {xLabel}
          </text>
        )}
        {yLabel && (
          <text x={4} y={pad.t + 2} className="plot__axis" dominantBaseline="hanging">
            {yLabel}
          </text>
        )}
      </svg>
      <figcaption className="plot__legend">
        {series.map((s) => (
          <span key={s.label}>
            <i style={{ background: plotColor(s.color) }} />
            {s.label}
          </span>
        ))}
        {bands?.filter((b) => b.label).map((b) => (
          <span key={b.label}>
            <i style={{ background: plotColor(b.color) }} />
            {b.label}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}

export function BarChart({ values, labels, color, title, height = 110, highlightUpTo }: { values: number[]; labels: string[]; color: string; title: string; height?: number; highlightUpTo?: number }) {
  const light = useSettingsStore(s => s.appearance === 'white');
  const displayColor = light ? colorOnWhite(color) : color;
  const max = Math.max(...values.map(Math.abs), 1e-12);
  const W2 = 320;
  const pad = { l: 8, r: 8, t: 6, b: 18 };
  const bw = (W2 - pad.l - pad.r) / Math.max(1, values.length);
  return (
    <figure className="plot">
      <svg viewBox={`0 0 ${W2} ${height}`} role="img" aria-label={title}>
        <title>{title}</title>
        {values.map((v, i) => {
          const h = (Math.abs(v) / max) * (height - pad.t - pad.b);
          const active = highlightUpTo === undefined || i <= highlightUpTo;
          return (
            <g key={i}>
              <rect x={pad.l + i * bw + bw * 0.15} y={height - pad.b - h} width={bw * 0.7} height={h} fill={displayColor} opacity={active ? 0.9 : 0.25} rx={1.5} />
              {(values.length <= 16 || i % Math.ceil(values.length / 16) === 0) && (
                <text x={pad.l + i * bw + bw / 2} y={height - 5} textAnchor="middle" className="plot__tick">
                  {labels[i]}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
