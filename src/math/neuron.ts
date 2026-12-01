/**
 * A deliberately simplified current-driven leaky integrate-and-fire neuron.
 * Units: ms, mV, nA and MΩ (1 nA × 1 MΩ = 1 mV).
 * Spikes are threshold events, not Hodgkin–Huxley action-potential waveforms.
 */
export const NEURON = {
  duration: 120, dt: 0.1, stimulusStart: 10, stimulusEnd: 90,
  rest: -65, threshold: -50, reset: -65, tau: 20, resistance: 10,
  refractory: 3, conductionDelay: 5, postRest: -70, synapticTau: 8, postStep: 5,
} as const;

export interface NeuronParameters { excitation: number; inhibition: number; synapticStrength: number }
export interface NeuronSample { time: number; voltage: number; postVoltage: number; current: number; refractory: boolean; spike: boolean }
export interface NeuronRun { samples: NeuronSample[]; spikes: number[]; arrivals: number[] }

/** Fixed-step exponential update of the passive membrane; reset and refractory are event rules. */
export function simulateNeuron(p: NeuronParameters): NeuronRun {
  const { duration, dt, stimulusStart, stimulusEnd, rest, threshold, reset, tau, resistance, refractory, conductionDelay, postRest, synapticTau, postStep } = NEURON;
  const excitation = Number.isFinite(p.excitation) ? Math.max(0, p.excitation) : 0;
  const inhibition = Number.isFinite(p.inhibition) ? Math.max(0, p.inhibition) : 0;
  const strength = Number.isFinite(p.synapticStrength) ? Math.max(0, p.synapticStrength) : 0;
  const count = Math.round(duration / dt);
  const decay = Math.exp(-dt / tau);
  let voltage: number = rest;
  let refractoryUntil = -Infinity;
  const spikes: number[] = [];
  const raw: Omit<NeuronSample, 'postVoltage'>[] = [];
  for (let i = 0; i <= count; i++) {
    const time = Number((i * dt).toFixed(3));
    const current = time >= stimulusStart && time < stimulusEnd ? excitation - inhibition : 0;
    let spike = false;
    if (i > 0) {
      const previousTime = time - dt;
      const previousCurrent = previousTime >= stimulusStart - 1e-8 && previousTime < stimulusEnd - 1e-8 ? excitation - inhibition : 0;
      if (previousTime < refractoryUntil - 1e-8) voltage = reset;
      else {
        const equilibrium = rest + resistance * previousCurrent;
        voltage = equilibrium + (voltage - equilibrium) * decay;
        if (voltage >= threshold) {
          voltage = threshold; // marker at threshold; the spike waveform itself is not simulated
          spike = true;
          spikes.push(time);
          refractoryUntil = time + refractory;
        }
      }
    }
    raw.push({ time, voltage, current, refractory: !spike && time < refractoryUntil - 1e-8, spike });
  }
  const arrivals = spikes.map(t => Number((t + conductionDelay).toFixed(3))).filter(t => t <= duration);
  const samples = raw.map(sample => ({
    ...sample,
    // Phenomenological excitatory postsynaptic response, not a conductance-based synapse.
    postVoltage: postRest + arrivals.reduce((sum, arrival) => sum + (sample.time >= arrival - 1e-8 ? postStep * strength * Math.exp(-(sample.time - arrival) / synapticTau) : 0), 0),
  }));
  return { samples, spikes, arrivals };
}

export function neuronSampleAt(run: NeuronRun, time: number): NeuronSample {
  const index = Math.max(0, Math.min(run.samples.length - 1, Math.round(time / NEURON.dt)));
  return run.samples[index];
}
