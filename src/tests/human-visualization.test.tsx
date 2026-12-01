import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { HumanVisualization, type View } from '../components/brain/simulations/HumanVisualization';
import { simulations, type DisorderSimulation } from '../data/brain/simulations';
import type { DiagramPart } from '../components/brain/simulations/pathwayLinks';
import { pathwayLink } from '../components/brain/simulations/pathwayLinks';
import { useBrainStore } from '../services/brain/brainSelectionService';
import { structureById } from '../data/brain/structures';
import { usePerceptionLabStore } from '../components/brain/simulations/labStore';

function Harness({ sim }: { sim: DisorderSimulation }) {
  const [mode, setMode] = useState(sim.modes[0].id);
  const [preferredMode, setPreferredMode] = useState(sim.modes[1].id);
  const updateMode = (id: string) => { setMode(id); if (id !== sim.modes[0].id) setPreferredMode(id); };
  const [view, setView] = useState<View>('normal');
  const [selected, setSelected] = useState<DiagramPart>('brain');
  return <HumanVisualization sim={sim} modeId={mode} setMode={updateMode} preferredMode={preferredMode} view={view} setView={setView} selected={selected} setSelected={setSelected} />;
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

  it.each(simulations)('maps each $disorderId stage to valid atlas structures', sim => {
    for (const part of ['input', 'brain', 'output'] as const) {
      const link = pathwayLink(sim.kind, part, sim.modes[1].id);
      expect(link.ids.length).toBeGreaterThan(0);
      expect(link.ids.every(id => !!structureById[id])).toBe(true);
    }
  });

  it('links a selected diagram stage to the atlas and retains the chosen profile in compare', () => {
    const sim = simulations.find(s => s.kind === 'language')!;
    usePerceptionLabStore.getState().open(sim.disorderId);
    render(<Harness sim={sim} />);
    fireEvent.change(screen.getByLabelText('AFFECTED PROFILE'), { target: { value: 'fluent' } });
    expect(screen.getByLabelText('Affected human pathway diagram')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Normal' }));
    fireEvent.click(screen.getByRole('button', { name: 'Compare' }));
    expect(screen.getByText(/PROFILE: FLUENT/)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: /Explore Temporal & frontal language networks/ })[0]);
    expect(useBrainStore.getState().highlighted).toEqual(pathwayLink('language', 'brain', 'fluent').ids);
    fireEvent.change(screen.getByLabelText('AFFECTED PROFILE'), { target: { value: 'nonfluent' } });
    expect(useBrainStore.getState().highlighted).toEqual(pathwayLink('language', 'brain', 'nonfluent').ids);
    fireEvent.click(screen.getByRole('button', { name: /View selected stage in 3D/ }));
    expect(usePerceptionLabStore.getState().minimized).toBe(true);
    usePerceptionLabStore.getState().close();
  });

  it('switches the selected disorder through the lab store', () => {
    render(<Harness sim={simulations[0]} />);
    fireEvent.change(screen.getByLabelText('EXPLORE A CONDITION'), { target: { value: 'aphasia' } });
    expect(usePerceptionLabStore.getState().disorderId).toBe('aphasia');
    usePerceptionLabStore.getState().close();
  });
});
