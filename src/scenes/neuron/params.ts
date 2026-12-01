import { defineParams, num } from '../../store/params';
import { createClock } from '../../store/clock';
import { NEURON } from '../../math/neuron';

export const neuronParams = defineParams({
  excitation: num(2.4, 0, 4, 0.1),
  inhibition: num(0, 0, 3, 0.1),
  synapticStrength: num(1, 0, 2, 0.1),
});
export const neuronClock = createClock({ min: 0, max: NEURON.duration, speed: 30, initial: 0, loop: false });
