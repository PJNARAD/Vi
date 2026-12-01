/**
 * Integration tests for the two new brain features:
 *  1. immersive / full-screen brain mode (fallback layout in jsdom),
 *  2. the interactive "Experience the Perception" disorder lab.
 * WebGL is unavailable in jsdom, so the canvas shows its graceful fallback
 * while every panel, control and simulation still runs against real state.
 */
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { App } from '../app/App';
import { useRoute } from '../app/routes';
import { useBrainStore } from '../services/brain/brainSelectionService';
import { usePerceptionLabStore } from '../components/brain/simulations/labStore';

beforeAll(() => {
  if (!window.matchMedia)
    Object.defineProperty(window, 'matchMedia', {
      value: (query: string) => ({
        matches: false,
        media: query,
        addEventListener() {},
        removeEventListener() {},
        addListener() {},
        removeListener() {},
        onchange: null,
        dispatchEvent: () => false,
      }),
    });
  if (!('ResizeObserver' in window))
    Object.defineProperty(window, 'ResizeObserver', { value: class { observe() {} unobserve() {} disconnect() {} } });
  Element.prototype.scrollIntoView = Element.prototype.scrollIntoView ?? (() => {});
});

beforeEach(() => {
  useBrainStore.getState().resetBrainView();
  usePerceptionLabStore.getState().close();
});

afterEach(() => cleanup());

async function openBrain() {
  window.history.replaceState({}, '', '/?m=brain');
  render(<App />);
  await waitFor(() => expect(useRoute.getState().module).toBe('brain'));
  await screen.findByRole('heading', { level: 1, name: 'Human Brain Explorer' }, { timeout: 6000 });
}

function sidebarTab(name: string): HTMLElement {
  // both the sidebar tab bar and the mobile tab bar render the same labels;
  // the sidebar comes first in DOM order
  return screen.getAllByRole('button', { name })[0];
}

describe('immersive full-screen brain mode', () => {
  it('enters and exits the immersive layout while preserving the selection', async () => {
    await openBrain();
    const root = document.querySelector('.brain-explorer') as HTMLElement;
    expect(root.className).not.toContain('brain-explorer--immersive');

    // select a structure first so we can prove state survives the transition
    await act(async () => {
      useBrainStore.getState().selectStructure('sub-lh-hippocampus');
      useBrainStore.getState().focusStructure('sub-lh-hippocampus');
    });

    const toggle = screen.getByTestId('brain-fullscreen');
    expect(toggle.getAttribute('aria-label')).toBe('Enter full screen');
    fireEvent.click(toggle);
    await waitFor(() => expect(document.querySelector('.brain-explorer--immersive')).not.toBeNull());

    // floating immersive controls appear
    expect(screen.getByTestId('immersive-atlas')).toBeTruthy();
    expect(screen.getByTestId('immersive-info')).toBeTruthy();
    expect(screen.getByTestId('immersive-opacity')).toBeTruthy();
    expect(screen.getByTestId('immersive-exit')).toBeTruthy();

    // selection is untouched by the layout change
    expect(useBrainStore.getState().selected).toEqual(['sub-lh-hippocampus']);

    // panel toggles work in immersive mode
    const atlas = screen.getByTestId('immersive-atlas');
    expect(atlas.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(atlas);
    expect(screen.getByTestId('immersive-atlas').getAttribute('aria-pressed')).toBe('false');

    // opacity popover exposes the cortical peel control
    fireEvent.click(screen.getByTestId('immersive-opacity'));
    expect(screen.getByLabelText('Cortical peel opacity (immersive)')).toBeTruthy();

    // Escape exits the fallback immersive layout
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => expect(document.querySelector('.brain-explorer--immersive')).toBeNull());

    // state survived enter/exit
    expect(useBrainStore.getState().selected).toEqual(['sub-lh-hippocampus']);

    // and the dedicated exit button works too
    fireEvent.click(screen.getByTestId('brain-fullscreen'));
    await waitFor(() => expect(document.querySelector('.brain-explorer--immersive')).not.toBeNull());
    fireEvent.click(screen.getByTestId('immersive-exit'));
    await waitFor(() => expect(document.querySelector('.brain-explorer--immersive')).toBeNull());
  });
});

