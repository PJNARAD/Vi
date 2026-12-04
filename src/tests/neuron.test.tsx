import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import NeuronModule from '../scenes/neuron/NeuronModule';
import { neuronClock, neuronParams } from '../scenes/neuron/params';
import { useModuleActions } from '../store/useModuleActions';

beforeEach(() => { neuronParams.reset(); neuronClock.getState().reset(); });
afterEach(() => cleanup());
describe('Neuron & Synapse Explorer', () => {
  it('updates spike counts as inputs change and supports keyboard structure selection', () => {
    render(<NeuronModule />);
    fireEvent.click(screen.getByRole('button', { name: 'Controls' }));
    expect(Number(screen.getByTestId('neuron-spikes').textContent)).toBeGreaterThan(0);
    fireEvent.change(screen.getByTestId('neuron-inhibition'), { target: { value: '2' } });
    expect(screen.getByTestId('neuron-spikes')).toHaveTextContent('0');
    fireEvent.click(screen.getByRole('button', { name: 'Inspect' }));
    fireEvent.keyDown(screen.getByRole('button', { name: 'Explore Synapse' }), { key: 'Enter' });
    expect(screen.getByRole('button', { name: 'Explore Synapse' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/At a chemical synapse/)).toBeInTheDocument();
  });
  it('scrubs and exports the same model run and resets parameters', async () => {
    render(<NeuronModule />);
    fireEvent.click(screen.getByRole('button', { name: 'Controls' }));
    fireEvent.change(screen.getByTestId('neuron-excitation'), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Voltage & timeline' }));
    fireEvent.change(screen.getByRole('slider', { name: 'Simulation time in milliseconds' }), { target: { value: '30' } });
    await waitFor(() => expect(screen.getByTestId('neuron-voltage')).not.toHaveTextContent('-65.0 mV'));
    const csv = useModuleActions.getState().exportCsv?.();
    expect(csv?.rows.length).toBe(1201);
    expect(csv?.header).toContain('postsynaptic_voltage_mV');
    act(() => useModuleActions.getState().reset?.());
    expect(neuronParams.get().excitation).toBe(2.4);
    expect(neuronClock.getState().time).toBe(0);
  });
});
