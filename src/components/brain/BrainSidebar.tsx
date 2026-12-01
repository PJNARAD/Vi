import { useMemo, useState } from 'react';
import { Bookmark, Crosshair, Eye, EyeOff, FlaskConical, Play, Search, Sparkles, Trash2 } from 'lucide-react';
import {
  corticalPresets,
  corticalStructures,
  dissectionPresets,
  layers,
  searchStructures,
  searchUnavailableStructures,
  structureById,
  structures,
} from '../../data/brain/structures';
import { networks } from '../../data/brain/networks';
import { disorderById, disorders } from '../../data/brain/disorders';
import { guidedTours } from '../../data/brain/tours';
import { sourceById } from '../../data/brain/sources';
import { structureAppearance, useBrainStore } from '../../services/brain/brainSelectionService';
import { usePerceptionLabStore } from './simulations/labStore';
import type { BrainLayerId, RelationshipKind } from '../../types/brain';

export type BrowserTab = 'anatomy' | 'layers' | 'networks' | 'disorders';

const CORTICAL_LAYER_IDS: BrainLayerId[] = ['frontal', 'parietal', 'temporal', 'occipital', 'cingulate', 'insula'];

const KIND_LABELS: Record<RelationshipKind, string> = {
  anatomical: 'Anatomical circuit',
  functional: 'Functional association',
  correlated: 'Correlated system',
  educational: 'Simplified educational grouping',
};

