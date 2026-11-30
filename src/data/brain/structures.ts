import manifest from './manifest.json';
import type { BrainLayerId, BrainStructure } from '../../types/brain';

export const layers: { id: BrainLayerId; name: string; color: string }[] = [
  { id: 'frontal', name: 'Frontal cortical parcels', color: '#bd939b' },
  { id: 'parietal', name: 'Parietal cortical parcels', color: '#99b9ba' },
  { id: 'temporal', name: 'Temporal cortical parcels', color: '#b3a2c9' },
  { id: 'occipital', name: 'Occipital cortical parcels', color: '#b5bf96' },
  { id: 'cingulate', name: 'Cingulate cortical parcels', color: '#c7b389' },
  { id: 'insula', name: 'Insular cortex', color: '#8ebba9' },
];
// Atlas parcels are gyral approximations, NOT Brodmann areas or functionally defined ROIs.
// [label, display name, browser group, location, carefully qualified educational association]
const regions: [string, string, BrainLayerId, string, string][] = [
  ['bankssts', 'Banks of superior temporal sulcus', 'temporal', 'Cortex lining the superior temporal sulcus.', 'Participates in distributed audiovisual and social-perceptual processing.'],
  ['caudalanteriorcingulate', 'Caudal anterior cingulate cortex', 'cingulate', 'Medial cortex above the anterior corpus callosum, caudal anterior sector.', 'Contributes to action monitoring and cognitive control with frontal and subcortical systems.'],
  ['caudalmiddlefrontal', 'Caudal middle frontal gyrus', 'frontal', 'Posterior portion of the middle frontal gyrus.', 'Contributes to executive and action-related processing in frontoparietal networks.'],
  ['cuneus', 'Cuneus', 'occipital', 'Medial occipital cortex superior to the calcarine sulcus.', 'Contributes to visual processing; the parcel is not a map of a single visual area.'],
  ['entorhinal', 'Entorhinal cortex', 'temporal', 'Anterior medial temporal cortex adjacent to the hippocampal formation.', 'Provides an important interface between association cortex and hippocampal memory systems.'],
  ['fusiform', 'Fusiform gyrus', 'temporal', 'Ventral occipitotemporal surface between collateral and occipitotemporal sulci.', 'Participates in distributed visual recognition, including category-sensitive responses to faces and words. This parcel is not the fusiform face area.'],
  ['inferiorparietal', 'Inferior parietal cortex', 'parietal', 'Posterior inferior parietal cortex, including angular-region cortex in this atlas.', 'Contributes to multimodal integration, attention, semantic and numerical processing in distributed networks.'],
  ['inferiortemporal', 'Inferior temporal gyrus', 'temporal', 'Inferolateral temporal surface.', 'Participates in ventral visual-stream object representations and recognition.'],
  ['isthmuscingulate', 'Isthmus of cingulate cortex', 'cingulate', 'Medial cortex posterior and inferior to the splenium of the corpus callosum.', 'Participates in memory and contextual processing with medial temporal and posterior medial networks.'],
  ['lateraloccipital', 'Lateral occipital cortex', 'occipital', 'Lateral surface of the occipital lobe.', 'Contributes to visual form and object processing across multiple visual areas.'],
  ['lateralorbitofrontal', 'Lateral orbitofrontal cortex', 'frontal', 'Lateral part of the inferior frontal orbital surface.', 'Contributes to value-based learning and behavioral adjustment within broader networks.'],
  ['lingual', 'Lingual gyrus', 'occipital', 'Ventral medial occipital cortex inferior to the calcarine sulcus.', 'Contributes to visual processing in occipital and occipitotemporal systems.'],
  ['medialorbitofrontal', 'Medial orbitofrontal cortex', 'frontal', 'Medial part of the inferior frontal orbital surface.', 'Participates in valuation and affective decision-making with limbic and association systems.'],
  ['middletemporal', 'Middle temporal gyrus', 'temporal', 'Lateral temporal cortex between superior and inferior temporal sulci.', 'Contributes to semantic, language and visual-association processing, with task- and side-dependent specialization.'],
  ['parahippocampal', 'Parahippocampal cortex', 'temporal', 'Medial ventral temporal surface near the hippocampal formation.', 'Contributes to contextual and scene-related processing and memory with hippocampal and association systems.'],
  ['paracentral', 'Paracentral lobule', 'frontal', 'Medial continuation of precentral and postcentral cortex around the central sulcus.', 'Includes sensorimotor representations of the lower body; this atlas parcel spans functional boundaries.'],
  ['parsopercularis', 'Pars opercularis', 'frontal', 'Posterior inferior frontal gyrus, overlying the anterior insula.', 'Participates in language and action-related networks. The left parcel overlaps part of the classical Broca-associated territory, not a complete language center.'],
  ['parsorbitalis', 'Pars orbitalis', 'frontal', 'Ventral inferior frontal gyrus adjoining orbital cortex.', 'Contributes to semantic and value-related processing with temporal and frontal systems.'],
  ['parstriangularis', 'Pars triangularis', 'frontal', 'Triangular part of inferior frontal gyrus anterior to pars opercularis.', 'Participates in language and cognitive-control networks; lateralization and functional boundaries vary.'],
  ['pericalcarine', 'Pericalcarine cortex', 'occipital', 'Cortex surrounding the calcarine sulcus on the medial occipital surface.', 'Approximates cortex around primary visual territory; atlas boundaries do not delineate retinotopic V1 exactly.'],
  ['postcentral', 'Postcentral gyrus', 'parietal', 'Immediately posterior to the central sulcus.', 'Contains much of primary somatosensory cortex, supporting body-sensation representations in wider sensory networks.'],
  ['posteriorcingulate', 'Posterior cingulate cortex', 'cingulate', 'Medial cortex above and behind the posterior corpus callosum.', 'Participates in internally directed cognition and memory in distributed posterior medial and default-mode networks.'],
  ['precentral', 'Precentral gyrus', 'frontal', 'Immediately anterior to the central sulcus.', 'Contains much of primary motor cortex; voluntary movement also depends on premotor, parietal, subcortical and spinal systems.'],
  ['precuneus', 'Precuneus', 'parietal', 'Medial superior parietal cortex anterior to the parieto-occipital sulcus.', 'Participates in visuospatial, memory and internally directed cognitive networks.'],
  ['rostralanteriorcingulate', 'Rostral anterior cingulate cortex', 'cingulate', 'Anterior medial cingulate cortex around the genu of the corpus callosum.', 'Contributes to affective and autonomic integration with prefrontal and limbic systems.'],
  ['rostralmiddlefrontal', 'Rostral middle frontal gyrus', 'frontal', 'Anterior portion of the middle frontal gyrus.', 'Participates in working memory and executive processing with distributed frontoparietal systems.'],
  ['superiorfrontal', 'Superior frontal gyrus', 'frontal', 'Superior frontal surface extending onto the medial hemisphere.', 'Participates in executive and action-related processes; this parcel does not isolate supplementary motor or premotor cortex.'],
  ['superiorparietal', 'Superior parietal cortex', 'parietal', 'Dorsal parietal cortex posterior to postcentral cortex.', 'Contributes to spatial attention and sensory-guided action through parietofrontal networks.'],
  ['superiortemporal', 'Superior temporal gyrus', 'temporal', 'Superior lateral temporal surface below the lateral fissure.', 'Participates in auditory and language-related processing. It is not a separately delimited Wernicke area.'],
  ['supramarginal', 'Supramarginal gyrus', 'parietal', 'Inferior parietal cortex curving around the posterior lateral fissure.', 'Participates in phonological, somatosensory and action-related integration in broader networks.'],
  ['frontalpole', 'Frontal pole', 'frontal', 'Most anterior frontal cortex.', 'Contributes to complex goal management and prospective cognition in prefrontal networks.'],
  ['temporalpole', 'Temporal pole', 'temporal', 'Most anterior temporal cortex.', 'Participates in semantic and social-affective integration with temporal and limbic systems.'],
  ['transversetemporal', 'Transverse temporal cortex', 'temporal', 'Superior temporal plane within the lateral fissure, near Heschl’s gyrus.', 'Includes cortex near primary auditory territory, without defining individual tonotopic fields.'],
  ['insula', 'Insular cortex', 'insula', 'Deep to the frontal, parietal and temporal opercula in the lateral fissure.', 'Participates in interoceptive, taste, affective and salience-related processing through distributed systems.'],
];
const regionMap = new Map(regions.map(r => [r[0], r]));
const sensoryFor = (label: string, layer: string) => label === 'postcentral' || label === 'paracentral'
  ? 'Somatic sensation, with predominantly contralateral body representations.'
  : layer === 'occipital' || ['fusiform', 'inferiortemporal'].includes(label)
    ? 'Visual processing within distributed occipital and temporal pathways.'
    : ['superiortemporal', 'transversetemporal', 'bankssts'].includes(label)
      ? 'Auditory or multisensory processing, depending on the subregion and task.'
      : label === 'insula' ? 'Interoceptive and gustatory processing; functional specialization varies within the insula.'
        : 'Association-level contributions; no single primary sensory function is assigned to this whole parcel.';
