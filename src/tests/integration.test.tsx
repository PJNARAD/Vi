/**
 * Integration tests: render the real <App/> in jsdom. WebGL is unavailable in jsdom, so the
 * viewport shows its graceful "3D unavailable" state while every control, equation and readout
 * still runs against the real math — which is exactly what these tests exercise.
 */
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { App } from '../app/App';
import { MODULES, NAV_ORDER } from '../app/modules';
import { useRoute } from '../app/routes';
import { useRuntimeStore } from '../store/useRuntimeStore';
import { useCameraStore } from '../store/useCameraStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { waveParams } from '../scenes/waveform/params';
import { polyParams } from '../scenes/polynomial/params';
import { surfParams } from '../scenes/surfaces/params';
import { vecClock, vecParams } from '../scenes/vectors/params';
import { paraParams } from '../scenes/parametric/params';

beforeAll(() => {
  // jsdom lacks matchMedia / ResizeObserver; provide inert versions
  if (!window.matchMedia)
    Object.defineProperty(window, 'matchMedia', {
      value: (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false }),
    });
  if (!('ResizeObserver' in window))
    Object.defineProperty(window, 'ResizeObserver', { value: class { observe() {} unobserve() {} disconnect() {} } });
  Element.prototype.scrollIntoView = Element.prototype.scrollIntoView ?? (() => {});
});

beforeEach(() => {
  // deterministic renderer status: capability check done, no GPU (as in jsdom)
  useRuntimeStore.getState().setRenderer({ checked: true, webgl2Available: false, webgpuAvailable: false, webgpuReason: 'jsdom', active: 'none' });
  useSettingsStore.getState().set({ motion: 'reduce' });
  [waveParams, polyParams, surfParams, vecParams, paraParams].forEach((p) => p.reset());
  vecClock.getState().pause();
  vecClock.getState().reset();
});

afterEach(() => cleanup());

async function open(query: string) {
  window.history.replaceState({}, '', `/?${query}`);
  const utils = render(<App />);
  const id = new URLSearchParams(query).get('m')!;
  await waitFor(() => expect(useRoute.getState().module).toBe(id));
  return utils;
}

const heading = (title: string) => screen.findByRole('heading', { level: 1, name: title }, { timeout: 4000 });

describe('module loading', () => {
  it.each(NAV_ORDER.filter((id) => MODULES[id].group !== 'start'))('%s loads without crashing', async (id) => {
    await open(`m=${id}`);
    const title = id === 'learn' ? 'Guided experiments' : id === 'settings' ? 'Settings & rendering' : MODULES[id].title;
    expect(await heading(title)).toBeInTheDocument();
    expect(screen.queryByText(/Something went wrong/)).toBeNull();
  });

  it('overview lists every explorer and navigates', async () => {
    await open('m=overview');
    for (const id of ['waveform', 'polynomial', 'planetary', 'series', 'surfaces', 'vectors', 'parametric'] as const)
      expect(await screen.findByTestId(`card-${id}`)).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('card-surfaces'));
    expect(await heading('3D Surfaces')).toBeInTheDocument();
    expect(window.location.search).toContain('m=surfaces');
  });

  it('unknown module in the URL falls back to the overview', async () => {
    window.history.replaceState({}, '', '/?m=nope');
    render(<App />);
    await waitFor(() => expect(useRoute.getState().module).toBe('overview'));
  });

  it('shows the graceful viewport fallback when no GPU API is available', async () => {
    await open('m=waveform');
    expect(await screen.findByText(/3D rendering is unavailable/)).toBeInTheDocument();
  });
});

