import manifest from './manifest.json';
import deepManifest from './deepManifest.json';
import {
  corticalPresets,
  deepStructureSpecs,
  dissectionPresets,
  unavailableStructures,
} from './deepStructures';
import type { AnatomicalSystemId, BrainLayerId, BrainStructure, Laterality } from '../../types/brain';

export { corticalPresets, dissectionPresets, unavailableStructures };

export const systems: { id: AnatomicalSystemId; name: string; shortName: string; description: string }[] = [
  { id: 'cortex', name: 'Cerebral cortex', shortName: 'Cortex', description: '68 Desikan–Killiany folded gyral surface parcels (34 per hemisphere).' },
  { id: 'subcortex', name: 'Deep subcortical nuclei', shortName: 'Subcortical', description: 'Thalamus, basal ganglia, hippocampus, amygdala, hypothalamus & epithalamus.' },
  { id: 'brainstem', name: 'Brainstem', shortName: 'Brainstem', description: 'Midbrain, pons and medulla oblongata connecting forebrain, cerebellum and spinal cord.' },
  { id: 'cerebellum', name: 'Cerebellum', shortName: 'Cerebellum', description: 'Anterior, posterior and flocculonodular lobes, vermis, deep nuclei and arbor vitae.' },
  { id: 'ventricles', name: 'Ventricular system', shortName: 'Ventricles', description: 'Lateral, third and fourth CSF ventricles plus secretory choroid plexus.' },
  { id: 'pathways', name: 'White matter & pathways', shortName: 'Pathways', description: 'Corpus callosum subdivisions and major association, commissural, sensory & motor tracts.' },
];

export const layers: { id: BrainLayerId; name: string; systemId: AnatomicalSystemId; color: string; defaultHidden?: boolean }[] = [
  { id: 'frontal', name: 'Frontal cortical parcels', systemId: 'cortex', color: '#bd939b' },
  { id: 'parietal', name: 'Parietal cortical parcels', systemId: 'cortex', color: '#99b9ba' },
  { id: 'temporal', name: 'Temporal cortical parcels', systemId: 'cortex', color: '#b3a2c9' },
  { id: 'occipital', name: 'Occipital cortical parcels', systemId: 'cortex', color: '#b5bf96' },
  { id: 'cingulate', name: 'Cingulate cortical parcels', systemId: 'cortex', color: '#c7b389' },
  { id: 'insula', name: 'Insular cortex', systemId: 'cortex', color: '#8ebba9' },
  { id: 'subcortex', name: 'Deep subcortical nuclei', systemId: 'subcortex', color: '#d89b6c' },
  { id: 'brainstem', name: 'Brainstem divisions', systemId: 'brainstem', color: '#c2ab98' },
  { id: 'cerebellum', name: 'Cerebellar lobes & nuclei', systemId: 'cerebellum', color: '#a58f7c' },
  { id: 'ventricles', name: 'Ventricular CSF system', systemId: 'ventricles', color: '#6cb4d8' },
  { id: 'pathways', name: 'White-matter pathways', systemId: 'pathways', color: '#dfd29e' },
];

