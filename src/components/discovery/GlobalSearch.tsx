import { useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { MODULES, NAV_ORDER } from '../../app/modules';
import { useRoute } from '../../app/routes';
import { GUIDED } from '../../data/guided';
import { disorders } from '../../data/brain/disorders';
import { searchStructures } from '../../data/brain/structures';
import { simulationForDisorderId } from '../../data/brain/simulations';
import { useBrainStore } from '../../services/brain/brainSelectionService';
import { usePerceptionLabStore } from '../brain/simulations/labStore';
import { requestExperiment } from '../hud/LearningPanel';
import { useDialogFocus } from '../../hooks/useDialogFocus';

type Result = { id: string; title: string; category: string; description: string; open: () => void };
export default function GlobalSearch({ close }: { close: () => void }) {
  const [query, setQuery] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  useDialogFocus(ref, close);
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const match = (text: string) => q.split(/\s+/).every(token => text.toLowerCase().includes(token));
    const all: Result[] = [];
    for (const id of NAV_ORDER) { const m = MODULES[id]; if (match(`${m.title} ${m.nav} ${m.short} ${m.description}`)) all.push({ id, title: m.title, category: 'Explorer', description: m.short, open: () => useRoute.getState().go(id) }); }
    for (const g of GUIDED) if (match(`${g.title} ${g.question} ${MODULES[g.module].title}`)) all.push({ id: g.id, title: g.title, category: 'Experiment', description: MODULES[g.module].title, open: () => { requestExperiment(g.id); useRoute.getState().go(g.module); } });
    for (const d of disorders.flatMap(d => [d, ...(d.subtypes ?? [])])) if (match(`${d.name} ${d.category}`)) all.push({ id: d.id, title: d.name, category: 'Condition', description: d.category, open: () => { useRoute.getState().go('brain'); useBrainStore.getState().exploreDisorder(d.id); usePerceptionLabStore.getState().close(); const sim = simulationForDisorderId(d.id); if (sim) usePerceptionLabStore.getState().open(sim.disorderId, sim.disorderId === d.id ? null : d.id); } });
    for (const s of searchStructures(q).slice(0, 12)) all.push({ id: s.id, title: s.name, category: 'Brain structure', description: s.summary, open: () => { usePerceptionLabStore.getState().close(); useRoute.getState().go('brain'); useBrainStore.getState().highlightStructures([]); useBrainStore.getState().selectStructure(s.id); useBrainStore.getState().focusStructure(s.id); } });
    return all.slice(0, 30);
  }, [query]);
  return <div className="global-search" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) close(); }}><div className="global-search__dialog" ref={ref} role="dialog" aria-modal="true" aria-labelledby="global-search-title"><div className="global-search__head"><div><span className="eyebrow">DISCOVER VI</span><h2 id="global-search-title">Search the library</h2></div><button className="icon-btn" aria-label="Close search" onClick={close}><X size={18} aria-hidden /></button></div><label className="global-search__input"><Search size={18} aria-hidden /><span className="sr-only">Search modules, structures, conditions and experiments</span><input data-initial-focus value={query} onChange={e => setQuery(e.target.value)} placeholder="Try hippocampus, Fourier, or aphasia…" /></label><div className="global-search__results" aria-live="polite">{!query.trim() ? <p>Search explorers, brain structures, conditions and guided experiments.</p> : results.length === 0 ? <p>No results. Try a different term.</p> : <><p>{results.length} {results.length === 1 ? 'result' : 'results'}{results.length === 30 ? ' (showing first 30)' : ''}</p><ul>{results.map(r => <li key={`${r.category}-${r.id}`}><button aria-label={`${r.category}: ${r.title}`} onClick={() => { r.open(); close(); }}><span>{r.category}</span><strong>{r.title}</strong><small>{r.description}</small></button></li>)}</ul></>}</div></div></div>;
}
