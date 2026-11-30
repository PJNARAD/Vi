import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useBrainStore } from '../../services/brain/brainSelectionService';
import { structureById } from '../../data/brain/structures';
import { viewLabels } from '../../scenes/brain/BrainCamera';
import type { BrainView, SliceAxis } from '../../types/brain';
export function BrainToolbar({ intersections }: { intersections: string[] }) {
  const state = useBrainStore();
  const [slicing, setSlicing] = useState(false);
  const [reset, setReset] = useState(false);
  return <div className="brain-toolbar">
    <div className="brain-toolbar-row">
      <label>View <select aria-label="Anatomical camera view" value={state.camera.view} onChange={e => state.setView(e.target.value as BrainView)}>{Object.entries(viewLabels).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
      <button className={`btn btn--small ${slicing ? 'is-active' : ''}`} aria-expanded={slicing} onClick={() => setSlicing(!slicing)}>Surface cutaway {state.slice.axis !== 'none' ? '●' : ''}</button>
      {state.isolated && <button className="btn btn--small" onClick={() => state.isolateStructures([])}>Exit isolation</button>}
      <button className="btn btn--small btn--ghost" onClick={() => setReset(!reset)} aria-expanded={reset}><RotateCcw size={13} />Reset…</button>
    </div>
    {state.camera.view === 'medial' && <p className="brain-muted">Right hemisphere, viewed from its medial side. The left hemisphere is hidden; use Exit isolation to restore it.</p>}
    {reset && <div className="brain-toolbar-row brain-reset">
      <button className="btn btn--small" onClick={state.resetSelection}>Selection</button><button className="btn btn--small" onClick={state.resetVisibility}>Visibility</button><button className="btn btn--small" onClick={state.resetMaterials}>Materials</button><button className="btn btn--small" onClick={state.resetCamera}>Camera</button><button className="btn btn--small" onClick={() => { state.resetBrainView(); setReset(false); }}>Reset entire brain</button>
    </div>}
    {slicing && <div className="brain-slice-controls">
      <div className="brain-toolbar-row"><label>Plane <select aria-label="Slice plane" value={state.slice.axis} onChange={e => state.setSlice({ axis: e.target.value as SliceAxis })}><option value="none">Off</option><option value="sagittal">Sagittal (L ↔ R)</option><option value="coronal">Coronal (P ↔ A)</option><option value="axial">Axial (I ↔ S)</option></select></label>
        <label className="brain-check"><input type="checkbox" checked={state.slice.flipped} onChange={e => state.setSlice({ flipped: e.target.checked })} />Reverse cut</label>
        <button className="btn btn--small btn--ghost" onClick={() => state.setSlice({ position: 0, flipped: false })}>Center slice</button>
      </div>
      <label className="brain-range">{state.slice.axis === 'sagittal' ? 'R' : state.slice.axis === 'coronal' ? 'A' : 'S'} coordinate <output>{(state.slice.position * 60).toFixed(0)} mm · atlas RAS origin</output><input aria-label="Slice position" disabled={state.slice.axis === 'none'} type="range" min="-2" max="2" step="0.01" value={state.slice.position} onChange={e => state.setSlice({ position: +e.target.value })} /></label>
      <p className="brain-muted">Real surface clipping only. Cut edges are open: there is no internal tissue volume, filled section or deep anatomy.</p>
      {state.slice.axis !== 'none' && <details><summary>Intersected visible parcels ({intersections.length})</summary><div className="brain-slice-results">{intersections.map(id => <button className="linklike" key={id} onClick={() => state.selectStructure(id)}>{structureById[id].name}</button>)}{!intersections.length && <span>No visible triangles intersect this plane.</span>}</div></details>}
    </div>}
  </div>;
}
