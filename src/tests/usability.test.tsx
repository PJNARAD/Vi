import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../app/App';
import { Slider } from '../components/controls/Controls';
import { useSettingsStore } from '../store/useSettingsStore';
import { useRuntimeStore } from '../store/useRuntimeStore';
import { readAssetResponse, type DownloadProgress } from '../services/brain/assetDownload';

beforeAll(() => {
  if (!window.matchMedia) Object.defineProperty(window, 'matchMedia', { value: (media: string) => ({ media, matches: false, addEventListener() {}, removeEventListener() {} }) });
});
beforeEach(() => {
  useSettingsStore.getState().reset();
  useRuntimeStore.getState().setRenderer({ checked: true, webgl2Available: false, webgpuAvailable: false });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('appearance and shortcuts', () => {
  it('syncs header, Settings, document palette, persistence, and reset', async () => {
    window.history.replaceState({}, '', '/?m=settings');
    render(<App />);
    await screen.findByRole('heading', { name: 'Settings & rendering' });
    fireEvent.change(screen.getByLabelText('Background appearance'), { target: { value: 'white' } });
    expect(document.documentElement.dataset.appearance).toBe('white');
    expect(screen.getByRole('radio', { name: 'Pure white' })).toHaveAttribute('aria-checked', 'true');
    expect(JSON.parse(localStorage.getItem('vi-settings-v1')!).state.appearance).toBe('white');
    fireEvent.click(screen.getByRole('radio', { name: 'Plain dark' }));
    expect(document.documentElement.dataset.appearance).toBe('dark');
    // Older saved preferences without the new setting retain the dotted default on hydration.
    act(() => { useSettingsStore.getState().reset(); });
    localStorage.setItem('vi-settings-v1', JSON.stringify({ state: { quality: 'low' }, version: 0 }));
    await act(async () => { await useSettingsStore.persist.rehydrate(); });
    expect(useSettingsStore.getState().quality).toBe('low');
    expect(document.documentElement.dataset.appearance).toBe('dotted');
    fireEvent.click(screen.getByRole('radio', { name: 'Pure white' }));
    fireEvent.click(screen.getByRole('button', { name: 'Restore default settings' }));
    expect(screen.getByLabelText('Background appearance')).toHaveValue('dotted');
  });
  it('opens the visible guide, traps focus, and restores focus on Escape', async () => {
    window.history.replaceState({}, '', '/?m=settings');
    render(<App />);
    const opener = screen.getByRole('button', { name: 'Keyboard shortcuts' });
    opener.focus(); fireEvent.click(opener);
    const close = screen.getByRole('button', { name: 'Close keyboard shortcuts' });
    expect(close).toHaveFocus();
    fireEvent.keyDown(close, { key: 'Tab' });
    expect(close).toHaveFocus();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Keyboard shortcuts' })).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
    fireEvent.keyDown(window, { key: '?' });
    expect(screen.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close keyboard shortcuts' }));
    fireEvent.keyDown(screen.getByLabelText('Background appearance'), { key: '?' });
    expect(screen.queryByRole('dialog', { name: 'Keyboard shortcuts' })).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Settings & rendering' })).toBeInTheDocument());
  });
});

describe('precise slider entry', () => {
  it('keeps formatted units out of numeric input and clamps edits', () => {
    const onChange = vi.fn();
    render(<Slider label="Resolution" value={80} min={12} max={200} step={4} format={v => `${v}²`} onChange={onChange} />);
    const input = screen.getByRole('spinbutton', { name: 'Resolution (number)' });
    expect(input).toHaveValue(80);
    expect(screen.getByText('80²')).toBeInTheDocument();
    fireEvent.change(input, { target: { value: '999' } }); fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith(200);
    fireEvent.change(input, { target: { value: '16' } }); fireEvent.keyDown(input, { key: 'Escape' });
    expect(input).toHaveValue(80);
    fireEvent.change(input, { target: { value: '' } }); fireEvent.blur(input);
    expect(onChange).toHaveBeenCalledTimes(1);
  });
  it('supports signed decimal entry and disabled controls', () => {
    const onChange = vi.fn();
    const { rerender } = render(<Slider label="Phase" value={0} min={-7} max={7} onChange={onChange} />);
    const input = screen.getByRole('spinbutton', { name: 'Phase (number)' });
    fireEvent.change(input, { target: { value: '-1.25' } }); fireEvent.blur(input);
    expect(onChange).toHaveBeenCalledWith(-1.25);
    rerender(<Slider label="Phase" value={0} min={-7} max={7} onChange={onChange} disabled />);
    expect(input).toBeDisabled();
    expect(screen.getByRole('slider')).toBeDisabled();
  });
});

describe('honest streamed asset progress', () => {
  const signal = () => new AbortController().signal;
  it('reports received bytes and assembles chunks', async () => {
    const stream = new ReadableStream({ start(c) { c.enqueue(new Uint8Array([1,2])); c.enqueue(new Uint8Array([3,4])); c.close(); } });
    const events: DownloadProgress[] = [];
    const data = await readAssetResponse(new Response(stream, { headers: { 'content-length': '4' } }), signal(), p => events.push(p));
    expect([...new Uint8Array(data)]).toEqual([1,2,3,4]);
    expect(events).toContainEqual({ loaded: 2, total: 4 });
    expect(events.at(-1)).toEqual({ loaded: 4, total: 4 });
  });
  it('stays indeterminate without a length or for compressed responses', async () => {
    for (const headers of [new Headers(), new Headers({ 'content-length': '2', 'content-encoding': 'gzip' })]) {
      const events: DownloadProgress[] = [];
      await readAssetResponse(new Response(new Uint8Array([1,2,3]), { headers }), signal(), p => events.push(p));
      expect(events[0].total).toBeNull();
      expect(events.at(-1)).toEqual({ loaded: 3, total: 3 });
    }
  });
  it('rejects request errors and aborts', async () => {
    await expect(readAssetResponse(new Response(null, { status: 404 }), signal(), () => {})).rejects.toThrow('404');
    const controller = new AbortController(); controller.abort();
    await expect(readAssetResponse(new Response('data'), controller.signal, () => {})).rejects.toThrow();
  });
});

describe('light plot colours', () => {
  it('preserves dark colours and darkens bright semantic colours', async () => {
    const { colorOnWhite } = await import('../utils/contrast');
    expect(colorOnWhite('#17212e')).toBe('#17212e');
    expect(colorOnWhite('#00D5E8')).not.toBe('#00d5e8');
    expect(colorOnWhite('var(--cyan)')).toBe('var(--cyan)');
  });
});