// Atlas parcels are gyral approximations, NOT Brodmann areas or functionally defined ROIs.
// [label, display name, browser group, location, carefully qualified educational association, beginner analogy, example]
const corticalRegionDefs: [string, string, BrainLayerId, string, string, string, string][] = [
  ['bankssts', 'Banks of superior temporal sulcus', 'temporal', 'Cortex lining the superior temporal sulcus.', 'Participates in distributed audiovisual and social-perceptual processing.', 'Helps combine sights and sounds—such as matching moving lips, voices and body gestures during conversation.', 'Integrating a speaker’s lip movements with their voice in a noisy café'],
  ['caudalanteriorcingulate', 'Caudal anterior cingulate cortex', 'cingulate', 'Medial cortex above the anterior corpus callosum, caudal anterior sector.', 'Contributes to action monitoring and cognitive control with frontal and subcortical systems.', 'Monitors conflict, effort and errors so your brain can recruit extra focus when a task gets tricky.', 'Slowing down and focusing during a Stroop color-word conflict task'],
  ['caudalmiddlefrontal', 'Caudal middle frontal gyrus', 'frontal', 'Posterior portion of the middle frontal gyrus.', 'Contributes to executive and action-related processing in frontoparietal networks.', 'Helps steer voluntary eye gaze, motor preparation and goal-directed attention.', 'Shifting your gaze intentionally toward a target on a screen'],
  ['cuneus', 'Cuneus', 'occipital', 'Medial occipital cortex superior to the calcarine sulcus.', 'Contributes to visual processing; the parcel is not a map of a single visual area.', 'Processes visual information from the lower half of what you see and feeds dorsal spatial pathways.', 'Tracking steps on the ground in your lower visual field while walking'],
  ['entorhinal', 'Entorhinal cortex', 'temporal', 'Anterior medial temporal cortex adjacent to the hippocampal formation.', 'Provides an important interface between association cortex and hippocampal memory systems.', 'Acts as the main gateway into and out of the hippocampus for forming memories and tracking spatial grid coordinates.', 'Encoding spatial layout as you explore an unfamiliar neighborhood'],
  ['fusiform', 'Fusiform gyrus', 'temporal', 'Ventral occipitotemporal surface between collateral and occipitotemporal sulci.', 'Participates in distributed visual recognition, including category-sensitive responses to faces and words. This parcel is not the fusiform face area.', 'A major hub along the ventral "What is it?" visual stream containing specialized patches that respond to faces, written words and detailed object forms.', 'Recognizing familiar faces on the right/bilaterally and fluent word forms on the left'],
  ['inferiorparietal', 'Inferior parietal cortex', 'parietal', 'Posterior inferior parietal cortex, including angular-region cortex in this atlas.', 'Contributes to multimodal integration, attention, semantic and numerical processing in distributed networks.', 'Combines sight, sound and touch to support spatial awareness, number concepts and rich semantic meaning.', 'Understanding spatial metaphors, arithmetic quantities, or redirecting attention'],
  ['inferiortemporal', 'Inferior temporal gyrus', 'temporal', 'Inferolateral temporal surface.', 'Participates in ventral visual-stream object representations and recognition.', 'Helps recognize 3D objects across changing angles, lighting and distances.', 'Recognizing a coffee mug whether seen from the side, top or in shadow'],
  ['isthmuscingulate', 'Isthmus of cingulate cortex', 'cingulate', 'Medial cortex posterior and inferior to the splenium of the corpus callosum.', 'Participates in memory and contextual processing with medial temporal and posterior medial networks.', 'Includes retrosplenial territory that bridges scene landmarks with hippocampal episodic memory.', 'Orienting yourself between an overhead map and a street-level view'],
  ['lateraloccipital', 'Lateral occipital cortex', 'occipital', 'Lateral surface of the occipital lobe.', 'Contributes to visual form and object processing across multiple visual areas.', 'Assembles edges and contours into coherent 3D visual shapes before semantic naming occurs.', 'Grouping scattered lines and curves into the silhouette of an animal'],
  ['lateralorbitofrontal', 'Lateral orbitofrontal cortex', 'frontal', 'Lateral part of the inferior frontal orbital surface.', 'Contributes to value-based learning and behavioral adjustment within broader networks.', 'Helps update choices when outcomes change or an old reward stops paying off.', 'Changing strategies when a previously helpful option stops working'],
  ['lingual', 'Lingual gyrus', 'occipital', 'Ventral medial occipital cortex inferior to the calcarine sulcus.', 'Contributes to visual processing in occipital and occipitotemporal systems.', 'Processes visual signals (especially from the upper visual field), color/texture cues and early letter shapes.', 'Perceiving colors, textures and objects above eye level'],
  ['medialorbitofrontal', 'Medial orbitofrontal cortex', 'frontal', 'Medial part of the inferior frontal orbital surface.', 'Participates in valuation and affective decision-making with limbic and association systems.', 'Weighs subjective value, pleasantness and emotional meaning when comparing everyday choices.', 'Comparing how much you value two completely different options, like a meal vs. a book'],
  ['middletemporal', 'Middle temporal gyrus', 'temporal', 'Lateral temporal cortex between superior and inferior temporal sulci.', 'Contributes to semantic, language and visual-association processing, with task- and side-dependent specialization.', 'Connects words, objects and visual motion with stored conceptual knowledge.', 'Retrieving the meaning of spoken words and recognizing how tools move'],
  ['parahippocampal', 'Parahippocampal cortex', 'temporal', 'Medial ventral temporal surface near the hippocampal formation.', 'Contributes to contextual and scene-related processing and memory with hippocampal and association systems.', 'Processes environmental scenes, spatial layouts and contextual associations alongside the hippocampus.', 'Recognizing a familiar kitchen or campus quad at a glance'],
  ['paracentral', 'Paracentral lobule', 'frontal', 'Medial continuation of precentral and postcentral cortex around the central sulcus.', 'Includes sensorimotor representations of the lower body; this atlas parcel spans functional boundaries.', 'Controls movement and receives touch sensation for the opposite leg and foot on the inner wall of the hemisphere.', 'Pushing a bicycle pedal and feeling the ground beneath your opposite foot'],
  ['parsopercularis', 'Pars opercularis', 'frontal', 'Posterior inferior frontal gyrus, overlying the anterior insula.', 'Participates in language and action-related networks. The left parcel overlaps part of the classical Broca-associated territory, not a complete language center.', 'Helps sequence speech articulation, grammar and action observation—especially on the language-dominant side.', 'Sequencing complex consonant clusters while speaking a sentence'],
  ['parsorbitalis', 'Pars orbitalis', 'frontal', 'Ventral inferior frontal gyrus adjoining orbital cortex.', 'Contributes to semantic and value-related processing with temporal and frontal systems.', 'Supports controlled retrieval of word meanings and emotional-semantic context via ventral pathways.', 'Selecting the exact right word among several close synonyms'],
  ['parstriangularis', 'Pars triangularis', 'frontal', 'Triangular part of inferior frontal gyrus anterior to pars opercularis.', 'Participates in language and cognitive-control networks; lateralization and functional boundaries vary.', 'Works with temporal language hubs to parse sentence structure and resolve competing meanings.', 'Understanding a complex nested sentence like "The book that the student read was clear"'],
  ['pericalcarine', 'Pericalcarine cortex', 'occipital', 'Cortex surrounding the calcarine sulcus on the medial occipital surface.', 'Approximates cortex around primary visual territory; atlas boundaries do not delineate retinotopic V1 exactly.', 'First cortical arrival station for sight from the optic radiation, mapping edges, orientation and contrast across the visual field.', 'Detecting crisp oriented edges and fine visual detail at the center of gaze'],
  ['postcentral', 'Postcentral gyrus', 'parietal', 'Immediately posterior to the central sulcus.', 'Contains much of primary somatosensory cortex, supporting body-sensation representations in wider sensory networks.', 'Contains the primary touch and body-position map ("sensory homunculus") for the opposite side of the body.', 'Feeling fine Braille-like texture on your fingertips or lip touch'],
  ['posteriorcingulate', 'Posterior cingulate cortex', 'cingulate', 'Medial cortex above and behind the posterior corpus callosum.', 'Participates in internally directed cognition and memory in distributed posterior medial and default-mode networks.', 'A central hub active during autobiographical memory recall, daydreaming and future planning.', 'Recalling a childhood memory or imagining next weekend’s plans'],
  ['precentral', 'Precentral gyrus', 'frontal', 'Immediately anterior to the central sulcus.', 'Contains much of primary motor cortex; voluntary movement also depends on premotor, parietal, subcortical and spinal systems.', 'Contains the primary motor strip ("motor homunculus") sending commands down the corticospinal tract to move the opposite side of the body.', 'Wiggling individual fingers on your opposite hand or smiling voluntarily'],
  ['precuneus', 'Precuneus', 'parietal', 'Medial superior parietal cortex anterior to the parieto-occipital sulcus.', 'Participates in visuospatial, memory and internally directed cognitive networks.', 'Supports mental imagery, spatial perspective-taking and vivid episodic recall.', 'Mentally rotating a 3D shape or picturing a familiar room with your eyes closed'],
  ['rostralanteriorcingulate', 'Rostral anterior cingulate cortex', 'cingulate', 'Anterior medial cingulate cortex around the genu of the corpus callosum.', 'Contributes to affective and autonomic integration with prefrontal and limbic systems.', 'Integrates emotional salience, visceral body state and mood regulation with frontal decision areas.', 'Calming emotional distress through cognitive reappraisal'],
  ['rostralmiddlefrontal', 'Rostral middle frontal gyrus', 'frontal', 'Anterior portion of the middle frontal gyrus.', 'Participates in working memory and executive processing with distributed frontoparietal systems.', 'Core dorsolateral prefrontal territory for holding information in working memory and staying on task.', 'Holding a 7-digit code in mind while switching browser tabs'],
  ['superiorfrontal', 'Superior frontal gyrus', 'frontal', 'Superior frontal surface extending onto the medial hemisphere.', 'Participates in executive and action-related processes; this parcel does not isolate supplementary motor or premotor cortex.', 'Spans medial action-initiation zones (SMA/pre-SMA) posteriorly and executive planning networks anteriorly.', 'Self-initiating a complex bimanual action sequence from memory'],
  ['superiorparietal', 'Superior parietal cortex', 'parietal', 'Dorsal parietal cortex posterior to postcentral cortex.', 'Contributes to spatial attention and sensory-guided action through parietofrontal networks.', 'Key node of the dorsal "Where / How" stream—calculating 3D spatial reach coordinates and directing top-down visual attention.', 'Reaching accurately to catch a tossed ball in mid-air'],
  ['superiortemporal', 'Superior temporal gyrus', 'temporal', 'Superior lateral temporal surface below the lateral fissure.', 'Participates in auditory and language-related processing. It is not a separately delimited Wernicke area.', 'Processes speech sounds, voice identity, musical pitch and auditory sequences surrounding primary auditory cortex.', 'Decoding rapid phonemes in spoken conversation or following a melody'],
  ['supramarginal', 'Supramarginal gyrus', 'parietal', 'Inferior parietal cortex curving around the posterior lateral fissure.', 'Participates in phonological, somatosensory and action-related integration in broader networks.', 'Links sound patterns with speech articulation on the left, body-tool praxis representations, and attentional reorienting on the right.', 'Holding speech sounds in phonological short-term memory or pantomiming tool use'],
  ['frontalpole', 'Frontal pole', 'frontal', 'Most anterior frontal cortex.', 'Contributes to complex goal management and prospective cognition in prefrontal networks.', 'Sits at the very tip of the frontal lobe, helping track long-term subgoals, "what-if" branching plans and metacognition.', 'Remembering to return to your main goal after handling an interruption'],
  ['temporalpole', 'Temporal pole', 'temporal', 'Most anterior temporal cortex.', 'Participates in semantic and social-affective integration with temporal and limbic systems.', 'Acts as an amodal hub binding visual, auditory and emotional knowledge about concepts, objects and familiar people.', 'Knowing that a lemon is yellow, sour, citrus and grows on trees regardless of how it is presented'],
  ['transversetemporal', 'Transverse temporal cortex', 'temporal', 'Superior temporal plane within the lateral fissure, near Heschl’s gyrus.', 'Includes cortex near primary auditory territory, without defining individual tonotopic fields.', 'First cortical landing pad for hearing (Heschl’s gyrus), organized by sound pitch from low to high frequencies.', 'Detecting subtle changes in pitch and timing of incoming sounds'],
  ['insula', 'Insular cortex', 'insula', 'Deep to the frontal, parietal and temporal opercula in the lateral fissure.', 'Participates in interoceptive, taste, affective and salience-related processing through distributed systems.', 'A hidden "island" lobe tucked inside the lateral fold that senses internal bodily states—heartbeat, breath, pain, taste, gut feelings—and flags salient events.', 'Noticing your racing heartbeat, tasting salt, or feeling empathy'],
];

