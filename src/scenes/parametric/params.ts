import { bool, defineParams, enumOf, num, str } from '../../store/params';
import { createClock } from '../../store/clock';

export const paraParams = defineParams({
  kind: enumOf(['curve', 'surface'] as const, 'curve'),
  curve: enumOf(['circle', 'helix', 'lissajous', 'trefoil', 'custom'] as const, 'helix'),
  surface: enumOf(['sphere', 'torus', 'mobius'] as const, 'torus'),
  a: num(1.5, 0, 6, 0.05),
  b: num(0.25, 0, 6, 0.01),
  tMin: num(-4 * Math.PI, -40, 40, 0.01),
  tMax: num(4 * Math.PI, -40, 40, 0.01),
  cx: str('cos(t)', 200),
  cy: str('sin(t)', 200),
  cz: str('t/(2*pi)', 200),
  v0: num(0, -10, 10, 0.01),
  res: num(72, 12, 160, 4, true),
  tangent: bool(true),
  normal: bool(true),
  frame: bool(true),
  wire: bool(true),
  trace: bool(true),
});

/** Curve parameter t (or surface u). Range is updated per preset. */
export const paraClock = createClock({ min: 0, max: 1, speed: 1, loop: true, initial: 0.3 });
