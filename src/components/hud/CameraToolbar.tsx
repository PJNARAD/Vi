import { Box, Maximize, RotateCcw, Square } from 'lucide-react';
import { useCameraStore } from '../../store/useCameraStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import type { CameraPreset } from '../../scenes/shared/mapping';

export function applyPreset(p: CameraPreset) {
  const auto = useSettingsStore.getState().autoOrthographic;
  useCameraStore.getState().requestPreset(p.id, auto ? p.projection : undefined);
}

export function CameraToolbar({ presets }: { presets: CameraPreset[] }) {
  const active = useCameraStore((s) => s.activePreset);
  const projection = useCameraStore((s) => s.projection);
  const toggleProjection = useCameraStore((s) => s.toggleProjection);
  const requestFit = useCameraStore((s) => s.requestFit);
  const requestReset = useCameraStore((s) => s.requestReset);
  return (
    <div className="toolbar__group" role="toolbar" aria-label="Camera">
      {presets.map((p) => (
        <button
          key={p.id}
          className={`tool-btn ${active === p.id ? 'is-active' : ''}`}
          aria-pressed={active === p.id}
          onClick={() => applyPreset(p)}
          title={`${p.label} — ${p.description}${p.key ? ` (key ${p.key})` : ''}`}
          data-testid={`preset-${p.id}`}
        >
          <span className="tool-btn__full">{p.label}</span>
          <span className="tool-btn__short">{p.short}</span>
        </button>
      ))}
      <span className="toolbar__sep" aria-hidden />
      <button
        className="tool-btn"
        onClick={toggleProjection}
        aria-label={`Projection: ${projection}. Switch to ${projection === 'perspective' ? 'orthographic' : 'perspective'}`}
        title="Toggle perspective / orthographic (O)"
        data-testid="toggle-projection"
      >
        {projection === 'perspective' ? <Box size={14} aria-hidden /> : <Square size={14} aria-hidden />}
        <span className="tool-btn__full">{projection === 'perspective' ? 'Perspective' : 'Orthographic'}</span>
      </button>
      <button className="tool-btn" onClick={requestFit} aria-label="Fit scene" title="Fit scene (F)">
        <Maximize size={14} aria-hidden />
      </button>
      <button className="tool-btn" onClick={requestReset} aria-label="Reset camera" title="Reset camera (R)">
        <RotateCcw size={14} aria-hidden />
      </button>
    </div>
  );
}