const regionMap = new Map(corticalRegionDefs.map(r => [r[0], r]));
const deepManifestMap = new Map(deepManifest.map(m => [m.id, m]));

const sensoryFor = (label: string, layer: string) =>
  label === 'postcentral' || label === 'paracentral'
    ? 'Somatic sensation, with predominantly contralateral body representations.'
    : layer === 'occipital' || ['fusiform', 'inferiortemporal'].includes(label)
      ? 'Visual processing within distributed occipital and temporal pathways.'
      : ['superiortemporal', 'transversetemporal', 'bankssts'].includes(label)
        ? 'Auditory or multisensory processing, depending on the subregion and task.'
        : label === 'insula'
          ? 'Interoceptive, nociceptive and gustatory processing; functional specialization varies anterior-to-posterior within the insula.'
          : 'Association-level contributions; no single primary sensory function is assigned to this whole parcel.';

export const corticalStructures: BrainStructure[] = manifest.map(m => {
  const r = regionMap.get(m.atlasLabel);
  if (!r) throw new Error(`Missing anatomical metadata: ${m.atlasLabel}`);
  const [, name, layerId, location, association, beginner, example] = r;
  const other = m.side === 'left' ? 'rh' : 'lh';
  const extraAliases = [
    m.atlasLabel,
    m.side === 'left' ? 'LH' : 'RH',
    'cortical parcel',
    ...(m.atlasLabel === 'transversetemporal' ? ['Heschl', 'A1', 'primary auditory'] : []),
    ...(m.atlasLabel === 'pericalcarine' ? ['calcarine', 'V1', 'striate', 'primary visual'] : []),
    ...(m.atlasLabel === 'precentral' ? ['M1', 'primary motor', 'motor strip'] : []),
    ...(m.atlasLabel === 'postcentral' ? ['S1', 'primary somatosensory', 'sensory strip'] : []),
    ...(m.atlasLabel === 'inferiorparietal' ? ['angular region', 'angular gyrus'] : []),
    ...(m.atlasLabel === 'parsopercularis' ? ['Broca associated', 'IFG'] : []),
    ...(m.atlasLabel === 'parstriangularis' ? ['Broca associated', 'IFG'] : []),
    ...(m.atlasLabel === 'superiortemporal' ? ['Wernicke associated', 'STG'] : []),
  ];
  return {
    id: m.id,
    name: `${m.side === 'left' ? 'Left' : 'Right'} ${name.toLowerCase()}`,
    commonName: name,
    aliases: extraAliases,
    parentId: `hemisphere-${m.side}/${layerId}`,
    side: m.side as 'left' | 'right',
    systemId: 'cortex',
    category: 'Desikan–Killiany cortical parcel',
    layerId,
    meshIds: [m.meshId],
    summary: association,
    location,
    functions: [association],
    sensory: sensoryFor(m.atlasLabel, layerId),
    motor: ['precentral', 'paracentral'].includes(m.atlasLabel)
      ? 'Contributes to contralateral motor representations via corticospinal and corticobulbar projections; movement emerges from interacting cortical, basal ganglia, cerebellar and spinal circuits.'
      : 'May participate in sensory-guided, praxis or executive aspects of behavior; this parcel is not labeled as a primary motor area.',
    cognitive: `${association} Structure–function relationships are many-to-many and vary across individuals and hemispheres.`,
    connections: 'Interacts via local U-fibers, long-range association tracts (SLF, arcuate, ILF, IFOF, uncinate, cingulum), transcallosal commissural fibers and reciprocal thalamocortical radiations.',
    levels: {
      beginner,
      intermediate: `${association} Located at: ${location.toLowerCase()} ${sensoryFor(m.atlasLabel, layerId)}`,
      advanced: `Desikan–Killiany sulcal-gyral surface parcel (${m.id}) transferred from FreeSurfer fsaverage via spherical registration onto fsaverage5 pial mesh (${m.triangles} triangles). Gyral parcel borders approximate macroanatomy and routinely span multiple cytoarchitectonic Brodmann areas and task-fMRI functional patches.`,
    },
    examples: [example],
    atlasNote: 'Modified FreeSurfer fsaverage5 pial surface with Desikan–Killiany gyral annotation (MNI305 space).',
    topics: [
      layerId,
      'cerebral cortex',
      'distributed networks',
      ...(association.toLowerCase().includes('recognition') ? ['recognition'] : []),
      ...(association.toLowerCase().includes('language') ? ['language'] : []),
      ...(association.toLowerCase().includes('memory') ? ['memory'] : []),
      ...(association.toLowerCase().includes('attention') ? ['attention'] : []),
    ],
    neighborIds: [...m.neighborIds],
    sourceIds: ['desikan', 'fischl', 'purves', 'fsaverage', 'annot'],
    homologId: `ctx-${other}-${m.atlasLabel}`,
    bounds: m.bounds,
  };
});

