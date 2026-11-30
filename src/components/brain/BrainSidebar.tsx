import { useMemo, useState } from 'react';
import { Search, Eye, EyeOff, Crosshair } from 'lucide-react';
import { layers, searchStructures, structures, structureById } from '../../data/brain/structures';
import { networks } from '../../data/brain/networks';
import { sourceById } from '../../data/brain/sources';
import { useBrainStore, structureAppearance } from '../../services/brain/brainSelectionService';
export type BrowserTab = 'anatomy' | 'layers' | 'networks';
export function BrainSidebar({ tab, setTab }: { tab: BrowserTab; setTab(tab: BrowserTab): void }) {
  const [query, setQuery] = useState('');
  const state = useBrainStore();
  const matches = useMemo(() => searchStructures(query), [query]);
  const select = (id: string) => { state.selectStructure(id, state.multi); state.focusStructure(id); };
  const row = (id: string) => {
    const s = structureById[id];
    const visible = structureAppearance(id, state).visible;
    return <div className={`brain-tree-row ${state.selected.includes(id) ? 'is-selected' : ''}`} key={id}>
      <button className="brain-tree-select" aria-pressed={state.selected.includes(id)} onClick={() => select(id)} title={s.name} data-testid={`structure-${id}`}>
        <i style={{ background: layers.find(l => l.id === s.layerId)?.color }} />{query ? s.name : s.commonName}
      </button>
      <button className="icon-btn" aria-label={`${visible ? 'Hide' : 'Show'} ${s.name}`} onClick={() => {
        if (!visible) { state.setLayer(s.layerId, { visible: true }); if (state.isolated && !state.isolated.includes(id)) state.isolateStructures([]); }
        state.setVisible(id, !visible);
      }}>{visible ? <Eye size={13} /> : <EyeOff size={13} />}</button>
    </div>;
  };
  return <>
    <div className="brain-panel-tabs" aria-label="Anatomical browser sections">{(['anatomy', 'layers', 'networks'] as const).map(t =>
      <button key={t} className={tab === t ? 'is-active' : ''} aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}</div>
    <div className="brain-panel-body">
      {tab === 'anatomy' && <>
        <label className="brain-search"><Search size={15} /><input aria-label="Search brain anatomy" placeholder="Search structures or functions" value={query} onChange={e => setQuery(e.target.value)} /></label>
        <div className="brain-meta">{query ? `${matches.length} matching parcels` : 'Cerebral cortex · 68 parcels'}</div>
        <label className="brain-check"><input type="checkbox" checked={state.multi} onChange={e => useBrainStore.setState({ multi: e.target.checked })} /> Multi-select <span className="dim">or Shift + click</span></label>
        {query ? <div className="brain-results">{matches.map(s => row(s.id))}{!matches.length && <p>No supported cortical parcel matches. Deep structures are not included in this asset.</p>}</div>
          : <div className="brain-tree">{(['left', 'right'] as const).map(side => <details key={side} open>
            <summary>{side === 'left' ? 'Left' : 'Right'} cerebral hemisphere <span>34</span></summary>
            <div className="brain-actions"><button className="btn btn--small btn--ghost" aria-label={`Isolate ${side} hemisphere`} onClick={() => state.isolateStructures(structures.filter(s => s.side === side).map(s => s.id))}>Isolate hemisphere</button><button className="btn btn--small btn--ghost" aria-label={`Highlight ${side} hemisphere`} onClick={() => state.highlightStructures(structures.filter(s => s.side === side).map(s => s.id))}>Highlight</button></div>
            {layers.map(layer => <details key={layer.id} open={state.selected.some(id => structureById[id].side === side && structureById[id].layerId === layer.id) || undefined}>
              <summary><i style={{ background: layer.color }} />{layer.id === 'cingulate' ? 'Cingulate regions' : layer.id === 'insula' ? 'Insula' : `${layer.id[0].toUpperCase()}${layer.id.slice(1)} lobe`}</summary>
              {structures.filter(s => s.side === side && s.layerId === layer.id).map(s => row(s.id))}
            </details>)}
          </details>)}</div>}
      </>}
      {tab === 'layers' && <>
        <h2>Cortical layers</h2><p className="brain-muted">Groups control actual atlas parcels. No deep structures or white-matter layers are included.</p>
        <button className="btn btn--small" onClick={() => { state.resetVisibility(); state.resetMaterials(); }}>Restore all layers</button>
        {layers.map(layer => <section className="brain-layer" key={layer.id}>
          <label className="brain-check"><input type="checkbox" checked={!state.layerHidden[layer.id]} onChange={e => state.setLayer(layer.id, { visible: e.target.checked })} /><i style={{ background: layer.color }} />{layer.name}</label>
          <label className="brain-range">Opacity <output>{Math.round((state.layerOpacity[layer.id] ?? 1)*100)}%</output><input aria-label={`${layer.name} opacity`} type="range" min="0" max="1" step="0.05" value={state.layerOpacity[layer.id] ?? 1} onChange={e => state.setLayer(layer.id, { opacity: +e.target.value })} /></label>
          <div className="brain-actions"><button className="btn btn--small btn--ghost" onClick={() => state.isolateStructures(structures.filter(s => s.layerId === layer.id).map(s => s.id))}>Isolate</button>
            <button className="btn btn--small btn--ghost" onClick={() => { state.setLayer(layer.id, { visible: true, opacity: 1 }); state.isolateStructures([]); }}>Reset layer</button></div>
        </section>)}
      </>}
      {tab === 'networks' && <>
        <h2>Relationships & learning</h2><p className="brain-muted">Associated cortical territories, not patient-specific connectivity. No arbitrary fiber lines are drawn.</p>
        {networks.map(network => <section className={`brain-network ${state.networkId === network.id ? 'is-active' : ''}`} key={network.id}>
          <span className="pill">{network.kind === 'functional' ? 'Functional association' : 'Simplified educational grouping'}</span>
          <h3>{network.name}</h3><p>{network.explanation}</p>
          <button className="btn btn--small" onClick={() => state.highlightNetwork(network.id)}><Crosshair size={13} />Highlight {network.structureIds.length} parcels</button>
          {state.networkId === network.id && <><p className="brain-muted">{network.limitations}</p><ul>{network.structureIds.map(id => <li key={id}><button className="linklike" onClick={() => select(id)}>{structureById[id].name}</button></li>)}</ul><div className="brain-refs">{network.sourceIds.map(id => <a key={id} href={sourceById[id].url} target="_blank" rel="noreferrer">{sourceById[id].title}</a>)}</div></>}
        </section>)}
        <button className="btn btn--small" onClick={() => state.highlightStructures([])}>Clear association overlay</button>
      </>}
      <details className="brain-asset"><summary>Asset, sources & limitations</summary>
        <p>Modified FreeSurfer fsaverage5 pial surfaces with Desikan–Killiany labels: 34 gyral parcels per hemisphere. Atlas anatomy is an average, not an individual brain.</p>
        <p>Labels were transferred with exact sphere vertex correspondence, then triangles assigned by majority vertex label. Boundaries are approximate at this resolution. Unknown medial-wall and corpus-callosum labels are excluded.</p>
        <p>No subcortical nuclei, brainstem, cerebellum, ventricles, tractography, separate sulci or functional-area masks. Gyri may include multiple functional territories. Fading the cortex reveals only other cortical surfaces.</p>
        <p><a href={`${import.meta.env.BASE_URL}brain/README.md`} target="_blank" rel="noreferrer">Provenance & coverage</a> · <a href={`${import.meta.env.BASE_URL}brain/FREESURFER-LICENSE.txt`} target="_blank" rel="noreferrer">FreeSurfer license</a> · <a href={`${import.meta.env.BASE_URL}brain/NILEARN-LICENSE.txt`} target="_blank" rel="noreferrer">Nilearn notice</a></p>
        <p>All or portions of this licensed product (such portions are the “Software”) have been obtained under license from The General Hospital Corporation “MGH” and are subject to the terms in the linked FreeSurfer license. Modified educational visualization; not for clinical use.</p>
      </details>
    </div>
  </>;
}
