/** Semantic colour system shared by every scene (X red, Y green, Z blue convention). */
export const AXIS_COLORS = { x: '#F26B6B', y: '#4FD69C', z: '#5B9BFF' } as const;

export const SEMANTIC = {
  primary: '#00D5E8', // main curve / surface highlight (cyan)
  secondary: '#E879F9', // derived / projected quantity (magenta)
  accent: '#FFD166', // moving point, selection (gold)
  positive: '#55D6A5',
  warning: '#F5B84B',
  error: '#F07178',
  muted: '#7D8899',
  text: '#F3F6FA',
  textDim: '#A8B2C1',
  grid: '#8FA3BF',
} as const;