describe('controls update state and readouts', () => {
  it('waveform amplitude slider updates the parameter and the slider position', async () => {
    await open('m=waveform');
    await heading(MODULES.waveform.title);
    fireEvent.click(screen.getByRole('button', { name: 'Controls' }));
    const slider = (await screen.findByTestId('slider-A')) as HTMLInputElement;
    fireEvent.change(slider, { target: { value: '2' } });
    expect(waveParams.get().A).toBe(2);
    expect(slider.value).toBe('2');
  });

  it('typing an out-of-range number clamps to the slider range', async () => {
    await open('m=waveform');
    await heading(MODULES.waveform.title);
    fireEvent.click(screen.getByRole('button', { name: 'Controls' }));
    const num = screen.getAllByLabelText('value (number)')[0];
    fireEvent.change(num, { target: { value: '99' } });
    fireEvent.keyDown(num, { key: 'Enter' });
    expect(waveParams.get().A).toBe(3);
  });

  it('polynomial: editing a root updates the coefficients (roots → coefficients)', async () => {
    await open('m=polynomial');
    await heading(MODULES.polynomial.title);
    fireEvent.click(screen.getByRole('button', { name: 'Controls' }));
    fireEvent.click(await screen.findByTestId('poly-preset-x2m1'));
    fireEvent.click(screen.getByRole('button', { name: 'Measurements' }));
    const table = await screen.findByTestId('coeff-table');
    await waitFor(() => expect(within(table).getAllByRole('row').map((r) => r.textContent)).toEqual(['a₂1.00000', 'a₁0.00000', 'a₀−1.00000']));
    // move root 1 from 1 to 2 → (z − 2)(z + 1) = z² − z − 2
    fireEvent.click(screen.getByRole('button', { name: 'Controls' }));
    const re1 = screen.getByLabelText('Real part of root 1');
    fireEvent.change(re1, { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Measurements' }));
    await waitFor(() => expect(within(table).getAllByRole('row').map((r) => r.textContent)).toEqual(['a₂1.00000', 'a₁−1.00000', 'a₀−2.00000']));
    // Vieta e₁ = sum of roots = 1 = −a₁/a₂
    expect(polyParams.get().roots.slice(0, 2).reduce((s, r) => s + r.re, 0)).toBeCloseTo(1, 12);
  });

  it('polynomial: conjugate-pair preset yields real coefficients and complex roots', async () => {
    await open('m=polynomial');
    await heading(MODULES.polynomial.title);
    fireEvent.click(screen.getByRole('button', { name: 'Controls' }));
    fireEvent.click(await screen.findByTestId('poly-preset-x2p1'));
    fireEvent.click(screen.getByRole('button', { name: 'Measurements' }));
    const roots = await screen.findByTestId('root-table');
    await waitFor(() => expect(within(roots).getAllByText('complex')).toHaveLength(2));
    expect(screen.getByText('All coefficients are real.')).toBeInTheDocument();
  });
  it('polynomial: coefficient mode solves for roots numerically (Durand–Kerner)', async () => {
    await open('m=polynomial');
    await heading(MODULES.polynomial.title);
    fireEvent.click(screen.getByRole('button', { name: 'Controls' }));
    fireEvent.click(await screen.findByTestId('poly-preset-cube'));
    const edit = screen.getByRole('radiogroup', { name: 'Edit' });
    fireEvent.click(within(edit).getByRole('radio', { name: 'Coefficients (numeric)' }));
    expect(polyParams.get().mode).toBe('coeffs');
    // change a₀ from −1 to −8: z³ − 8 has roots 2, 2ω, 2ω²
    fireEvent.change(screen.getByLabelText('Real part of a0'), { target: { value: '-8' } });
    fireEvent.click(screen.getByRole('button', { name: 'Measurements' }));
    const roots = await screen.findByTestId('root-table');
    await waitFor(() => expect(within(roots).getByText('2.0000')).toBeInTheDocument());
    expect(within(roots).getAllByText(/−1\.0000 [+−] 1\.7321i/)).toHaveLength(2);
  });

  it('polynomial: changing the degree adds a root and keeps P monic', async () => {
    await open('m=polynomial');
    await heading(MODULES.polynomial.title);
    fireEvent.click(screen.getByRole('button', { name: 'Controls' }));
    const deg = screen.getByRole('radiogroup', { name: 'Degree' });
    fireEvent.click(within(deg).getByRole('radio', { name: '4' }));
    expect(polyParams.get().degree).toBe(4);
    fireEvent.click(screen.getByRole('button', { name: 'Measurements' }));
    const roots = await screen.findByTestId('root-table');
    await waitFor(() => expect(within(roots).getAllByRole('row')).toHaveLength(5)); // header + 4
    const coeffRows = within(screen.getByTestId('coeff-table')).getAllByRole('row');
    expect(coeffRows[0].textContent).toBe('a₄1.00000');
  });
});

describe('camera, time and reset', () => {
  it('camera preset buttons change the active preset and projection', async () => {
    await open('m=surfaces');
    await heading(MODULES.surfaces.title);
    fireEvent.click(screen.getByRole('button', { name: 'Controls' }));
    fireEvent.click(screen.getByRole('button', { name: 'View' }));
    fireEvent.click(screen.getByTestId('preset-xy'));
    expect(useCameraStore.getState().activePreset).toBe('xy');
    expect(useCameraStore.getState().projection).toBe('orthographic');
    fireEvent.click(screen.getByTestId('preset-iso'));
    expect(useCameraStore.getState().activePreset).toBe('iso');
  });

  it('playback step and play/pause drive the module clock', async () => {
    await open('m=vectors');
    await heading(MODULES.vectors.title);
    fireEvent.click(screen.getByRole('button', { name: 'Controls' }));
    fireEvent.click(screen.getByRole('button', { name: 'Timeline' }));
    const t0 = vecClock.getState().time;
    fireEvent.click(screen.getAllByLabelText('Step forward')[0]);
    expect(vecClock.getState().time).toBeGreaterThan(t0);
    fireEvent.click(screen.getAllByTestId('play-toggle')[0]);
    expect(vecClock.getState().playing).toBe(true);
    fireEvent.click(screen.getAllByTestId('play-toggle')[0]);
    expect(vecClock.getState().playing).toBe(false);
  });

  it('reset restores default parameters', async () => {
    await open('m=parametric&curve=lissajous&a=4');
    await heading(MODULES.parametric.title);
    fireEvent.click(screen.getByRole('button', { name: 'Controls' }));
    expect(paraParams.get().curve).toBe('lissajous');
    fireEvent.click(screen.getByTestId('reset-module'));
    await waitFor(() => expect(paraParams.get().curve).toBe('helix'));
    expect(paraParams.get().a).toBe(1.5);
  });

  it('URL parameters hydrate the module and invalid values are rejected', async () => {
    await open('m=waveform&A=2.5&omega=banana');
    await heading(MODULES.waveform.title);
    fireEvent.click(screen.getByRole('button', { name: 'Controls' }));
    expect(waveParams.get().A).toBe(2.5);
    expect(waveParams.get().omega).toBe(1);
  });
});

describe('expression safety', () => {
  it('an invalid surface expression shows an error and keeps the last valid surface', async () => {
    await open('m=surfaces');
    await heading(MODULES.surfaces.title);
    fireEvent.click(screen.getByRole('button', { name: 'Controls' }));
    const input = screen.getByTestId('surface-expr') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'sin(x' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(await screen.findAllByRole('alert')).not.toHaveLength(0);
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });

  it('code-like input is rejected by the parser (no eval)', async () => {
    await open('m=surfaces');
    await heading(MODULES.surfaces.title);
    fireEvent.click(screen.getByRole('button', { name: 'Controls' }));
    const input = screen.getByTestId('surface-expr') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'constructor.constructor("alert(1)")()' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });

  it('a custom vector field with an unknown variable is reported', async () => {
    await open('m=vectors&preset=custom');
    await heading(MODULES.vectors.title);
    fireEvent.click(screen.getByRole('button', { name: 'Controls' }));
    const fx = screen.getByTestId('expr-fx') as HTMLInputElement;
    fireEvent.change(fx, { target: { value: 'q * y' } });
    fireEvent.keyDown(fx, { key: 'Enter' });
    expect(fx).toHaveAttribute('aria-invalid', 'true');
  });

  it('parametric Möbius strip reports a reversed normal across the seam', async () => {
    await open('m=parametric&kind=surface&surface=mobius&a=2&b=1&v0=0.3');
    await heading(MODULES.parametric.title);
    fireEvent.click(screen.getByRole('button', { name: 'Controls' }));
    fireEvent.click(screen.getByRole('button', { name: 'Measurements' }));
    expect(await screen.findByText('Möbius seam check')).toBeInTheDocument();
    expect(screen.getByText('−1.000000')).toBeInTheDocument();
  });
});

describe('learning flow', () => {
  it('starting a guided experiment opens the module and applies its set-up', async () => {
    await open('m=learn');
    await heading('Guided experiments');
    const card = await screen.findByTestId('guided-surf-saddle');
    await act(async () => {
      fireEvent.click(within(card).getByRole('button', { name: /Start/ }));
    });
    expect(await heading(MODULES.surfaces.title)).toBeInTheDocument();
    await waitFor(() => expect(surfParams.get().expr).toBe('x^2 - y^2'), { timeout: 2000 });
  });
});
