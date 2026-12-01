/**
 * Perception-simulation data model.
 *
 * Everything a disorder experience needs *descriptively* lives here — the simulation
 * kind, its modes, the seven-point educational guide and the processing pipeline —
 * while rendering lives in `src/components/brain/simulations/registry.ts`. Adding a
 * new condition therefore means: one record in `disorders.ts` + one record here +
 * (optionally) one new component registered under a new `SimulationKind`.
 *
 * These are illustrative educational models, never clinical reproductions.
 */
import { disorderById } from './disorders';

export type SimulationKind =
  | 'face-recognition'
  | 'object-recognition'
  | 'sound-recognition'
  | 'tactile-recognition'
  | 'language'
  | 'memory'
  | 'spatial-attention'
  | 'action-planning';

export interface SimulationMode {
  id: string;
  label: string;
  description: string;
}

export interface SimulationGuide {
  /** 1. What ability is being demonstrated? */
  ability: string;
  /** 2. What information enters the sensory system? */
  sensoryInput: string;
  /** 3. What processing may be affected? */
  affectedProcessing: string;
  /** 4. What may remain preserved? */
  preserved: string;
  /** 5. What the person might experience in everyday situations. */
  everyday: string;
  /** 6. Which brain structures or networks are relevant (relation to the 3D model). */
  anatomyRelation: string;
  /** 7. What the simulation cannot accurately reproduce. */
  cannotReproduce: string;
}

export interface SimulationStep {
  label: string;
  /** True when this processing stage is the one typically disrupted (all affected modes). */
  affected?: boolean;
  /**
   * When present, restricts disruption to specific modes — e.g. apperceptive vs.
   * associative visual agnosia, or aphasia profiles. Overrides `affected`.
   */
  affectedModes?: string[];
}

export interface DisorderSimulation {
  id: string;
  /** Root disorder id in `disorders.ts` (subtypes inherit their parent simulation). */
  disorderId: string;
  kind: SimulationKind;
  title: string;
  tagline: string;
  /** Comparison modes; the first entry is the neurotypical / intact reference. */
  modes: SimulationMode[];
  guide: SimulationGuide;
  processingSteps: SimulationStep[];
}

const DISCLAIMER =
  'Illustrative demonstration — one possible presentation. Experiences vary between individuals, and this simulation simplifies a complex neurological condition. It is educational only and never a diagnostic tool.';

export const simulationDisclaimer = DISCLAIMER;

