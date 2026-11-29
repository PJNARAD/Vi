import { bool, defineParams, enumOf, num, str } from '../../store/params';
import { createClock } from '../../store/clock';

export const vecParams = defineParams({
  preset: enumOf(['constant', 'radial', 'rotational', 'source', 'vortex', 'saddle', 'helical3d', 'radial3d', 'rotating', 'custom'] as const, 'rotational'),
  k: num(1, -3, 3, 0.05),
  fx: str('-y + 0.3*x', 200),
  fy: str('x', 200),
  fz: str('0', 200),
  extent: num(3, 1, 8, 0.5),
  density: num(13, 5, 25, 1, true),
  scaleMode: enumOf(['normalized', 'proportional'] as const, 'proportional'),
  arrows: bool(true),
  streamlines: bool(true),
  seeds: num(7, 2, 30, 1, true),
  particles: bool(true),
  nParticles: num(160, 0, 600, 10, true),
  trajectory: bool(true),
  x0: num(1.5, -8, 8, 0.05),
  y0: num(0, -8, 8, 0.05),
  z0: num(0, -8, 8, 0.05),
  duration: num(8, 0.5, 30, 0.5),
});

export const vecClock = createClock({ min: 0, max: 120, speed: 1, loop: true, initial: 0 });