const expandedDeepStructures: BrainStructure[] = deepStructureSpecs.flatMap(spec => {
  const variants: { id: string; side: Laterality; homologId: string; namePrefix: string }[] =
    spec.idPattern === 'paired'
      ? [
          { id: `${spec.prefix}-lh-${spec.baseKey}`, side: 'left', homologId: `${spec.prefix}-rh-${spec.baseKey}`, namePrefix: 'Left ' },
          { id: `${spec.prefix}-rh-${spec.baseKey}`, side: 'right', homologId: `${spec.prefix}-lh-${spec.baseKey}`, namePrefix: 'Right ' },
        ]
      : [
          {
            id: `${spec.prefix}-${spec.baseKey}`,
            side: 'midline',
            homologId: `${spec.prefix}-${spec.baseKey}`,
            namePrefix: '',
          },
        ];

  return variants.map(v => {
    const dm = deepManifestMap.get(v.id);
    if (!dm) throw new Error(`Missing deep manifest geometry for ${v.id}`);
    const displayName = v.namePrefix
      ? `${v.namePrefix}${spec.commonName[0].toLowerCase()}${spec.commonName.slice(1)}`
      : spec.commonName;
    return {
      id: v.id,
      name: displayName,
      commonName: spec.commonName,
      aliases: [
        spec.baseKey,
        spec.parentGroup,
        ...spec.aliases,
        ...(v.side === 'left' ? ['LH', 'left hemisphere'] : v.side === 'right' ? ['RH', 'right hemisphere'] : ['midline', 'commissural']),
      ],
      parentId: `${spec.systemId}/${spec.parentGroup}`,
      side: v.side,
      systemId: spec.systemId,
      category: spec.category,
      layerId: spec.layerId,
      meshIds: [dm.meshId],
      summary: spec.summary,
      location: spec.location,
      functions: [spec.summary],
      sensory: spec.sensory,
      motor: spec.motor,
      cognitive: spec.cognitive,
      connections: spec.connections,
      levels: {
        beginner: spec.beginner,
        intermediate: spec.intermediate,
        advanced: `${spec.advanced} (${dm.triangles} mesh triangles in MNI305 world space.)`,
      },
      examples: spec.examples,
      atlasNote: spec.atlasNote,
      topics: [spec.systemId, spec.layerId, ...spec.topics],
      neighborIds: [...dm.neighborIds],
      sourceIds: spec.sourceIds,
      homologId: v.homologId,
      bounds: dm.bounds,
      ...('centerline' in dm && dm.centerline ? { centerline: dm.centerline } : {}),
    };
  });
});

