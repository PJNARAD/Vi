import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { HumanVisualization } from '../components/brain/simulations/HumanVisualization';
import { simulations, type DisorderSimulation } from '../data/brain/simulations';
import { usePerceptionLabStore } from '../components/brain/simulations/labStore';

function Harness({ sim }: { sim: DisorderSimulation }) {
  const [mode, setMode] = useState(sim.modes[0].id);
  return <HumanVisualization sim={sim} modeId={mode} setMode={setMode} />;
}

describe('human pathway visualization', () => {
  it.each(simulations)('shows interactive normal, affected and comparison models for $disorderId', sim => {
    render(<Harness sim={sim} />);
    const lab = screen.getByTestId('human-visualization');
    expect(within(lab).getByLabelText('Normal human pathway diagram')).toBeTruthy();
    fireEvent.click(within(lab).getByRole('button', { name: 'Affected', pressed: false }));
    expect(within(lab).getByLabelText('Affected human pathway diagram')).toBeTruthy();
    expect(within(lab).queryByLabelText('Normal human pathway diagram')).toBeNull();
    fireEvent.click(within(lab).getByRole('button', { name: 'Compare' }));
    expect(within(lab).getByLabelText('Normal human pathway diagram')).toBeTruthy();
    expect(within(lab).getByLabelText('Affected human pathway diagram')).toBeTruthy();
    const input = within(lab).getAllByRole('button', { name: /^Explore / })[0];
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(within(lab).getByText(/SELECTED POINT/)).toBeTruthy();
    fireEvent.click(within(lab).getByRole('button', { name: 'Normal' }));
    expect(within(lab).queryByLabelText('Affected human pathway diagram')).toBeNull();
  });

  it('switches the selected disorder through the lab store', () => {
    render(<Harness sim={simulations[0]} />);
    fireEvent.change(screen.getByLabelText('EXPLORE A CONDITION'), { target: { value: 'aphasia' } });
    expect(usePerceptionLabStore.getState().disorderId).toBe('aphasia');
    usePerceptionLabStore.getState().close();
  });
});