describe('perception lab', () => {
  it('opens from the disorder explorer and renders an interactive, disorder-specific demonstration', async () => {
    await openBrain();
    fireEvent.click(sidebarTab('disorders'));
    const experience = await screen.findByTestId('experience-prosopagnosia');
    fireEvent.click(experience);

    const lab = await screen.findByTestId('perception-lab');
    expect(within(lab).getByText('Recognition vs. elementary sensation')).toBeTruthy();
    // overview shows honest educational wording
    expect(lab.textContent).toContain('Educational neuroscience only');

    // open the Experience tab
    fireEvent.click(within(lab).getByRole('button', { name: 'Experience' }));
    const stage = await screen.findByTestId('sim-mode-normal');
    expect(stage).toBeTruthy();

    // switch to the affected mode
    fireEvent.click(screen.getByTestId('sim-mode-affected'));
    await waitFor(() => {
      const affectedSteps = document.querySelectorAll('.sim-pipeline__step[data-state="affected"]');
      expect(affectedSteps.length).toBeGreaterThan(0);
    });

    // Stage A (face perception) is answerable — faces are never blurred
    const featureChoice = document.querySelectorAll('.sim-choice');
    expect(featureChoice.length).toBeGreaterThan(3);
    fireEvent.click(featureChoice[0]);
    await waitFor(() => expect(document.querySelector('.sim-feedback--ok')).not.toBeNull());

    // Stage B: identity does not resolve; voice cue compensates
    fireEvent.click(screen.getByTestId('sim-choice-ava'));
    const voiceCue = await screen.findByTestId('sim-voice-cue');
    fireEvent.click(voiceCue);
    await waitFor(() => expect(screen.getByTestId('perception-lab').textContent).toContain('The person is'));

    // the seven-point guide is rendered
    expect(document.querySelectorAll('.sim-guide > div').length).toBe(7);
  });

  it('switches between the demonstration and the 3D anatomy without losing context', async () => {
    await openBrain();
    fireEvent.click(sidebarTab('disorders'));
    fireEvent.click(await screen.findByTestId('experience-visual-agnosia'));
    await screen.findByTestId('perception-lab');

    // highlight in 3D from the lab's anatomy tab
    const lab = await screen.findByTestId('perception-lab');
    fireEvent.click(within(lab).getByRole('button', { name: 'Anatomy' }));
    fireEvent.click(screen.getByTestId('lab-highlight-3d'));
    expect(useBrainStore.getState().activeDisorderId).toBe('visual-agnosia');
    expect(useBrainStore.getState().highlighted.length).toBeGreaterThan(5);

    // switch subtypes inside the lab (Overview tab) → lab record + 3D highlight follow
    fireEvent.click(within(lab).getByRole('button', { name: 'Overview' }));
    fireEvent.click(await screen.findByTestId('lab-subtype-apperceptive-visual'));
    await waitFor(() => expect(useBrainStore.getState().activeDisorderId).toBe('apperceptive-visual'));

    // minimize → pill; the brain highlight is untouched
    fireEvent.click(screen.getByLabelText('Minimize perception lab'));
    await waitFor(() => expect(screen.getByTestId('perception-lab-pill')).toBeTruthy());
    expect(useBrainStore.getState().activeDisorderId).toBe('apperceptive-visual');

    // restore
    fireEvent.click(screen.getByTestId('lab-restore'));
    await waitFor(() => expect(screen.getByTestId('perception-lab')).toBeTruthy());

    // close
    fireEvent.click(screen.getByLabelText('Close perception lab'));
    await waitFor(() => expect(screen.queryByTestId('perception-lab')).toBeNull());
    expect(useBrainStore.getState().activeDisorderId).toBe('apperceptive-visual');
  });

  it('runs distinct interactive demos for different conditions', async () => {
    await openBrain();
    fireEvent.click(sidebarTab('disorders'));

    // aphasia → profile selector + task bar + profile matrix
    fireEvent.click(await screen.findByTestId('experience-aphasia'));
    const aphasiaLab = await screen.findByTestId('perception-lab');
    fireEvent.click(within(aphasiaLab).getByRole('button', { name: 'Experience' }));
    await screen.findByTestId('sim-profile-conduction');
    fireEvent.click(screen.getByTestId('sim-profile-conduction'));
    fireEvent.click(screen.getByRole('tab', { name: 'Repeating a phrase' }));
    fireEvent.click(await screen.findByTestId('sim-repeat'));
    await waitFor(() => expect(document.querySelector('.sim-matrix')).not.toBeNull());

    fireEvent.click(screen.getByLabelText('Close perception lab'));
    await waitFor(() => expect(screen.queryByTestId('perception-lab')).toBeNull());

    // hemispatial neglect → scene scan demo (nothing on the left is blurred)
    fireEvent.click(await screen.findByTestId('experience-hemispatial-neglect'));
    const neglectLab = await screen.findByTestId('perception-lab');
    fireEvent.click(within(neglectLab).getByRole('button', { name: 'Experience' }));
    await screen.findByTestId('sim-scan');
    fireEvent.click(screen.getByTestId('sim-scan'));
    await waitFor(() => expect(screen.getByTestId('sim-look-left')).toBeTruthy());
  });
});
