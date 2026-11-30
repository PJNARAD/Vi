import { useState } from 'react';
import { Crosshair, EyeOff, Scan, Columns2 } from 'lucide-react';
import { structureById, layers } from '../../data/brain/structures';
import { sourceById } from '../../data/brain/sources';
import { networks } from '../../data/brain/networks';
import { useBrainStore } from '../../services/brain/brainSelectionService';
export function BrainInfoPanel() {
  const [detailed, setDetailed] = useState(false);
  const state = useBrainStore();
  const s = structureById[state.selected.at(-1) ?? ''];
  if (!s) return <div className="brain-panel-body brain-welcome">
    <span className="eyebrow">Anatomy / atlas edition</span><h2>From surface to structure.</h2>
    <p>Choose a cortical parcel in the model or browser to inspect its anatomy, associations and neighbors.</p>
    <div className="brain-number">68 <span>independent cortical parcels</span></div>
    <p>This is a real folded cortical-surface atlas—not a complete segmented whole brain.</p>
    <ul><li>Orbit to explore both hemispheres.</li><li>Shift + click to study multiple parcels.</li><li>Use medial view to reveal the inner cortical surface.</li><li>Try a surface cutaway in the slice controls.</li></ul>
    <div className="callout callout--warn">Educational use only. Not a clinical tool or diagnostic model.</div>
  </div>;
  return <div className="brain-panel-body">
    <div className="brain-breadcrumb">Cerebrum / {s.side} hemisphere / {s.layerId} /</div>
    <span className="eyebrow">Selected anatomy</span><h2 data-testid="brain-selected-name">{s.name}</h2>
    <div className="brain-tags"><span className="pill">{s.side}</span><span className="pill">Cortical parcel</span></div>
    {state.selected.length > 1 && <details open className="brain-selected-list"><summary>{state.selected.length} selected structures</summary>{state.selected.map(id => <button key={id} className="linklike" onClick={() => { state.selectStructure(id); state.focusStructure(id); }}>{structureById[id].name}</button>)}</details>}
    <div className="brain-actions brain-selection-actions">
      <button className="btn btn--small" onClick={() => state.focusStructure(s.id)}><Crosshair size={13} />Focus</button>
      <button className="btn btn--small" onClick={() => state.isolateStructures(state.selected)}><Scan size={13} />Isolate selection</button>
      <button className="btn btn--small" onClick={() => state.compare(s.id)}><Columns2 size={13} />Compare L / R</button>
      <button className="btn btn--small btn--ghost" onClick={() => state.setVisible(s.id, !!state.hidden[s.id])}><EyeOff size={13} />{state.hidden[s.id] ? 'Show' : 'Hide'} parcel</button>
    </div>
    <label className="brain-range">Parcel opacity <output>{Math.round((state.opacity[s.id] ?? 1)*100)}%</output><input aria-label="Selected parcel opacity" type="range" min="0" max="1" step="0.05" value={state.opacity[s.id] ?? 1} onChange={e => state.setStructureOpacity(s.id, +e.target.value)} /></label>
    <label className="brain-check"><input type="checkbox" checked={state.dimSurroundings} onChange={e => useBrainStore.setState({ dimSurroundings: e.target.checked })} />Fade surrounding cortex</label>
    <div className="brain-reading" aria-label="Reading mode"><button aria-pressed={!detailed} className={!detailed ? 'is-active' : ''} onClick={() => setDetailed(false)}>Quick overview</button><button aria-pressed={detailed} className={detailed ? 'is-active' : ''} onClick={() => setDetailed(true)}>Detailed explanation</button></div>
    <section className="brain-info-section"><h3>Overview</h3><p>{s.summary}</p></section>
    <section className="brain-info-section"><h3>Anatomical location</h3><p>{s.location}</p></section>
    {detailed && <>
      <dl className="brain-facts"><dt>Common name</dt><dd>{s.commonName}</dd><dt>Category</dt><dd>{s.category}</dd><dt>Laterality</dt><dd>{s.side}</dd><dt>Parent region</dt><dd>{s.side} hemisphere / {layers.find(l => l.id === s.layerId)?.name}</dd><dt>Stable ID</dt><dd><code>{s.id}</code></dd></dl>
      <section className="brain-info-section"><h3>Main functions & cognition</h3><p>{s.cognitive}</p></section>
      <section className="brain-info-section"><h3>Sensory associations</h3><p>{s.sensory}</p></section>
      <section className="brain-info-section"><h3>Motor associations</h3><p>{s.motor}</p></section>
      <section className="brain-info-section"><h3>Anatomical connections</h3><p>{s.connections}</p></section>
      <section className="brain-info-section"><h3>Nearby surface parcels</h3><p className="brain-muted">Shared mesh-boundary neighbors, not fiber connections.</p><div className="brain-neighbors">{s.neighborIds.map(id => <button className="linklike" key={id} onClick={() => { state.selectStructure(id); state.focusStructure(id); }}>{structureById[id].commonName}</button>)}</div></section>
      <section className="brain-info-section"><h3>Learning topics</h3><p>{s.topics.join(' · ')}</p></section>
    </>}
    <section className="brain-info-section"><h3>Explore related systems</h3><div className="brain-actions">{networks.filter(n => n.structureIds.includes(s.id)).map(n => <button className="btn btn--small btn--ghost" key={n.id} onClick={() => state.highlightNetwork(n.id)}>{n.name}</button>)}</div><p className="brain-muted">Cyan indicates educational associations; gold indicates selection. Neither indicates injury.</p></section>
    <section className="brain-info-section"><h3>References</h3><div className="brain-refs">{s.sourceIds.map(id => <a key={id} href={sourceById[id].url} target="_blank" rel="noreferrer">{sourceById[id].title}</a>)}</div></section>
    <div className="callout">A gyral atlas parcel is not an exact functional area. Complex functions depend on distributed, interacting systems. Individual anatomy and lateralization vary.</div>
  </div>;
}