export const simulations: DisorderSimulation[] = [
  {
    id: 'sim-visual-agnosia',
    disorderId: 'visual-agnosia',
    kind: 'object-recognition',
    title: 'Experience object recognition',
    tagline: 'See an object clearly — then try to know what it is.',
    modes: [
      { id: 'normal', label: 'Intact processing', description: 'Contours bind into a whole shape and meaning accesses normally.' },
      {
        id: 'apperceptive',
        label: 'Apperceptive form',
        description: 'Local edges are seen, but global shape assembly fails — even matching identical shapes is hard.',
      },
      {
        id: 'associative',
        label: 'Associative form',
        description: 'Shape perception and copying are intact, but the link from percept to meaning fails.',
      },
    ],
    guide: {
      ability: 'Recognizing everyday objects purely by sight — linking a seen shape to what it is and what it is for.',
      sensoryInput:
        'Light reaches the retina and early visual cortex: edges, contrast, colour and basic motion are detected normally. Basic eyesight is not the problem.',
      affectedProcessing:
        'The apperceptive form disrupts intermediate shape assembly in lateral occipital / ventral occipitotemporal cortex; the associative form leaves shape perception intact but disconnects it from semantic memory along the inferior longitudinal fasciculus, inferior fronto-occipital fasciculus and splenium.',
      preserved:
        'Recognition through touch or sound is usually immediate, and in the associative form people can often copy a drawing in detail without knowing what it depicts.',
      everyday:
        'Seeing a padlock on a table, describing its shiny curved loop — and only knowing what it is the moment it is placed in the hand.',
      anatomyRelation:
        'Highlight the disorder in the 3D model to compare the ventral visual stream (occipital → fusiform → anterior temporal) with its white-matter highways (ILF, IFOF, splenium).',
      cannotReproduce:
        'This browser demonstration does not reproduce the lived percept of agnosia; it contrasts intact basic vision with a blocked grouping or meaning stage using simplified line drawings.',
    },
    processingSteps: [
      { label: 'Retina → LGN → V1' },
      { label: 'Local edges & colour' },
      { label: 'Global shape assembly', affected: true, affectedModes: ['apperceptive'] },
      { label: 'Link to meaning', affected: true, affectedModes: ['associative'] },
      { label: 'Name & use the object' },
    ],
  },
  {
    id: 'sim-prosopagnosia',
    disorderId: 'prosopagnosia',
    kind: 'face-recognition',
    title: 'Experience face recognition',
    tagline: 'Faces stay sharp — identity is what goes missing.',
    modes: [
      { id: 'normal', label: 'Intact processing', description: 'Faces are seen and identities resolve automatically.' },
      {
        id: 'affected',
        label: 'Face-recognition difficulty',
        description: 'Facial features remain clearly visible, but identity does not resolve — voice and context still work.',
      },
    ],
    guide: {
      ability: 'Recognizing familiar people from their faces — the instant feeling that a face belongs to someone you know.',
      sensoryInput:
        'Clear visual detail of eyes, nose, mouth and facial configuration reaches the visual cortex. Acuity, feature detection and often expression reading are intact — faces are not blurry or distorted.',
      affectedProcessing:
        'Holistic configuration processing and identity access across the distributed face network (lateral occipital face patches, fusiform gyrus, anterior temporal pole, connected by the ILF, IFOF and uncinate) fail to activate person-identity memory.',
      preserved:
        'Voice recognition, gait, hairstyle, glasses and contextual knowledge usually remain usable — many people compensate by identifying others from these cues.',
      everyday:
        'Meeting a close friend in an unfamiliar aisle and not recognizing them until they say hello.',
      anatomyRelation:
        'The 3D model highlights a right-weighted but distributed network — there is no single universal “face spot”, which is why the disorder panel marks several structures with different evidence levels.',
      cannotReproduce:
        'This demonstration cannot reproduce the subjective feeling of unfamiliarity toward a known face; it removes identity labels in one mode while keeping the faces perfectly clear, which is a metaphor, not a symptom.',
    },
    processingSteps: [
      { label: 'Retina → visual cortex' },
      { label: 'Facial parts & features' },
      { label: 'Holistic face configuration', affected: true },
      { label: 'Access person-identity memory', affected: true },
      { label: 'Name & biographical knowledge' },
    ],
  },
  {
    id: 'sim-auditory-agnosia',
    disorderId: 'auditory-agnosia',
    kind: 'sound-recognition',
    title: 'Experience sound recognition',
    tagline: 'Hearing that a sound happened — without knowing what it is.',
    modes: [
      { id: 'normal', label: 'Intact processing', description: 'Sounds are heard and their sources recognized automatically.' },
      {
        id: 'affected',
        label: 'Sound-recognition difficulty',
        description: 'Loudness and pitch judgements stay accurate, but the source or meaning does not attach to the sound.',
      },
    ],
    guide: {
      ability: 'Recognizing what a sound means — its source and identity — not merely hearing that it occurred.',
      sensoryInput:
        'Sound pressure travels through the cochlea and brainstem relays to the medial geniculate nucleus and Heschl’s gyrus. Pure-tone hearing thresholds and alerting to sounds are preserved.',
      affectedProcessing:
        'Auditory belt and parabelt association cortex (superior/middle temporal gyrus), the acoustic radiation or the callosal isthmus fail to map the acoustic pattern onto a known sound category. Speech, music and environmental sounds can be affected differently depending on the lesion.',
      preserved:
        'Startle responses, loudness and pitch judgements, reading and writing (in pure word deafness), and vision generally remain intact.',
      everyday:
        'Hearing rain tap on the window and being unable to tell whether it is typing, frying or rain until looking outside.',
      anatomyRelation:
        'Explore the highlighted temporal lobe and acoustic radiations in the 3D model to see how far the sound must travel beyond primary hearing cortex.',
      cannotReproduce:
        'Synthesised browser tones stand in for real-world sounds; the demo cannot reproduce the experience of hearing familiar speech turn into unintelligible noise.',
    },
    processingSteps: [
      { label: 'Cochlea → brainstem → MGN' },
      { label: 'Primary auditory cortex (Heschl)' },
      { label: 'Spectrotemporal pattern analysis' },
      { label: 'Map pattern to sound category', affected: true },
      { label: 'Meaning, source & recognition' },
    ],
  },
  {
    id: 'sim-tactile-agnosia',
    disorderId: 'tactile-agnosia',
    kind: 'tactile-recognition',
    title: 'Experience recognition through touch',
    tagline: 'Feel every feature — yet not know what is in your hand.',
    modes: [
      { id: 'normal', label: 'Intact processing', description: 'Exploration builds a 3D object percept that reaches meaning quickly.' },
      {
        id: 'affected',
        label: 'Touch-recognition difficulty',
        description: 'Elementary touch is intact and features are describable, but the object is not identified by touch alone.',
      },
    ],
    guide: {
      ability: 'Recognizing a familiar object held in the hand with the eyes closed — astereognosis is the failure of this ability.',
      sensoryInput:
        'Skin receptors and proprioception deliver texture, temperature, edges and finger position to primary somatosensory cortex through the medial lemniscus and ventroposterior thalamus. These basics are preserved.',
      affectedProcessing:
        'Posterior parietal / parietal opercular association areas (S2, supramarginal gyrus) fail to integrate multi-finger exploration into a 3D haptic shape, or the link from intact touch percepts to temporal semantic memory is disrupted.',
      preserved:
        'Light touch, pinprick, vibration and temperature discrimination, skilled finger movements, and — decisively — visual identification of the same object and recognition with the other hand.',
      everyday:
        'Exploring a house key in one hand, accurately reporting “hard, cool metal with little notches”, yet being unable to say what it is until it moves to the other hand.',
      anatomyRelation:
        'The 3D model shows the somatosensory route: thalamus → postcentral gyrus → supramarginal/parietal operculum → insular and temporal association cortex.',
      cannotReproduce:
        'A pointer on a screen cannot simulate tactile sensation; the fingertip view is a schematic stand-in for local touch sampling, not what touch feels like.',
    },
    processingSteps: [
      { label: 'Skin & proprioception → S1' },
      { label: 'Elementary touch features' },
      { label: 'Multi-finger 3D integration', affected: true },
      { label: 'Link to object semantics', affected: true },
      { label: 'Recognize the object' },
    ],
  },
  {
    id: 'sim-aphasia',
    disorderId: 'aphasia',
    kind: 'language',
    title: 'Experience language difficulties',
    tagline: 'Same mind, same hearing — different language profiles.',
    modes: [
      { id: 'normal', label: 'Intact language', description: 'Comprehension, naming and repetition all work together.' },
      {
        id: 'nonfluent',
        label: 'Non-fluent profile',
        description: 'Effortful, sparse speech with relatively preserved comprehension (dorsal / frontal-insular involvement).',
      },
      {
        id: 'fluent',
        label: 'Fluent profile',
        description: 'Effortless speech full of word substitutions with impaired comprehension (posterior temporal involvement).',
      },
      {
        id: 'conduction',
        label: 'Conduction profile',
        description: 'Good comprehension and fluent speech, but repeating heard phrases fails (arcuate / supramarginal bottleneck).',
      },
    ],
    guide: {
      ability: 'Understanding and producing language — speaking, naming, repeating and reading written language.',
      sensoryInput:
        'Hearing, vision and the muscles of speech are intact. Aphasia is not deafness, not paralysis of the tongue and not a loss of intelligence.',
      affectedProcessing:
        'Dorsal pathways (arcuate fasciculus / SLF, supramarginal gyrus, inferior frontal cortex) support repetition and phonological assembly; ventral pathways (superior/middle temporal cortex, IFOF, uncinate) support comprehension and lexical semantics. Different lesions produce different profiles.',
      preserved:
        'General intelligence, non-verbal reasoning, emotional expression and — depending on the profile — either comprehension (non-fluent) or fluent speech production.',
      everyday:
        'Struggling to find a common word mid-sentence, or hearing a familiar sentence as if it were a foreign language while reading remains fluent.',
      anatomyRelation:
        'The 3D model highlights the left-dominant perisylvian network and its white-matter bottlenecks; select each structure to read its documented role.',
      cannotReproduce:
        'Real aphasias span many graded profiles and vary with fatigue and context. This demo models three selected profiles with written text, not the effort or emotion of living with aphasia.',
    },
    processingSteps: [
      { label: 'Hear / see the language input' },
      { label: 'Phonological & lexical analysis', affected: true, affectedModes: ['fluent', 'conduction'] },
      { label: 'Concept → word selection', affected: true, affectedModes: ['nonfluent', 'fluent'] },
      { label: 'Grammatical / motor planning', affected: true, affectedModes: ['nonfluent'] },
      { label: 'Speech or written output' },
    ],
  },
  {
    id: 'sim-amnesia',
    disorderId: 'amnesia',
    kind: 'memory',
    title: 'Experience memory difficulties',
    tagline: 'Live in the moment — while new moments fail to stick.',
    modes: [
      { id: 'normal', label: 'Intact memory', description: 'New experiences consolidate and can be recalled and recognized later.' },
      {
        id: 'affected',
        label: 'Amnestic profile',
        description: 'New episodic traces fade quickly while working memory, remote memory and skill learning stay preserved.',
      },
    ],
    guide: {
      ability: 'Forming new long-term memories (encoding/consolidation) and retrieving recent information — distinct from short-term working memory.',
      sensoryInput:
        'Perception, attention and moment-to-moment working memory operate normally: a person with amnesia can hold a conversation and repeat a digit sequence perfectly in the moment.',
      affectedProcessing:
        'The medial-temporal–diencephalic episodic circuit — hippocampus, entorhinal cortex, fornix, mammillary bodies, anterior thalamus and retrosplenial cortex — fails to bind experiences into durable memories.',
      preserved:
        'Working (short-term) memory, procedural/skill learning, language, personality and remote autobiographical memory (often with a temporally graded gradient: recent suffers, distant spares).',
      everyday:
        'Repeating the same conversation, sincerely believing a visitor has “just arrived”, while learning a new puzzle skill day by day without remembering practice.',
      anatomyRelation:
        'The Papez-circuit structures light up in the 3D model — follow hippocampus → fornix → mammillary bodies → anterior thalamus → cingulum.',
      cannotReproduce:
        'Many different disorders cause amnesia (hippocampal stroke, thiamine deficiency, neurodegeneration, transient causes). This demo shows one simplified anterograde pattern, not any individual’s experience.',
    },
    processingSteps: [
      { label: 'Perceive & attend (intact)' },
      { label: 'Working-memory rehearsal (intact)' },
      { label: 'Hippocampal binding', affected: true },
      { label: 'Systems consolidation', affected: true },
      { label: 'Durable long-term storage' },
    ],
  },
  {
    id: 'sim-hemispatial-neglect',
    disorderId: 'hemispatial-neglect',
    kind: 'spatial-attention',
    title: 'Experience spatial attention',
    tagline: 'Vision intact — attention no longer balances both sides.',
    modes: [
      { id: 'normal', label: 'Balanced attention', description: 'Both sides of space are explored and registered.' },
      {
        id: 'affected',
        label: 'Left-neglect profile',
        description: 'Spontaneous attention favours the right side; left stimuli are still visible when directly cued.',
      },
    ],
    guide: {
      ability: 'Distributing attention across space — noticing, exploring and responding to both sides of what is in front of you.',
      sensoryInput:
        'Both visual fields still reach primary visual cortex (neglect is not the same as blindness or a hemianopia; a field cut can co-exist but is a different problem).',
      affectedProcessing:
        'Right ventral frontoparietal attention network injury (temporoparietal junction, inferior frontal gyrus, insula) with SLF II/III disconnection unbalances bilateral spatial priority maps, so left space stops being spontaneously explored.',
      preserved:
        'Primary vision: when attention is explicitly directed left — by a cue, a sound or an instruction — items there can be seen and read perfectly well.',
      everyday:
        'Eating only from the right half of a plate, reading only the right half of lines, shaving only one side of the face — without being aware of the omission.',
      anatomyRelation:
        'The 3D model highlights right TPJ/supramarginal cortex, inferior frontal and insular regions with SLF II — compare with the intact left-hemisphere homologues.',
      cannotReproduce:
        'Real neglect is multimodal (visual, auditory, tactile and even imagined space) and includes motor and representational components. This scene models one visual-attentional aspect only.',
    },
    processingSteps: [
      { label: 'Both visual fields → V1 (intact)' },
      { label: 'Feature detection (intact)' },
      { label: 'Spatial priority maps', affected: true },
      { label: 'Conscious awareness & exploration', affected: true },
      { label: 'Response to the scene' },
    ],
  },
  {
    id: 'sim-apraxia',
    disorderId: 'apraxia',
    kind: 'action-planning',
    title: 'Experience skilled-action planning',
    tagline: 'Strong hand, intact tools — the action program will not assemble.',
    modes: [
      { id: 'normal', label: 'Intact praxis', description: 'Stored tool-use programs select and sequence the correct movement.' },
      {
        id: 'affected',
        label: 'Apraxic profile',
        description: 'Strength and sensation are intact, but learned action plans come out with spatial, postural or sequencing errors.',
      },
    ],
    guide: {
      ability: 'Performing or pantomiming learned, purposeful skilled actions such as using a screwdriver or waving goodbye.',
      sensoryInput:
        'Muscle strength, coordination, reflexes, sensation and task comprehension are intact — apraxia is not clumsiness or weakness.',
      affectedProcessing:
        'Left frontoparietal praxis representations (supramarginal/inferior parietal, premotor and inferior frontal cortices connected by SLF and callosal fibres) fail to select and sequence the stored movement program.',
      preserved:
        'Automatic movements in real contexts, general motor coordination, and often the ability to use an actual tool placed in the hand.',
      everyday:
        'Asked to pantomime slicing bread, producing a stiff vertical chop — or using a finger as if it were the toothbrush itself.',
      anatomyRelation:
        'Highlight the left frontoparietal network and SLF/callosal connections in the 3D model; note how close it lies to the language network.',
      cannotReproduce:
        'A step-ordering game cannot reproduce the postural and spatial errors clinicians observe in real limb apraxia; it illustrates program selection only.',
    },
    processingSteps: [
      { label: 'Understand the goal (intact)' },
      { label: 'Retrieve stored action program', affected: true },
      { label: 'Sequence the movement steps', affected: true },
      { label: 'Motor execution (intact)' },
      { label: 'Skilled action performed' },
    ],
  },
];

export const simulationByDisorderId: Record<string, DisorderSimulation> = {};
for (const sim of simulations) {
  simulationByDisorderId[sim.disorderId] = sim;
  // Subtypes (e.g. apperceptive / associative visual agnosia) inherit the parent simulation.
  const record = disorderById[sim.disorderId];
  for (const sub of record?.subtypes ?? []) simulationByDisorderId[sub.id] = sim;
}

export function simulationForDisorderId(disorderId: string | null | undefined): DisorderSimulation | null {
  if (!disorderId) return null;
  return simulationByDisorderId[disorderId] ?? null;
}