export const structures: BrainStructure[] = manifest.map(m => {
  const r = regionMap.get(m.atlasLabel);
  if (!r) throw new Error(`Missing anatomical metadata: ${m.atlasLabel}`);
  const [, name, layerId, location, association] = r;
  const other = m.side === 'left' ? 'rh' : 'lh';
  return {
    id: m.id, name: `${m.side === 'left' ? 'Left' : 'Right'} ${name.toLowerCase()}`,
    commonName: name, aliases: [m.atlasLabel, m.side === 'left' ? 'LH' : 'RH', ...(m.atlasLabel === 'transversetemporal' ? ['Heschl'] : []), ...(m.atlasLabel === 'inferiorparietal' ? ['angular region'] : []), ...(m.atlasLabel === 'parsopercularis' ? ['Broca associated'] : [])],
    parentId: `hemisphere-${m.side}/${layerId}`, side: m.side as 'left' | 'right',
    category: 'Desikan–Killiany cortical parcel', layerId, meshIds: [m.meshId],
    summary: association, location, functions: [association], sensory: sensoryFor(m.atlasLabel, layerId),
    motor: ['precentral', 'paracentral'].includes(m.atlasLabel)
      ? 'Contributes to contralateral motor representations; movement emerges from interacting cortical, subcortical and spinal circuits.'
      : 'May participate indirectly in sensory-guided or cognitive aspects of behavior; this parcel is not labeled as a primary motor area.',
    cognitive: `${association} Structure–function relationships are many-to-many and vary across people.`,
    connections: 'Cortical parcels interact through local association fibers, long-range association pathways and commissural connections. This surface atlas does not contain tractography or connection strengths.',
    topics: [layerId, 'cerebral cortex', 'distributed networks', ...(association.toLowerCase().includes('recognition') ? ['recognition'] : [])],
    // Geometric surface neighbors, not inferred fiber connections.
    neighborIds: m.neighborIds,
    sourceIds: ['desikan', 'fischl', 'purves', 'fsaverage'], homologId: `ctx-${other}-${m.atlasLabel}`, bounds: m.bounds,
  };
});
export const structureById = Object.fromEntries(structures.map(s => [s.id, s])) as Record<string, BrainStructure>;
export function searchStructures(query: string) {
  const tokens = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return structures.filter(s => {
    if ((tokens.includes('left') || tokens.includes('lh')) && s.side !== 'left') return false;
    if ((tokens.includes('right') || tokens.includes('rh')) && s.side !== 'right') return false;
    const parent = `${s.side} cerebral hemisphere ${s.layerId} ${['frontal', 'parietal', 'temporal', 'occipital'].includes(s.layerId) ? 'lobe' : 'regions'}`;
    const text = [s.name, ...s.aliases, s.category, parent, s.summary, s.sensory, ...s.topics].join(' ').toLowerCase();
    return tokens.every(t => text.includes(t));
  });
}