export function BrainSidebar({ tab, setTab }: { tab: BrowserTab; setTab(tab: BrowserTab): void }) {
  const [query, setQuery] = useState('');
  const [disorderFilter, setDisorderFilter] = useState<'all' | 'agnosia' | 'other'>('all');
  const state = useBrainStore();

  const matches = useMemo(() => searchStructures(query), [query]);
  const unavailableMatches = useMemo(() => searchUnavailableStructures(query), [query]);

  const select = (id: string) => {
    state.selectStructure(id, state.multi);
    state.focusStructure(id);
  };

  const row = (id: string) => {
    const s = structureById[id];
    const visible = structureAppearance(id, state).visible;
    const dotColor = layers.find(l => l.id === s.layerId)?.color ?? '#9bb0c9';
    return (
      <div className={`brain-tree-row ${state.selected.includes(id) ? 'is-selected' : ''}`} key={id}>
        <button
          className="brain-tree-select"
          aria-pressed={state.selected.includes(id)}
          onClick={() => select(id)}
          title={s.name}
          data-testid={`structure-${id}`}
        >
          <i style={{ background: dotColor }} />
          {query ? s.name : s.commonName}
        </button>
        <button
          className="icon-btn"
          aria-label={`${visible ? 'Hide' : 'Show'} ${s.name}`}
          onClick={() => {
            if (!visible) {
              state.setLayer(s.layerId, { visible: true });
              if (state.isolated && !state.isolated.includes(id)) state.isolateStructures([]);
            }
            state.setVisible(id, !visible);
          }}
        >
          {visible ? <Eye size={13} /> : <EyeOff size={13} />}
        </button>
      </div>
    );
  };

  const corticalLayers = layers.filter(l => CORTICAL_LAYER_IDS.includes(l.id));
  const subcorticalItems = structures.filter(s => s.systemId === 'subcortex');
  const brainstemItems = structures.filter(s => s.systemId === 'brainstem');
  const cerebellarItems = structures.filter(s => s.systemId === 'cerebellum');
  const ventricularItems = structures.filter(s => s.systemId === 'ventricles');
  const pathwayItems = structures.filter(s => s.systemId === 'pathways');

  const avgCorticalOpacity =
    CORTICAL_LAYER_IDS.reduce((acc, lid) => acc + (state.layerOpacity[lid] ?? 1), 0) / CORTICAL_LAYER_IDS.length;

  const filteredDisorders = disorders.filter(d => {
    const isAgnosia = d.category.toLowerCase().includes('agnosia');
    if (disorderFilter === 'agnosia') return isAgnosia;
    if (disorderFilter === 'other') return !isAgnosia;
    return true;
  });

  return (
    <>
      <div className="brain-panel-tabs" aria-label="Anatomical browser sections">
        {(['anatomy', 'layers', 'networks', 'disorders'] as const).map(t => (
          <button key={t} className={tab === t ? 'is-active' : ''} aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>

      <div className="brain-panel-body">
        {tab === 'anatomy' && (
          <>
            <label className="brain-search">
              <Search size={15} />
              <input
                aria-label="Search brain anatomy"
                placeholder="Search structures, tracts, Brodmann or functions"
                value={query}
                onChange={e => setQuery(e.target.value)}
              />
            </label>
            <div className="brain-meta">
              {query
                ? `${matches.length} matching structures`
                : `Whole brain · ${structures.length} structures (${corticalStructures.length} cortical + 81 deep)`}
            </div>
            <label className="brain-check">
              <input
                type="checkbox"
                checked={state.multi}
                onChange={e => useBrainStore.setState({ multi: e.target.checked })}
              />{' '}
              Multi-select <span className="dim">or Shift + click</span>
            </label>

            {query ? (
              <div className="brain-results">
                {matches.map(s => row(s.id))}
                {unavailableMatches.map(item => (
                  <div className="callout brain-scope-note" key={item.id}>
                    <strong>{item.name} — atlas resolution note</strong>
                    <p>{item.reason}</p>
                    <div className="brain-actions">
                      {item.nearestStructureIds.map(rid => (
                        <button key={rid} className="btn btn--small btn--ghost" onClick={() => select(rid)}>
                          Inspect {structureById[rid]?.commonName}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                {!matches.length && !unavailableMatches.length && (
                  <p className="brain-muted">
                    No matching cortical, subcortical, brainstem, cerebellar, ventricular, or pathway structure found. Try searching by lobe,
                    nucleus, tract (e.g., “hippocampus”, “arcuate”, “thalamus”), or function (e.g., “memory”, “speech”, “vision”).
                  </p>
                )}
              </div>
            ) : (
              <>
                <div className="brain-tree">
                  {(['left', 'right'] as const).map(side => (
                    <details key={side} open>
                      <summary>
                        {side === 'left' ? 'Left' : 'Right'} cerebral hemisphere <span>34</span>
                      </summary>
                      <div className="brain-actions">
                        <button
                          className="btn btn--small btn--ghost"
                          aria-label={`Isolate ${side} hemisphere`}
                          onClick={() => state.isolateStructures(corticalStructures.filter(s => s.side === side).map(s => s.id))}
                        >
                          Isolate hemisphere
                        </button>
                        <button
                          className="btn btn--small btn--ghost"
                          aria-label={`Highlight ${side} hemisphere`}
                          onClick={() => state.highlightStructures(corticalStructures.filter(s => s.side === side).map(s => s.id))}
                        >
                          Highlight
                        </button>
                      </div>
                      {corticalLayers.map(layer => (
                        <details
                          key={layer.id}
                          open={
                            state.selected.some(
                              id => structureById[id]?.side === side && structureById[id]?.layerId === layer.id,
                            ) || undefined
                          }
                        >
                          <summary>
                            <i style={{ background: layer.color }} />
                            {layer.id === 'cingulate'
                              ? 'Cingulate regions'
                              : layer.id === 'insula'
                                ? 'Insula'
                                : `${layer.id[0].toUpperCase()}${layer.id.slice(1)} lobe`}
                          </summary>
                          {corticalStructures.filter(s => s.side === side && s.layerId === layer.id).map(s => row(s.id))}
                        </details>
                      ))}
                    </details>
                  ))}

                  <details open={state.selected.some(id => structureById[id]?.systemId === 'subcortex') || undefined}>
                    <summary>
                      Subcortical &amp; limbic nuclei <span>{subcorticalItems.length}</span>
                    </summary>
                    <div className="brain-actions">
                      <button
                        className="btn btn--small btn--ghost"
                        onClick={() => {
                          state.setCorticalPeel(0.14);
                          state.highlightStructures(subcorticalItems.map(s => s.id));
                        }}
                      >
                        Reveal inside glass cortex
                      </button>
                      <button
                        className="btn btn--small btn--ghost"
                        onClick={() => state.isolateStructures(subcorticalItems.map(s => s.id))}
                      >
                        Isolate nuclei
                      </button>
                    </div>
                    <details>
                      <summary>Diencephalon &amp; epithalamus</summary>
                      {subcorticalItems
                        .filter(s => /thalamus|hypothalamus|mammillary|habenula|optic-chiasm/.test(s.id) && !s.id.includes('subthalamic'))
                        .map(s => row(s.id))}
                    </details>
                    <details>
                      <summary>Basal ganglia &amp; midbrain nuclei</summary>
                      {subcorticalItems
                        .filter(s => /caudate|putamen|pallidum|accumbens|subthalamic|substantia-nigra|red-nucleus/.test(s.id))
                        .map(s => row(s.id))}
                    </details>
                    <details>
                      <summary>Hippocampus &amp; amygdala</summary>
                      {subcorticalItems.filter(s => /hippocampus|amygdala/.test(s.id)).map(s => row(s.id))}
                    </details>
                  </details>

                  <details
                    open={
                      state.selected.some(id => ['brainstem', 'cerebellum'].includes(structureById[id]?.systemId ?? '')) ||
                      undefined
                    }
                  >
                    <summary>
                      Brainstem &amp; cerebellum <span>{brainstemItems.length + cerebellarItems.length}</span>
                    </summary>
                    <div className="brain-actions">
                      <button
                        className="btn btn--small btn--ghost"
                        onClick={() => state.isolateStructures([...brainstemItems, ...cerebellarItems].map(s => s.id))}
                      >
                        Isolate posterior fossa
                      </button>
                    </div>
                    <details open>
                      <summary>Brainstem divisions (3)</summary>
                      {brainstemItems.map(s => row(s.id))}
                    </details>
                    <details>
                      <summary>Cerebellar lobes, vermis &amp; deep nuclei (13)</summary>
                      {cerebellarItems.map(s => row(s.id))}
                    </details>
                  </details>

                  <details open={state.selected.some(id => structureById[id]?.systemId === 'ventricles') || undefined}>
                    <summary>
                      Ventricular system &amp; choroid <span>{ventricularItems.length}</span>
                    </summary>
                    <div className="brain-actions">
                      <button className="btn btn--small btn--ghost" onClick={() => state.applyDissectionPreset('ventricular-cast')}>
                        Show CSF cast in glass brain
                      </button>
                    </div>
                    {ventricularItems.map(s => row(s.id))}
                  </details>

                  <details open={state.selected.some(id => structureById[id]?.systemId === 'pathways') || undefined}>
                    <summary>
                      White-matter pathways <span>{pathwayItems.length}</span>
                    </summary>
                    <div className="brain-actions">
                      <button className="btn btn--small btn--ghost" onClick={() => state.applyDissectionPreset('connectome-pathways')}>
                        Reveal connectome
                      </button>
                      <button className="btn btn--small btn--ghost" onClick={() => state.isolateStructures(pathwayItems.map(s => s.id))}>
                        Isolate tracts
                      </button>
                    </div>
                    <details>
                      <summary>Commissural tracts (8)</summary>
                      {pathwayItems.filter(s => /wm-cc-|forceps|commissure/.test(s.id)).map(s => row(s.id))}
                    </details>
                    <details>
                      <summary>Association &amp; limbic tracts (12)</summary>
                      {pathwayItems.filter(s => /arcuate|slf2|ifof|ilf|uncinate|cingulum|fornix/.test(s.id)).map(s => row(s.id))}
                    </details>
                    <details>
                      <summary>Projection &amp; cerebellar tracts (11)</summary>
                      {pathwayItems.filter(s => /corticospinal|radiation|wm-mcp/.test(s.id)).map(s => row(s.id))}
                    </details>
                  </details>

                  <details>
                    <summary>
                      Classical functional territories <span>{corticalPresets.length}</span>
                    </summary>
                    <p className="brain-muted">
                      Gyral-parcel approximations of classic functional areas (explicitly distinguished from cytoarchitectonic borders).
                    </p>
                    {corticalPresets.map(cp => (
                      <div key={cp.id} style={{ padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
                        <strong style={{ fontSize: 11 }}>{cp.name}</strong>
                        <p className="brain-muted">{cp.caveat}</p>
                        <button
                          className="btn btn--small btn--ghost"
                          onClick={() => state.highlightNetwork(cp.structureIds)}
                        >
                          Highlight ({cp.structureIds.length})
                        </button>
                      </div>
                    ))}
                  </details>
                </div>
              </>
            )}
          </>
        )}

        {tab === 'layers' && (
          <>
            <h2>Dissection &amp; layers</h2>
            <p className="brain-muted">
              Peel cortical lobes like translucent glass to inspect deep nuclei, ventricles, and white-matter pathways underneath.
            </p>
            <div className="brain-presets">
              {dissectionPresets.map(p => (
                <button
                  key={p.id}
                  type="button"
                  className="brain-preset-card"
                  onClick={() => state.applyDissectionPreset(p.id)}
                  data-testid={`preset-${p.id}`}
                >
                  <strong>{p.name}</strong>
                  <span>{p.description}</span>
                </button>
              ))}
            </div>

            <section className="brain-layer">
              <label className="brain-range">
                Cortical peel (all 6 lobes) <output>{Math.round(avgCorticalOpacity * 100)}%</output>
                <input
                  aria-label="Cortical peel opacity"
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={Number(avgCorticalOpacity.toFixed(2))}
                  onChange={e => state.setCorticalPeel(+e.target.value)}
                />
              </label>
              <label className="brain-check">
                <input
                  type="checkbox"
                  checked={state.animatePathways}
                  onChange={e => useBrainStore.setState({ animatePathways: e.target.checked })}
                />
                Animate pathway signal pulses
              </label>
              <label className="brain-check">
                <input
                  type="checkbox"
                  checked={state.showLabels3D}
                  onChange={e => useBrainStore.setState({ showLabels3D: e.target.checked })}
                />
                Show 3D floating landmark pins
              </label>
              <button
                className="btn btn--small"
                onClick={() => {
                  state.resetVisibility();
                  state.resetMaterials();
                }}
              >
                Restore all layers
              </button>
            </section>

            {layers.map(layer => (
              <section className="brain-layer" key={layer.id}>
                <label className="brain-check">
                  <input
                    type="checkbox"
                    checked={!state.layerHidden[layer.id]}
                    onChange={e => state.setLayer(layer.id, { visible: e.target.checked })}
                  />
                  <i style={{ background: layer.color }} />
                  {layer.name}
                </label>
                <label className="brain-range">
                  Opacity <output>{Math.round((state.layerOpacity[layer.id] ?? 1) * 100)}%</output>
                  <input
                    aria-label={`${layer.name} opacity`}
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={state.layerOpacity[layer.id] ?? 1}
                    onChange={e => state.setLayer(layer.id, { opacity: +e.target.value })}
                  />
                </label>
                <div className="brain-actions">
                  <button
                    className="btn btn--small btn--ghost"
                    onClick={() => state.isolateStructures(structures.filter(s => s.layerId === layer.id).map(s => s.id))}
                  >
                    Isolate
                  </button>
                  <button
                    className="btn btn--small btn--ghost"
                    onClick={() => {
                      state.setLayer(layer.id, { visible: true, opacity: 1 });
                      state.isolateStructures([]);
                    }}
                  >
                    Reset layer
                  </button>
                </div>
              </section>
            ))}
          </>
        )}

        {tab === 'networks' && (
          <>
            <h2>Guided tours &amp; circuits</h2>
            <p className="brain-muted">
              Step through curated 3D dissections or highlight anatomical and functional systems with directional tract flow.
            </p>

            <div className="brain-tours-list">
              {guidedTours.map(tour => {
                const isRunning = state.activeTour?.tourId === tour.id;
                return (
                  <article key={tour.id} className={`brain-tour-card ${isRunning ? 'is-active' : ''}`}>
                    <div className="brain-tour-card__head">
                      <span className="pill">{tour.durationLabel}</span>
                      <span className="brain-muted">{tour.steps.length} steps</span>
                    </div>
                    <h3>{tour.title}</h3>
                    <p>{tour.subtitle}</p>
                    <button
                      className="btn btn--small"
                      onClick={() => state.startTour(tour.id, 0)}
                      data-testid={`start-${tour.id}`}
                    >
                      <Play size={12} /> {isRunning ? 'Restart tour' : 'Start 3D tour'}
                    </button>
                  </article>
                );
              })}
            </div>

            <section className="brain-layer">
              <div className="brain-actions" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>Saved views ({state.bookmarks.length})</strong>
                <button className="btn btn--small btn--ghost" onClick={() => state.addBookmark()}>
                  <Bookmark size={12} /> Save view
                </button>
              </div>
              {state.bookmarks.length > 0 ? (
                <div className="brain-bookmarks">
                  {state.bookmarks.map(bm => (
                    <div key={bm.id} className="brain-bookmark-item">
                      <button className="linklike" onClick={() => state.applyBookmark(bm.id)}>
                        {bm.label}
                      </button>
                      <button
                        className="icon-btn"
                        aria-label={`Remove bookmark ${bm.label}`}
                        onClick={() => state.removeBookmark(bm.id)}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="brain-muted">Save custom selections, slices, or dissections into your own study sequence.</p>
              )}
            </section>

            <h2 style={{ marginTop: 16 }}>Circuits &amp; networks ({networks.length})</h2>
            <p className="brain-muted">
              Labels explicitly distinguish anatomical fiber circuits, functional networks, and educational groupings.
            </p>
            {networks.map(network => {
              const hasDeep = network.structureIds.some(id => structureById[id].systemId !== 'cortex');
              return (
                <section
                  className={`brain-network ${state.networkId === network.id ? 'is-active' : ''}`}
                  key={network.id}
                  data-testid={`network-${network.id}`}
                >
                  <span className="pill">{KIND_LABELS[network.kind]}</span>
                  <h3>{network.name}</h3>
                  <p>{network.explanation}</p>
                  <div className="brain-actions">
                    <button
                      className="btn btn--small"
                      onClick={() => {
                        state.highlightNetwork(network.id);
                        if (hasDeep) state.setCorticalPeel(0.24);
                      }}
                    >
                      <Crosshair size={13} />
                      Highlight {network.structureIds.length} structures
                    </button>
                  </div>
                  {state.networkId === network.id && (
                    <>
                      {network.flowSummary && <p className="brain-muted">{network.flowSummary}</p>}
                      {network.edges && network.edges.length > 0 && (
                        <div className="brain-edges">
                          <h4>Circuit pathway flow</h4>
                          <ul>
                            {network.edges.map((e, i) => {
                              const fromLabel = network.nodes?.find(n => n.id === e.from)?.label ?? e.from;
                              const toLabel = network.nodes?.find(n => n.id === e.to)?.label ?? e.to;
                              return (
                                <li key={i}>
                                  <strong>
                                    {fromLabel} {e.bidirectional ? '↔' : '→'} {toLabel}
                                  </strong>{' '}
                                  <span className="pill">{e.kind}</span>
                                  <div className="brain-muted">{e.label}</div>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      )}
                      <p className="brain-muted">{network.limitations}</p>
                      <ul>
                        {network.structureIds.map(id => (
                          <li key={id}>
                            <button className="linklike" onClick={() => select(id)}>
                              {structureById[id].name}
                            </button>
                          </li>
                        ))}
                      </ul>
                      <div className="brain-refs">
                        {network.sourceIds.map(id => (
                          <a key={id} href={sourceById[id].url} target="_blank" rel="noreferrer">
                            {sourceById[id].title}
                          </a>
                        ))}
                      </div>
                    </>
                  )}
                </section>
              );
            })}
            <button className="btn btn--small" onClick={() => state.highlightStructures([])}>
              Clear association overlay
            </button>
          </>
        )}

        {tab === 'disorders' && (
          <>
            <h2>Syndrome &amp; Agnosia Explorer</h2>
            <div className="callout callout--warn" style={{ marginBottom: 12 }}>
              <strong>Educational neuroscience guide only.</strong> Not for medical diagnosis, clinical interpretation, or self-assessment.
            </div>
            <div className="brain-actions">
              <button
                className={`btn btn--small ${disorderFilter === 'all' ? 'is-active' : 'btn--ghost'}`}
                onClick={() => setDisorderFilter('all')}
              >
                All ({disorders.length})
              </button>
              <button
                className={`btn btn--small ${disorderFilter === 'agnosia' ? 'is-active' : 'btn--ghost'}`}
                onClick={() => setDisorderFilter('agnosia')}
              >
                Agnosias
              </button>
              <button
                className={`btn btn--small ${disorderFilter === 'other' ? 'is-active' : 'btn--ghost'}`}
                onClick={() => setDisorderFilter('other')}
              >
                Language, Memory &amp; Action
              </button>
            </div>

            {filteredDisorders.map(d => {
              const isActive = state.activeDisorderId === d.id || d.subtypes?.some(sub => sub.id === state.activeDisorderId);
              const activeRecord = d.subtypes?.find(sub => sub.id === state.activeDisorderId) ?? d;
              return (
                <section
                  key={d.id}
                  className={`brain-network brain-disorder ${isActive ? 'is-active' : ''}`}
                  data-testid={`disorder-${d.id}`}
                >
                  <span className="pill">{d.category}</span>
                  <h3>{d.name}</h3>
                  <p>{activeRecord.overview}</p>
                  <div className="brain-actions">
                    <button
                      className="btn btn--small"
                      onClick={() => state.exploreDisorder(d.id, state.compareDisorderId)}
                    >
                      <Sparkles size={12} /> Explore in 3D ({d.affectedStructureIds.length})
                    </button>
                    <button
                      className="btn btn--small btn--ghost"
                      onClick={() => {
                        state.exploreDisorder(d.id, state.compareDisorderId);
                        usePerceptionLabStore.getState().open(d.id);
                      }}
                      data-testid={`experience-${d.id}`}
                      title="Open the interactive perception demonstration for this condition"
                    >
                      <FlaskConical size={12} /> Experience the perception
                    </button>
                    {isActive && (
                      <button className="btn btn--small btn--ghost" onClick={() => state.exploreDisorder(null)}>
                        Clear
                      </button>
                    )}
                  </div>

                  {d.subtypes && d.subtypes.length > 0 && (
                    <div className="brain-subtypes">
                      <span className="brain-muted">Compare classical subtypes:</span>
                      <div className="brain-actions">
                        {d.subtypes.map(sub => (
                          <button
                            key={sub.id}
                            className={`btn btn--small ${state.activeDisorderId === sub.id ? 'is-active' : 'btn--ghost'}`}
                            onClick={() => state.exploreDisorder(sub.id, state.compareDisorderId)}
                          >
                            {sub.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {isActive && (
                    <div className="brain-disorder-details">
                      <label className="brain-compare-select">
                        Compare in 3D with:
                        <select
                          aria-label={`Compare ${d.name} with another syndrome`}
                          value={state.compareDisorderId ?? ''}
                          onChange={e => state.exploreDisorder(activeRecord.id, e.target.value || null)}
                        >
                          <option value="">None (single syndrome)</option>
                          {disorders
                            .filter(other => other.id !== d.id)
                            .map(other => (
                              <option key={other.id} value={other.id}>
                                {other.name} (coral highlight)
                              </option>
                            ))}
                        </select>
                      </label>

                      {state.compareDisorderId && disorderById[state.compareDisorderId] && (
                        <p className="brain-muted">
                          Showing <strong>{activeRecord.name}</strong> in cyan and{' '}
                          <strong>{disorderById[state.compareDisorderId].name}</strong> in coral.
                        </p>
                      )}

                      {activeRecord.recognitionVsSensation && (
                        <>
                          <h4>Recognition vs. elementary sensation</h4>
                          <p>{activeRecord.recognitionVsSensation}</p>
                        </>
                      )}

                      <h4>Typical perceptual &amp; cognitive features</h4>
                      <ul>
                        {activeRecord.symptoms.map((sym, i) => (
                          <li key={i}>
                            {sym.description}
                            {sym.qualifiers?.length ? <span className="brain-muted"> ({sym.qualifiers.join('; ')})</span> : null}
                          </li>
                        ))}
                      </ul>

                      {activeRecord.educationalExamples && activeRecord.educationalExamples.length > 0 && (
                        <div className="callout">
                          <strong>{activeRecord.educationalExamples[0].title}:</strong>{' '}
                          {activeRecord.educationalExamples[0].description}
                        </div>
                      )}

                      <h4>Associated regions &amp; white-matter tracts</h4>
                      <div className="brain-neighbors">
                        {activeRecord.affectedStructureIds.map(sid => (
                          <button key={sid} className="linklike" onClick={() => select(sid)}>
                            {structureById[sid]?.commonName}
                          </button>
                        ))}
                      </div>

                      {activeRecord.establishedVsSimplified && (
                        <>
                          <h4>Established science vs. simplified maps</h4>
                          <p className="brain-muted">
                            <strong>Established:</strong> {activeRecord.establishedVsSimplified.established}
                          </p>
                          <p className="brain-muted">
                            <strong>Why lesion maps oversimplify:</strong> {activeRecord.establishedVsSimplified.simplified}
                          </p>
                        </>
                      )}

                      <h4>Limitations &amp; non-diagnostic scope</h4>
                      <ul>
                        {activeRecord.limitations.map((lim, i) => (
                          <li key={i}>{lim}</li>
                        ))}
                      </ul>

                      <div className="brain-refs">
                        {activeRecord.references.map(ref => (
                          <a key={ref.id} href={ref.url} target="_blank" rel="noreferrer">
                            {ref.title}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </section>
              );
            })}
          </>
        )}

        <details className="brain-asset">
          <summary>Assets, atlases &amp; limitations</summary>
          <p>
            Co-registered in FreeSurfer MNI305 RAS space: <strong>68</strong> Desikan–Killiany cortical parcels (
            <code>fsaverage5</code>), <strong>28</strong> subcortical &amp; limbic nuclei (FreeSurfer <code>aseg</code> + Pauli et al.{' '}
            <code>CIT168</code>), <strong>3</strong> brainstem divisions, <strong>13</strong> cerebellar lobular &amp; deep nuclear
            structures (Diedrichsen <code>SUIT</code>), <strong>6</strong> ventricular &amp; choroid structures, and{' '}
            <strong>31</strong> probabilistic white-matter pathways (Warrington et al. <code>XTRACT</code> HCP), plus a registered 2.5 mm{' '}
            <code>fsaverage</code> T1 + <code>aseg</code> cross-section volume.
          </p>
          <p>
            Population-average MRI and tractography templates smooth individual sulcal, vascular, and functional variation. Cranial nerves,
            cerebral vasculature, meninges, spinal cord, and microscopic cytoarchitectonic laminae (Brodmann boundaries) are not segmented as
            separate meshes.
          </p>
          <p>
            <a href={`${import.meta.env.BASE_URL}brain/README.md`} target="_blank" rel="noreferrer">
              Provenance &amp; coverage
            </a>{' '}
            ·{' '}
            <a href={`${import.meta.env.BASE_URL}brain/FREESURFER-LICENSE.txt`} target="_blank" rel="noreferrer">
              FreeSurfer
            </a>{' '}
            ·{' '}
            <a href={`${import.meta.env.BASE_URL}brain/CIT168-LICENSE.txt`} target="_blank" rel="noreferrer">
              CIT168 (CC BY 4.0)
            </a>{' '}
            ·{' '}
            <a href={`${import.meta.env.BASE_URL}brain/DIEDRICHSEN-SUIT-LICENSE.txt`} target="_blank" rel="noreferrer">
              SUIT (CC BY 4.0)
            </a>{' '}
            ·{' '}
            <a href={`${import.meta.env.BASE_URL}brain/XTRACT-HCP-LICENSE.txt`} target="_blank" rel="noreferrer">
              XTRACT (CC BY 4.0)
            </a>
          </p>
          <p>
            Portions obtained under license from The General Hospital Corporation (“MGH”) under the FreeSurfer license. Educational
            visualization only; never for clinical diagnosis.
          </p>
        </details>
      </div>
    </>
  );
}
