import { networkById } from '../../../data/brain/networks';
import type { SimulationKind } from '../../../data/brain/simulations';

export type DiagramPart = 'input' | 'brain' | 'output';
// These are atlas network nodes, not literal localizations of the schematic figure.
const LINKS: Record<SimulationKind, { network: string; nodes: Record<DiagramPart, string> }> = {
  'face-recognition': { network: 'face-perception', nodes: { input: 'occ', brain: 'fus', output: 'ext' } },
  'object-recognition': { network: 'visual-recognition', nodes: { input: 'v1', brain: 'loc', output: 'atl' } },
  'sound-recognition': { network: 'auditory-processing', nodes: { input: 'a1', brain: 'belt', output: 'belt' } },
  'tactile-recognition': { network: 'somatosensory-processing', nodes: { input: 's1', brain: 's2', output: 's2' } },
  language: { network: 'auditory-language', nodes: { input: 'spectro', brain: 'ventral-sem', output: 'dorsal-art' } },
  memory: { network: 'memory-context', nodes: { input: 'mtl', brain: 'hipp', output: 'pmc' } },
  'spatial-attention': { network: 'spatial-attention', nodes: { input: 'sub', brain: 'ventral', output: 'dorsal' } },
  'action-planning': { network: 'sensorimotor', nodes: { input: 'parietal', brain: 'premotor', output: 'm1' } },
};

export function pathwayLink(kind: SimulationKind, part: DiagramPart, modeId?: string) {
  const mapping = LINKS[kind];
  const network = networkById[mapping.network];
  // Aphasia profiles emphasize different branches of the existing dual-stream network.
  const nodeId = kind === 'language' && part === 'brain' && (modeId === 'nonfluent' || modeId === 'conduction') ? 'dorsal-art' : mapping.nodes[part];
  const node = network.nodes?.find(n => n.id === nodeId);
  if (!node) throw new Error(`Missing atlas node ${mapping.network}/${nodeId}`);
  const linkedTracts = (network.edges ?? []).filter(edge => edge.from === nodeId || edge.to === nodeId).flatMap(edge => edge.tractIds ?? []);
  return { network, node, ids: [...new Set([...node.structureIds, ...linkedTracts])] };
}