export const structures: BrainStructure[] = [...corticalStructures, ...expandedDeepStructures];
export const structureById = Object.fromEntries(structures.map(s => [s.id, s])) as Record<string, BrainStructure>;

// Enforce strict bidirectional symmetry on neighborIds across all 149 structures
for (const s of structures) {
  for (const nbId of s.neighborIds) {
    const nb = structureById[nbId];
    if (nb && !nb.neighborIds.includes(s.id)) {
      nb.neighborIds.push(s.id);
    }
  }
}

export interface StructureSearchFilters {
  systemId?: AnatomicalSystemId | 'all';
  side?: Laterality | 'all';
  layerId?: BrainLayerId | 'all';
}

export function searchStructures(query: string, filters?: StructureSearchFilters): BrainStructure[] {
  const tokens = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const filtered = structures.filter(s => {
    if (filters?.systemId && filters.systemId !== 'all' && s.systemId !== filters.systemId) return false;
    if (filters?.side && filters.side !== 'all' && s.side !== filters.side) return false;
    if (filters?.layerId && filters.layerId !== 'all' && s.layerId !== filters.layerId) return false;

    if ((tokens.includes('left') || tokens.includes('lh')) && s.side !== 'left') return false;
    if ((tokens.includes('right') || tokens.includes('rh')) && s.side !== 'right') return false;
    if (tokens.includes('midline') && s.side !== 'midline') return false;

    if (!tokens.length) return true;
    const parent =
      s.systemId === 'cortex'
        ? `${s.side} cerebral hemisphere ${s.layerId} ${['frontal', 'parietal', 'temporal', 'occipital'].includes(s.layerId) ? 'lobe' : 'regions'}`
        : `${s.side} ${s.systemId} ${s.parentId} ${s.layerId}`;
    const primaryWords = [s.id, s.name, s.commonName, ...s.aliases, ...s.topics, s.category, parent]
      .join(' ')
      .toLowerCase()
      .split(/[^a-z0-9]+/);
    const fullText = [
      s.id,
      s.name,
      s.commonName,
      ...s.aliases,
      s.category,
      parent,
      s.summary,
      s.sensory,
      s.motor,
      s.cognitive,
      ...s.topics,
    ]
      .join(' ')
      .toLowerCase();
    return tokens.every(t => (t.length <= 4 ? primaryWords.some(w => w.startsWith(t)) : fullText.includes(t)));
  });

  if (!tokens.length) return filtered;
  const qLower = query.toLowerCase().trim();
  const score = (s: BrainStructure) => {
    const cn = s.commonName.toLowerCase();
    const nm = s.name.toLowerCase();
    const al = s.aliases.map(a => a.toLowerCase());
    if (cn === qLower || nm === qLower || s.id === qLower) return 100;
    if (al.some(a => a === qLower)) return 90;
    if (cn.startsWith(qLower) || nm.startsWith(qLower)) return 80;
    if (tokens.every(t => cn.includes(t) || nm.includes(t))) return 70;
    if (tokens.every(t => al.some(a => a.includes(t)) || cn.includes(t) || nm.includes(t))) return 60;
    return 10;
  };
  return filtered.sort((a, b) => score(b) - score(a));
}

export function searchUnavailableStructures(query: string) {
  const tokens = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!tokens.length) return [];
  return unavailableStructures.filter(u => {
    const text = [u.name, u.system, u.reason, ...u.aliases].join(' ').toLowerCase();
    return tokens.every(t => text.includes(t));
  });
}
