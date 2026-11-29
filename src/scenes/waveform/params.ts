import { defineParams, num, bool } from '../../store/params';
import { createClock } from '../../store/clock';

const PI = Math.PI;

export const waveParams = defineParams({
  A: num(1, 0.1, 3, 0.05),
  omega: num(1, 0.1, 4, 0.05),
  phi: num(0, -2 * PI, 2 * PI, PI / 48),
  tMin: num(0, -4 * PI, 0, PI / 8),
  tMax: num(4 * PI, PI / 2, 8 * PI, PI / 8),
  sine: bool(true),
  cosine: bool(true),
  circle: bool(true),
  radius: bool(true),
  tangent: bool(false),
  lines: bool(true),
  planes: bool(true),
});

export const waveClock = createClock({ min: 0, max: 4 * PI, speed: 1, loop: true, initial: PI / 3 });
