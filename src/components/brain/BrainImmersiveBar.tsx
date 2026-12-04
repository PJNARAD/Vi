import { Slider } from '../controls/Controls';
import { useState } from 'react';
import { Focus, Info, Minimize2, PanelLeft, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useBrainStore } from '../../services/brain/brainSelectionService';

export interface ImmersiveBarProps {
  atlasActive: boolean;
  infoActive: boolean;
  onToggleAtlas(): void;
  onToggleInfo(): void;
  onExit(): void;
}

/**
 * Minimal floating controls shown only in immersive/full-screen brain mode.
 * Panel toggles, quick opacity, camera reset, model reset and exit — everything
 * else stays available through the floating toolbar and sliding panels.
 */
export function BrainImmersiveBar({ atlasActive, infoActive, onToggleAtlas, onToggleInfo, onExit }: ImmersiveBarProps) {
  const [opacityOpen, setOpacityOpen] = useState(false);
  const state = useBrainStore();
  const cortical = ['frontal', 'parietal', 'temporal', 'occipital', 'cingulate', 'insula'] as const;
  const avg =
    cortical.reduce((acc, lid) => acc + (state.layerOpacity[lid] ?? 1), 0) / cortical.length;

  return (
    <div className="brain-immersive-controls">
      <div className={`brain-immersive-bar ${opacityOpen ? 'brain-immersive-bar--open' : ''}`} role="toolbar" aria-label="Immersive brain controls">
        <button
          type="button"
          className={`icon-btn ${atlasActive ? 'is-active' : ''}`}
          aria-pressed={atlasActive}
          aria-label={atlasActive ? 'Collapse anatomy browser' : 'Open anatomy browser and search'}
          title="Anatomical browser & search"
          onClick={onToggleAtlas}
          data-testid="immersive-atlas"
        >
          <PanelLeft size={16} />
        </button>
        <button
          type="button"
          className={`icon-btn ${infoActive ? 'is-active' : ''}`}
          aria-pressed={infoActive}
          aria-label={infoActive ? 'Hide information panel' : 'Show information panel'}
          title="Selected-structure information panel"
          onClick={onToggleInfo}
          data-testid="immersive-info"
        >
          <Info size={16} />
        </button>
        <div className="brain-immersive-opacity">
          <button
            type="button"
            className={`icon-btn ${opacityOpen ? 'is-active' : ''}`}
            aria-expanded={opacityOpen}
            aria-label="Opacity controls"
            title="Layer opacity — cortical peel"
            onClick={() => setOpacityOpen(v => !v)}
            data-testid="immersive-opacity"
          >
            <SlidersHorizontal size={16} />
          </button>

        </div>
        <button
          type="button"
          className="icon-btn"
          aria-label="Reset camera"
          title="Reset camera to a free orbit"
          onClick={() => state.resetCamera()}
          data-testid="immersive-reset-camera"
        >
          <Focus size={16} />
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label="Reset entire brain model"
          title="Reset selection, layers and camera"
          onClick={() => state.resetBrainView()}
        >
          <RotateCcw size={16} />
        </button>
        <span className="brain-immersive-div" aria-hidden />
        <button
          type="button"
          className="icon-btn brain-immersive-exit"
          aria-label="Exit full screen"
          title="Exit full screen (Esc)"
          onClick={onExit}
          data-testid="immersive-exit"
        >
          <Minimize2 size={16} />
          <span className="hide-sm">Exit</span>
        </button>
      </div>
      {opacityOpen && (
        <div className="brain-immersive-pop" role="dialog" aria-label="Opacity controls">
          <div className="brain-range"><Slider label="Cortical peel opacity (immersive)" value={Number(avg.toFixed(2))}
            min={0} max={1} step={0.05} onChange={value => state.setCorticalPeel(value)}
            format={value => `${Math.round(value * 100)}%`} /></div>
          <label className="brain-check">
            <input
              type="checkbox"
              checked={state.animatePathways}
              onChange={e => useBrainStore.setState({ animatePathways: e.target.checked })}
            />
            Pathway signal pulses
          </label>
          <label className="brain-check">
            <input
              type="checkbox"
              checked={state.showLabels3D}
              onChange={e => useBrainStore.setState({ showLabels3D: e.target.checked })}
            />
            3D landmark pins
          </label>
          <button
            type="button"
            className="btn btn--small btn--ghost"
            onClick={() => {
              state.resetVisibility();
              state.resetMaterials();
            }}
          >
            Restore all layers
          </button>
        </div>
      )}
    </div>
  );
}
