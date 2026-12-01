import { Columns2, Crosshair, EyeOff, Layers, Play, Scan, Scissors, Sparkles } from 'lucide-react';
import { layers, structureById, systems } from '../../data/brain/structures';
import { sourceById } from '../../data/brain/sources';
import { networks } from '../../data/brain/networks';
import { disorders } from '../../data/brain/disorders';
import { useBrainStore } from '../../services/brain/brainSelectionService';
import { usePerceptionLabStore } from './simulations/labStore';
import type { BrowserTab } from './BrainSidebar';
import { RelatedConcepts } from '../discovery/RelatedConcepts';

export function BrainInfoPanel({ onOpenTab }: { onOpenTab?: (tab: BrowserTab) => void }) {
  const state = useBrainStore();
  const level = state.readingLevel;
  const s = structureById[state.selected.at(-1) ?? ''];

  if (!s) {
    return (
      <div className="brain-panel-body brain-welcome">
        <span className="eyebrow">Whole-brain &amp; circuit edition</span>
        <h2>From folded cortex to deep circuits.</h2>
        <p>
          Select any cortical gyrus, subcortical nucleus, brainstem division, cerebellar lobe, ventricle, or white-matter tract in 3D or via
          the anatomy browser.
        </p>
        <div className="brain-number">
          149 <span>co-registered 3D anatomical structures</span>
        </div>
        <div className="brain-actions">
          <button className="btn btn--small" onClick={() => state.applyDissectionPreset('glass-subcortex')}>
            <Layers size={13} /> Peel glass cortex
          </button>
          <button className="btn btn--small" onClick={() => state.startTour('tour-visual-agnosia', 0)}>
            <Play size={13} /> Visual &amp; agnosia tour
          </button>
          <button
            className="btn btn--small btn--ghost"
            onClick={() => {
              state.exploreDisorder('visual-agnosia');
              onOpenTab?.('disorders');
            }}
          >
            <Sparkles size={13} /> Agnosia explorer
          </button>
        </div>
        <ul>
          <li>Drag to orbit; Shift + click to compare multiple structures.</li>
          <li>Peel cortical opacity in Layers to see basal ganglia, thalamus &amp; tracts.</li>
          <li>Switch cutaway slices between 3D surfaces, T1 MRI &amp; segmentation.</li>
          <li>Explore agnosia, aphasia, amnesia, apraxia &amp; neglect in Disorders.</li>
        </ul>
        <RelatedConcepts module="brain" />
        <div className="callout callout--warn">
          Educational neuroscience instrument only. Never use for medical diagnosis or clinical decision-making.
        </div>
      </div>
    );
  }

  const sysName = systems.find(sys => sys.id === s.systemId)?.name ?? 'Brain';
  const sideLabel = s.side === 'midline' ? 'midline' : `${s.side} hemisphere`;
  const relatedDisorders = disorders.filter(
    d => d.affectedStructureIds.includes(s.id) || d.subtypes?.some(sub => sub.affectedStructureIds.includes(s.id)),
  );
  const relatedNetworks = networks.filter(n => n.structureIds.includes(s.id));

  const overviewText =
    level === 'beginner'
      ? s.levels.beginner
      : level === 'intermediate'
        ? s.levels.intermediate
        : s.levels.advanced;

  return (
    <div className="brain-panel-body">
      <div className="brain-breadcrumb">
        {sysName} / {sideLabel} / {s.layerId} /
      </div>
      <span className="eyebrow">Selected anatomy</span>
      <h2 data-testid="brain-selected-name">{s.name}</h2>
      <div className="brain-tags">
        <span className="pill">{s.side}</span>
        <span className="pill">{s.category}</span>
      </div>

      {state.selected.length > 1 && (
        <details open className="brain-selected-list">
          <summary>{state.selected.length} selected structures</summary>
          {state.selected.map(id => (
            <button
              key={id}
              className="linklike"
              onClick={() => {
                state.selectStructure(id);
                state.focusStructure(id);
              }}
            >
              {structureById[id].name}
            </button>
          ))}
        </details>
      )}

      <div className="brain-actions brain-selection-actions">
        <button className="btn btn--small" onClick={() => state.focusStructure(s.id)}>
          <Crosshair size={13} />
          Focus
        </button>
        <button className="btn btn--small" onClick={() => state.isolateStructures(state.selected)}>
          <Scan size={13} />
          Isolate selection
        </button>
        <button className="btn btn--small" onClick={() => state.compare(s.id)}>
          <Columns2 size={13} />
          Compare L / R
        </button>
        <button className="btn btn--small btn--ghost" onClick={() => state.sliceAtStructure(s.id, 'coronal')}>
          <Scissors size={13} />
          Slice here
        </button>
        <button className="btn btn--small btn--ghost" onClick={() => state.setVisible(s.id, !!state.hidden[s.id])}>
          <EyeOff size={13} />
          {state.hidden[s.id] ? 'Show' : 'Hide'} structure
        </button>
      </div>

      <label className="brain-range">
        Structure opacity <output>{Math.round((state.opacity[s.id] ?? 1) * 100)}%</output>
        <input
          aria-label="Selected parcel opacity"
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={state.opacity[s.id] ?? 1}
          onChange={e => state.setStructureOpacity(s.id, +e.target.value)}
        />
      </label>
      <label className="brain-check">
        <input
          type="checkbox"
          checked={state.dimSurroundings}
          onChange={e => useBrainStore.setState({ dimSurroundings: e.target.checked })}
        />
        Fade surrounding cortex
      </label>

      <div className="brain-reading" aria-label="Reading mode">
        <button
          aria-pressed={level === 'beginner'}
          className={level === 'beginner' ? 'is-active' : ''}
          onClick={() => useBrainStore.setState({ readingLevel: 'beginner' })}
        >
          Quick overview
        </button>
        <button
          aria-pressed={level === 'intermediate'}
          className={level === 'intermediate' ? 'is-active' : ''}
          onClick={() => useBrainStore.setState({ readingLevel: 'intermediate' })}
        >
          Intermediate
        </button>
        <button
          aria-pressed={level === 'advanced'}
          className={level === 'advanced' ? 'is-active' : ''}
          onClick={() => useBrainStore.setState({ readingLevel: 'advanced' })}
        >
          Detailed explanation
        </button>
      </div>

      <section className="brain-info-section">
        <h3>
          {level === 'beginner'
            ? 'Plain-language overview'
            : level === 'intermediate'
              ? 'Systems & anatomy'
              : 'Advanced neuroanatomy'}
        </h3>
        <p>{overviewText}</p>
      </section>

      {s.examples.length > 0 && (
        <div className="callout" style={{ margin: '12px 0' }}>
          <strong>Everyday example:</strong> {s.examples[0]}
        </div>
      )}

      <section className="brain-info-section">
        <h3>Anatomical location</h3>
        <p>{s.location}</p>
      </section>

      {(level === 'intermediate' || level === 'advanced') && (
        <>
          <section className="brain-info-section">
            <h3>Key functions</h3>
            <ul>
              {s.functions.map((fn, i) => (
                <li key={i}>{fn}</li>
              ))}
            </ul>
          </section>
          <section className="brain-info-section">
            <h3>Anatomical connections</h3>
            <p>{s.connections}</p>
          </section>
        </>
      )}

      {level === 'advanced' && (
        <>
          <dl className="brain-facts">
            <dt>Common name</dt>
            <dd>{s.commonName}</dd>
            <dt>System &amp; category</dt>
            <dd>
              {sysName} · {s.category}
            </dd>
            <dt>Laterality</dt>
            <dd>{s.side}</dd>
            <dt>Parent layer</dt>
            <dd>
              {sideLabel} / {layers.find(l => l.id === s.layerId)?.name}
            </dd>
            <dt>Atlas note</dt>
            <dd>{s.atlasNote}</dd>
            <dt>Stable ID</dt>
            <dd>
              <code>{s.id}</code>
            </dd>
          </dl>
          <section className="brain-info-section">
            <h3>Main functions &amp; cognition</h3>
            <p>{s.cognitive}</p>
          </section>
          <section className="brain-info-section">
            <h3>Sensory associations</h3>
            <p>{s.sensory}</p>
          </section>
          <section className="brain-info-section">
            <h3>Motor associations</h3>
            <p>{s.motor}</p>
          </section>
          <section className="brain-info-section">
            <h3>Adjacent &amp; connected structures</h3>
            <p className="brain-muted">Anatomically adjacent regions and directly linked nuclei or tracts.</p>
            <div className="brain-neighbors">
              {s.neighborIds.map(id => (
                <button
                  className="linklike"
                  key={id}
                  onClick={() => {
                    state.selectStructure(id);
                    state.focusStructure(id);
                  }}
                >
                  {structureById[id]?.commonName}
                </button>
              ))}
            </div>
          </section>
          <section className="brain-info-section">
            <h3>Learning topics</h3>
            <p>{s.topics.join(' · ')}</p>
          </section>
        </>
      )}

      {relatedNetworks.length > 0 && (
        <section className="brain-info-section">
          <h3>Explore related circuits</h3>
          <div className="brain-actions">
            {relatedNetworks.map(n => (
              <button
                className="btn btn--small btn--ghost"
                key={n.id}
                onClick={() => {
                  state.highlightNetwork(n.id);
                  if (n.structureIds.some(id => structureById[id].systemId !== 'cortex')) {
                    state.setCorticalPeel(0.24);
                  }
                }}
              >
                {n.name}
              </button>
            ))}
          </div>
          <p className="brain-muted">Cyan indicates circuit/network membership; gold indicates selection.</p>
        </section>
      )}

      {relatedDisorders.length > 0 && (
        <section className="brain-info-section">
          <h3>Educational syndrome guides</h3>
          <div className="brain-actions">
            {relatedDisorders.map(d => (
              <button
                className="btn btn--small btn--ghost"
                key={d.id}
                onClick={() => {
                  state.exploreDisorder(d.id);
                  onOpenTab?.('disorders');
                }}
              >
                {d.name}
              </button>
            ))}
            {relatedDisorders.map(d => (
              <button
                className="btn btn--small"
                key={`${d.id}-experience`}
                data-testid={`experience-from-info-${d.id}`}
                title="Open the interactive perception demonstration"
                onClick={() => {
                  state.exploreDisorder(d.id);
                  usePerceptionLabStore.getState().open(d.id);
                }}
              >
                <Sparkles size={12} /> Experience {d.name.replace(/ \(.*\)$/, '')}
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="brain-info-section">
        <h3>References</h3>
        <div className="brain-refs">
          {s.sourceIds.map(id => (
            <a key={id} href={sourceById[id].url} target="_blank" rel="noreferrer">
              {sourceById[id].title}
            </a>
          ))}
        </div>
      </section>

      <RelatedConcepts module="brain" />
      <div className="callout">
        Atlas structures represent population-average anatomy rather than sharp single-subject functional boundaries. Complex cognition and
        perception depend on distributed, interacting cortical–subcortical networks.
      </div>
    </div>
  );
}
