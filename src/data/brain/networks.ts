import type { BrainNetwork } from '../../types/brain';
const both = (names: string[]) => names.flatMap(n => [`ctx-lh-${n}`, `ctx-rh-${n}`]);
export const networks: BrainNetwork[] = [
  { id: 'visual-recognition', name: 'Visual recognition', kind: 'educational',
    structureIds: both(['pericalcarine', 'lateraloccipital', 'lingual', 'fusiform', 'inferiortemporal']),
    explanation: 'A simplified grouping of cortical territories along visual perception and ventral recognition systems. Early visual and occipitotemporal association processes contribute different computations.',
    limitations: 'Not a complete pathway, directed graph, or lesion prediction. Atlas parcels are broader than functional areas. Visual recognition also involves regions and connections not represented here.', sourceIds: ['goodale', 'purves'] },
  { id: 'face-perception', name: 'Face perception', kind: 'functional',
    structureIds: both(['lateraloccipital', 'fusiform', 'bankssts']),
    explanation: 'Highlights broad parcels overlapping parts of a distributed face-perception system. Fusiform, occipital and superior temporal regions contribute different aspects of face processing.',
    limitations: 'No face-selective localizer is included. These parcels are not OFA, FFA or pSTS masks. Prosopagnosia is heterogeneous and cannot be inferred from this grouping.', sourceIds: ['haxby'] },
  { id: 'sensorimotor', name: 'Somatosensory & motor', kind: 'educational',
    structureIds: both(['precentral', 'postcentral', 'paracentral', 'superiorparietal']),
    explanation: 'A cortical overview of interacting somatosensory representations, motor representations and sensory-guided action systems.',
    limitations: 'Omits thalamus, basal ganglia, cerebellum, descending pathways and many cortical regions. No somatotopic map or individual fiber connectivity is shown.', sourceIds: ['purves'] },
  { id: 'auditory-language', name: 'Auditory & language associations', kind: 'educational',
    structureIds: both(['transversetemporal', 'superiortemporal', 'middletemporal', 'supramarginal', 'parsopercularis', 'parstriangularis']),
    explanation: 'A broad, bilateral educational grouping of auditory, temporal association and inferior frontal territories. Language is distributed and frequently lateralized, not confined to two centers.',
    limitations: 'Not a validated functional language network or a complete auditory pathway. It does not delineate Broca or Wernicke areas or individual language dominance.', sourceIds: ['purves'] },
  { id: 'memory-context', name: 'Memory & context', kind: 'educational',
    structureIds: both(['entorhinal', 'parahippocampal', 'isthmuscingulate', 'posteriorcingulate', 'precuneus']),
    explanation: 'Groups represented medial temporal and posterior medial cortical territories that participate in memory and contextual processing.',
    limitations: 'The hippocampus is not present in this surface asset. This is not a full memory circuit or an anatomical tract map.', sourceIds: ['purves'] },
];
export const networkById = Object.fromEntries(networks.map(n => [n.id, n]));
