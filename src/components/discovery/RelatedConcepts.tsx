import { ArrowRight } from 'lucide-react';
import { MODULES } from '../../app/modules';
import { useRoute, type ModuleId } from '../../app/routes';
const RELATED: Partial<Record<ModuleId, ModuleId[]>> = {
  waveform: ['series', 'parametric', 'telecom'], polynomial: ['surfaces', 'parametric'], planetary: ['parametric', 'vectors'],
  series: ['waveform', 'surfaces'], surfaces: ['vectors', 'parametric'], vectors: ['surfaces', 'planetary'],
  telecom: ['waveform', 'series', 'neuron'],
  parametric: ['waveform', 'surfaces'], neuron: ['brain', 'waveform'], brain: ['neuron', 'learn'],
};
export function RelatedConcepts({ module }: { module: ModuleId }) {
  const go = useRoute(s => s.go);
  const ids = RELATED[module] ?? [];
  if (!ids.length) return null;
  return <section className="related-concepts" aria-label="Related concepts"><h3>Related concepts</h3><p>Continue exploring connections in another module.</p><div>{ids.map(id => <button type="button" className="btn btn--small btn--ghost" key={id} onClick={() => go(id)}>{MODULES[id].nav} <ArrowRight size={12} aria-hidden /></button>)}</div></section>;
}
