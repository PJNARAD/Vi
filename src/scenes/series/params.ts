import { bool, defineParams, enumOf, num } from '../../store/params';
import { createClock } from '../../store/clock';

export const TAYLOR_MAX = 20;
export const FOURIER_MAX = 40;

export const seriesParams = defineParams({
  tab: enumOf(['taylor', 'fourier'] as const, 'fourier'),
  fn: enumOf(['exp', 'sin', 'cos', 'ln1p', 'geometric'] as const, 'sin'),
  center: num(0, -2, 2, 0.05),
  n: num(5, 0, TAYLOR_MAX, 1, true),
  wave: enumOf(['square', 'sawtooth', 'triangle', 'sine'] as const, 'square'),
  N: num(7, 0, FOURIER_MAX, 1, true),
  coeffs: enumOf(['exact', 'numeric'] as const, 'exact'),
  probe: num(1, -10, 10, 0.01),
  layout: enumOf(['slices', 'flat'] as const, 'slices'),
  spacing: num(0.7, 0.2, 2, 0.05),
  components: bool(true),
  sum: bool(true),
  target: bool(true),
  error: bool(false),
  spectrum: bool(true),
});

/** The clock's time is the (fractional) number of terms — playing it animates the accumulation. */
export const taylorClock = createClock({ min: 0, max: TAYLOR_MAX, speed: 1, loop: false, initial: 5 });
export const fourierClock = createClock({ min: 0, max: FOURIER_MAX, speed: 2, loop: false, initial: 7 });
