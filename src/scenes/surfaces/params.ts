import { bool, defineParams, enumOf, num, str } from '../../store/params';

export const SURFACE_PRESETS = [
  { id: 'paraboloid', label: 'x² + y²', expr: 'x^2 + y^2', note: 'Bowl: single minimum at the origin' },
  { id: 'saddle', label: 'x² − y²', expr: 'x^2 - y^2', note: 'Saddle: gradient zero at the origin but neither max nor min' },
  { id: 'waves', label: 'sin x · cos y', expr: 'sin(x) * cos(y)', note: 'Egg-crate of alternating maxima and minima' },
  { id: 'gauss', label: 'e^{−(x²+y²)}', expr: 'exp(-(x^2 + y^2))', note: 'Gaussian bump' },
  { id: 'cone', label: '√(x² + y²)', expr: 'sqrt(x^2 + y^2)', note: 'Cone: continuous, but not differentiable at the origin' },
  { id: 'ripple', label: 'sin(r)/r', expr: 'sin(sqrt(x^2 + y^2)) / sqrt(x^2 + y^2)', note: 'Removable singularity at r = 0 (sampled as undefined there)' },
  { id: 'log', label: 'log(x·y)', expr: 'log(x * y)', note: 'Undefined where x·y ≤ 0 — shown as gaps' },
] as const;

export const surfParams = defineParams({
  expr: str('sin(x) * cos(y)', 300),
  xMin: num(-3, -20, 20, 0.5),
  xMax: num(3, -20, 20, 0.5),
  yMin: num(-3, -20, 20, 0.5),
  yMax: num(3, -20, 20, 0.5),
  res: num(80, 12, 200, 4, true),
  zScale: num(1, 0.1, 4, 0.05),
  zLimit: num(10, 0.5, 100, 0.5),
  solid: bool(true),
  wire: bool(true),
  colorBy: enumOf(['height', 'slope', 'solid'] as const, 'height'),
  contours: num(10, 0, 30, 1, true),
  contourOn: enumOf(['surface', 'floor', 'both'] as const, 'both'),
  px: num(1, -20, 20, 0.01),
  py: num(0.5, -20, 20, 0.01),
  probe: bool(true),
  gradient: bool(true),
  crossX: bool(true),
  crossY: bool(false),
});
