import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Onboarding } from '../components/discovery/Onboarding';
import GlobalSearch from '../components/discovery/GlobalSearch';
import { RelatedConcepts } from '../components/discovery/RelatedConcepts';
import { useRoute } from '../app/routes';
import { peekPendingExperiment, requestExperiment } from '../components/hud/LearningPanel';
import { useBrainStore } from '../services/brain/brainSelectionService';
import { usePerceptionLabStore } from '../components/brain/simulations/labStore';

beforeEach(() => { vi.spyOn(window, 'scrollTo').mockImplementation(() => {}); useRoute.setState({ module: 'overview' }); requestExperiment(''); });
afterEach(() => { cleanup(); usePerceptionLabStore.getState().close(); vi.restoreAllMocks(); });

describe('discovery', () => {
  it('walks through the tour and starts the chosen advanced experiment', () => {
    render(<Onboarding />);
    fireEvent.click(screen.getByRole('button', { name: /Start exploring/ }));
    expect(screen.getByText('Choose a starting point')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Next/ }));
    fireEvent.click(screen.getByRole('button', { name: /Next/ }));
    fireEvent.change(screen.getByLabelText('Your path'), { target: { value: 'advanced' } });
    fireEvent.click(screen.getByRole('button', { name: /Start experiment/ }));
    expect(useRoute.getState().module).toBe('vectors');
    expect(peekPendingExperiment()).toBe('vec-unsteady');
  });

  it('searches modules, experiments, conditions, and structures', () => {
    render(<GlobalSearch close={() => {}} />);
    const search = screen.getByLabelText('Search modules, structures, conditions and experiments');
    expect(search).toHaveFocus();
    fireEvent.change(search, { target: { value: 'fourier' } });
    expect(screen.getByRole('button', { name: /^Explorer: Series & Fourier/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Gibbs overshoot/ })).toBeInTheDocument();
    fireEvent.change(search, { target: { value: 'hippocampus' } });
    const structure = screen.getAllByRole('button', { name: /hippocampus/i }).find(b => b.getAttribute('aria-label')?.startsWith('Brain structure:'));
    expect(structure).toBeTruthy();
    fireEvent.click(structure!);
    expect(useRoute.getState().module).toBe('brain');
    expect(useBrainStore.getState().selected[0]).toContain('hippocampus');
    fireEvent.change(search, { target: { value: 'aphasia' } });
    fireEvent.click(screen.getByRole('button', { name: /^Condition: Aphasia/i }));
    expect(usePerceptionLabStore.getState().disorderId).toBe('aphasia');
  });

  it('closes search on Escape and offers working related links', () => {
    const close = vi.fn();
    const { unmount } = render(<GlobalSearch close={close} />);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(close).toHaveBeenCalledOnce();
    unmount();
    render(<RelatedConcepts module="waveform" />);
    fireEvent.click(within(screen.getByRole('region', { name: 'Related concepts' })).getByRole('button', { name: /Series/ }));
    expect(useRoute.getState().module).toBe('series');
  });
});
