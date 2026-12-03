import { useRef } from 'react';
import { Keyboard, X } from 'lucide-react';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import type { ModuleId } from '../../app/routes';

const shortcuts = [
  ['Space', 'Play / pause (when playback is available)'],
  [', / .', 'Step backward / forward'],
  ['1 – 4', 'Camera presets (available presets vary by explorer)'],
  ['R', 'Reset camera'], ['F', 'Fit scene'], ['O', 'Perspective / orthographic'],
];

export function ShortcutGuide({ close, module }: { close(): void; module: ModuleId }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialogFocus(ref, close);
  const math = ['waveform', 'polynomial', 'planetary', 'series', 'surfaces', 'vectors', 'parametric'].includes(module);
  return (
    <div className="shortcut-backdrop" onClick={e => { if (e.target === e.currentTarget) close(); }}>
      <div className="shortcut-guide" role="dialog" aria-modal="true" aria-labelledby="shortcut-title" ref={ref}>
        <header><h2 id="shortcut-title"><Keyboard size={20} aria-hidden /> Keyboard shortcuts</h2>
          <button className="icon-btn" data-initial-focus onClick={close} aria-label="Close keyboard shortcuts"><X size={20} aria-hidden /></button></header>
        <p>Shortcuts are paused while typing or when a modal dialog is open.</p>
        <h3>Everywhere</h3>
        <dl><div><dt><kbd>?</kbd></dt><dd>Open this guide</dd></div><div><dt><kbd>Tab</kbd> / <kbd>Shift + Tab</kbd></dt><dd>Move between controls</dd></div>
          <div><dt><kbd>Esc</kbd></dt><dd>Close a dialog or exit immersive brain mode</dd></div></dl>
        <h3>Mathematical explorers</h3>
        {!math && <p>These shortcuts apply in the seven mathematical explorers, not the brain or neuron viewers.</p>}
        <dl>{shortcuts.map(([key, description]) => <div key={key}><dt><kbd>{key}</kbd></dt><dd>{description}</dd></div>)}</dl>
        <h3>Sliders &amp; numeric fields</h3>
        <p>Focus a slider and use the arrow keys for small changes. Type an exact value in its number field, then press Enter or leave the field to apply. Escape cancels an uncommitted edit.</p>
      </div>
    </div>
  );
}
