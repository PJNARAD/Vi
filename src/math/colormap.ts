/** Perceptually ordered colour maps (piecewise-linear approximations). Inputs in [0, 1]. */
type Stop = [number, number, number, number];

const VIRIDIS: Stop[] = [
  [0.0, 0.267, 0.005, 0.329],
  [0.13, 0.283, 0.141, 0.458],
  [0.25, 0.254, 0.265, 0.53],
  [0.38, 0.207, 0.372, 0.553],
  [0.5, 0.164, 0.471, 0.558],
  [0.63, 0.128, 0.567, 0.551],
  [0.75, 0.135, 0.659, 0.518],
  [0.88, 0.478, 0.821, 0.318],
  [1.0, 0.993, 0.906, 0.144],
];

/** Cyan → deep blue → magenta → gold, matched to the UI accents. */
const AURORA: Stop[] = [
  [0.0, 0.02, 0.18, 0.32],
  [0.25, 0.0, 0.55, 0.7],
  [0.5, 0.2, 0.75, 0.75],
  [0.75, 0.85, 0.5, 0.9],
  [1.0, 1.0, 0.82, 0.4],
];

export type ColormapId = 'viridis' | 'aurora';
const MAPS: Record<ColormapId, Stop[]> = { viridis: VIRIDIS, aurora: AURORA };

export function colormap(t: number, id: ColormapId = 'viridis', out: [number, number, number] = [0, 0, 0]): [number, number, number] {
  const stops = MAPS[id];
  const v = Number.isFinite(t) ? Math.min(1, Math.max(0, t)) : 0;
  for (let i = 1; i < stops.length; i++) {
    if (v <= stops[i][0]) {
      const a = stops[i - 1];
      const b = stops[i];
      const f = (v - a[0]) / (b[0] - a[0]);
      out[0] = a[1] + (b[1] - a[1]) * f;
      out[1] = a[2] + (b[2] - a[2]) * f;
      out[2] = a[3] + (b[3] - a[3]) * f;
      return out;
    }
  }
  const last = stops[stops.length - 1];
  out[0] = last[1];
  out[1] = last[2];
  out[2] = last[3];
  return out;
}

export function colormapCss(t: number, id: ColormapId = 'viridis'): string {
  const [r, g, b] = colormap(t, id);
  return `rgb(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)})`;
}

export function gradientCss(id: ColormapId = 'viridis', direction = 'to right'): string {
  const stops = Array.from({ length: 9 }, (_, i) => `${colormapCss(i / 8, id)} ${(i / 8) * 100}%`);
  return `linear-gradient(${direction}, ${stops.join(', ')})`;
}
