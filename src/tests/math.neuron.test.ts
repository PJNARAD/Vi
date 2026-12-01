import { describe, expect, it } from 'vitest';
import { NEURON, neuronSampleAt, simulateNeuron } from '../math/neuron';

const params = { excitation: 2.4, inhibition: 0, synapticStrength: 1 };
describe('leaky integrate-and-fire neuron', () => {
  it('stays at rest without current and produces no false synaptic response', () => {
    const run = simulateNeuron({ ...params, excitation: 0 });
    expect(run.spikes).toEqual([]);
    expect(run.arrivals).toEqual([]);
    expect(run.samples.every(s => s.voltage === NEURON.rest && s.postVoltage === NEURON.postRest)).toBe(true);
  });
  it('follows the analytical passive membrane solution before threshold', () => {
    const run = simulateNeuron({ ...params, excitation: 1 });
    const time = 30;
    const expected = NEURON.rest + NEURON.resistance * (1 - Math.exp(-(time - NEURON.stimulusStart) / NEURON.tau));
    expect(neuronSampleAt(run, time).voltage).toBeCloseTo(expected, 8);
    expect(run.spikes).toHaveLength(0);
  });
  it('fires for sufficient drive and honors the absolute refractory period', () => {
    const run = simulateNeuron(params);
    expect(run.spikes.length).toBeGreaterThan(1);
    for (let i = 1; i < run.spikes.length; i++) expect(run.spikes[i] - run.spikes[i - 1]).toBeGreaterThanOrEqual(NEURON.refractory);
    const first = run.spikes[0];
    expect(neuronSampleAt(run, first).voltage).toBe(NEURON.threshold);
    expect(neuronSampleAt(run, first + NEURON.dt).voltage).toBe(NEURON.reset);
    expect(neuronSampleAt(run, first + NEURON.dt).refractory).toBe(true);
  });
  it('suppresses events when inhibitory current cancels sufficient excitation', () => {
    const firing = simulateNeuron(params);
    const inhibited = simulateNeuron({ ...params, inhibition: 1.5 });
    expect(firing.spikes.length).toBeGreaterThan(0);
    expect(inhibited.spikes).toEqual([]);
  });
  it('delays and scales the postsynaptic response without changing presynaptic events', () => {
    const run = simulateNeuron(params);
    const zero = simulateNeuron({ ...params, synapticStrength: 0 });
    const double = simulateNeuron({ ...params, synapticStrength: 2 });
    expect(zero.spikes).toEqual(run.spikes);
    expect(double.spikes).toEqual(run.spikes);
    const arrival = run.spikes[0] + NEURON.conductionDelay;
    expect(run.arrivals[0]).toBeCloseTo(arrival, 6);
    expect(neuronSampleAt(run, arrival - NEURON.dt).postVoltage).toBe(NEURON.postRest);
    expect(neuronSampleAt(run, arrival).postVoltage).toBeCloseTo(NEURON.postRest + NEURON.postStep);
    expect(neuronSampleAt(double, arrival).postVoltage).toBeCloseTo(NEURON.postRest + 2 * NEURON.postStep);
    expect(zero.samples.every(s => s.postVoltage === NEURON.postRest)).toBe(true);
  });
  it('clamps scrubbing to the simulated interval', () => {
    const run = simulateNeuron(params);
    expect(neuronSampleAt(run, -5).time).toBe(0);
    expect(neuronSampleAt(run, 500).time).toBe(NEURON.duration);
  });
});
