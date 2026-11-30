import { useState } from 'react';
import { Layers, RotateCcw } from 'lucide-react';
import { useBrainStore } from '../../services/brain/brainSelectionService';
import { structureById } from '../../data/brain/structures';
import { viewLabels } from '../../scenes/brain/BrainCamera';
import type { BrainLayerId, BrainView, SliceAxis, SliceMode } from '../../types/brain';

const CORTICAL_IDS: BrainLayerId[] = ['frontal', 'parietal', 'temporal', 'occipital', 'cingulate', 'insula'];

export function BrainToolbar({ intersections }: { intersections: string[] }) {
  const state = useBrainStore();
  const [slicing, setSlicing] = useState(false);
  const [reset, setReset] = useState(false);

  const isGlass = CORTICAL_IDS.every(l => (state.layerOpacity[l] ?? 1) < 0.45);
  const sliceOpen = slicing || state.slice.axis !== 'none';

  return (
    <div className="brain-toolbar">
      <div className="brain-toolbar-row">
        <label>
          View{' '}
          <select
            aria-label="Anatomical camera view"
            value={state.camera.view}
            onChange={e => state.setView(e.target.value as BrainView)}
          >
            {Object.entries(viewLabels).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <button
          className={`btn btn--small ${isGlass ? 'is-active' : ''}`}
          aria-pressed={isGlass}
          onClick={() => state.setCorticalPeel(isGlass ? 1 : 0.16)}
        >
          <Layers size={13} />
          Glass cortex
        </button>
        <button
          className={`btn btn--small ${sliceOpen ? 'is-active' : ''}`}
          aria-expanded={sliceOpen}
          onClick={() => setSlicing(!sliceOpen)}
        >
          Surface cutaway / MRI {state.slice.axis !== 'none' ? '●' : ''}
        </button>
        {state.isolated && (
          <button className="btn btn--small" onClick={() => state.isolateStructures([])}>
            Exit isolation
          </button>
        )}
        <button className="btn btn--small btn--ghost" onClick={() => setReset(!reset)} aria-expanded={reset}>
          <RotateCcw size={13} />
          Reset…
        </button>
      </div>

      {state.camera.view === 'medial' && (
        <p className="brain-muted">
          Mid-sagittal view: right hemisphere + midline corpus callosum, ventricles, brainstem, and cerebellar vermis. Use Exit isolation to
          restore the left hemisphere.
        </p>
      )}

      {reset && (
        <div className="brain-toolbar-row brain-reset">
          <button className="btn btn--small" onClick={state.resetSelection}>
            Selection
          </button>
          <button className="btn btn--small" onClick={state.resetVisibility}>
            Visibility
          </button>
          <button className="btn btn--small" onClick={state.resetMaterials}>
            Materials
          </button>
          <button className="btn btn--small" onClick={state.resetCamera}>
            Camera
          </button>
          <button
            className="btn btn--small"
            onClick={() => {
              state.resetBrainView();
              setReset(false);
            }}
          >
            Reset entire brain
          </button>
        </div>
      )}

      {sliceOpen && (
        <div className="brain-slice-controls">
          <div className="brain-toolbar-row">
            <label>
              Plane{' '}
              <select
                aria-label="Slice plane"
                value={state.slice.axis}
                onChange={e => state.setSlice({ axis: e.target.value as SliceAxis })}
              >
                <option value="none">Off</option>
                <option value="sagittal">Sagittal (L ↔ R)</option>
                <option value="coronal">Coronal (P ↔ A)</option>
                <option value="axial">Axial (I ↔ S)</option>
              </select>
            </label>
            <label>
              Overlay{' '}
              <select
                aria-label="Slice display mode"
                value={state.slice.mode}
                onChange={e => state.setSlice({ mode: e.target.value as SliceMode })}
              >
                <option value="cutaway">3D surface cutaway</option>
                <option value="mri-t1">Registered T1 MRI</option>
                <option value="aseg-labels">Volumetric segmentation</option>
              </select>
            </label>
            <label className="brain-check">
              <input
                type="checkbox"
                checked={state.slice.flipped}
                onChange={e => state.setSlice({ flipped: e.target.checked })}
              />
              Reverse cut
            </label>
            <button className="btn btn--small btn--ghost" onClick={() => state.setSlice({ position: 0, flipped: false })}>
              Center slice
            </button>
          </div>

          <label className="brain-range">
            {state.slice.axis === 'sagittal' ? 'R' : state.slice.axis === 'coronal' ? 'A' : 'S'} coordinate{' '}
            <output>{(state.slice.position * 60).toFixed(0)} mm · atlas RAS origin</output>
            <input
              aria-label="Slice position"
              disabled={state.slice.axis === 'none'}
              type="range"
              min="-2"
              max="2"
              step="0.01"
              value={state.slice.position}
              onChange={e => state.setSlice({ position: +e.target.value })}
            />
          </label>
          <p className="brain-muted">
            {state.slice.mode === 'cutaway'
              ? 'Real 3D triangle clipping across all 149 cortical, subcortical, ventricular, and tract surfaces.'
              : state.slice.mode === 'mri-t1'
                ? 'Co-registered 2.5 mm FreeSurfer fsaverage MNI305 T1 MRI cross-section; hover the plane to inspect tissue & RAS coordinates.'
                : 'Co-registered FreeSurfer aseg volumetric segmentation plane showing gray matter, white matter, basal ganglia, thalamus, and CSF.'}
          </p>

          {state.slice.axis !== 'none' && (
            <details>
              <summary>Intersected visible structures ({intersections.length})</summary>
              <div className="brain-slice-results">
                {intersections.map(id => (
                  <button className="linklike" key={id} onClick={() => state.selectStructure(id)}>
                    {structureById[id].name}
                  </button>
                ))}
                {!intersections.length && <span>No visible triangles intersect this plane.</span>}
              </div>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
