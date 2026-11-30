import type { BrainDisorder } from '../../types/brain';
import { structureById } from './structures';
import { networkById } from './networks';
import { sourceById } from './sources';

export const agnosiaContentRequirements = {
  subtypeIds: ['visual', 'auditory', 'tactile', 'apperceptive-visual', 'associative-visual', 'prosopagnosia'],
  requiredSections: ['definition', 'normalFunction', 'sensoryPathways', 'associationAreas', 'symptoms', 'recognitionVsSensation', 'references', 'limitations'],
  editorialNote: 'Distinguish elementary sensation from recognition. Record subtype-specific and side-specific evidence; do not assume one lesion site. Do not label whole anatomical parcels as exact functional ROIs.',
} as const;

export const disorders: BrainDisorder[] = [
  {
    id: 'visual-agnosia',
    name: 'Visual agnosia',
    category: 'Agnosia (modality-specific recognition)',
    overview: 'Impaired recognition of visually presented objects despite preserved elementary visual acuity, brightness/color detection, general intellect, and instant recognition when touching or hearing the same object.',
    definition: 'A family of acquired ventral visual-stream disorders in which early retinogeniculocalcarine sensation reaches cortex sufficiently to detect visual elements, yet perceptual shape synthesis or semantic access fails.',
    normalFunction: 'Healthy visual recognition integrates retinotopic edge/contrast cues from pericalcarine cortex into 3D shape representations (lateral occipital/fusiform) linked bidirectionally via ILF and IFOF to multimodal semantic memory (anterior/middle temporal and frontal hubs).',
    cognitiveFunctions: ['Visual form grouping', 'View-invariant object perception', 'Visual-to-semantic access'],
    recognitionVsSensation: 'Elementary sensation (visual acuity, light detection, basic motion/color) is intact or insufficient to explain the deficit—unlike ocular blindness or primary V1/optic-radiation hemianopia—yet the person cannot recognize what the seen object is until touching or hearing it.',
    sensoryPathways: ['Optic chiasm → Thalamic LGN → Optic radiation → Pericalcarine cortex (early retinotopic input generally preserved at least partially)'],
    associationAreas: ['Bilateral or dominant lateral occipital cortex', 'Fusiform and lingual gyri', 'Inferior temporal and temporal polar association cortices', 'Inferior longitudinal (ILF), inferior fronto-occipital (IFOF) and splenial callosal tracts'],
    mechanisms: [
      'Disruption of intermediate visual shape integration (apperceptive spectrum)',
      'Disconnection between intact visual structural descriptions and multimodal semantic stores along ILF/IFOF/splenium (associative spectrum)',
    ],
    symptoms: [
      { description: 'Inability to name or demonstrate the use of a visually presented everyday object (e.g., keys, wristwatch)', qualifiers: ['Modality-specific to vision'] },
      { description: 'Immediate, effortless identification as soon as the object is placed in the hand or makes its characteristic sound', qualifiers: ['Confirms preserved semantic memory and naming'] },
    ],
    affectedStructureIds: [
      'ctx-lh-lateraloccipital', 'ctx-rh-lateraloccipital',
      'ctx-lh-fusiform', 'ctx-rh-fusiform',
      'ctx-lh-lingual', 'ctx-rh-lingual',
      'ctx-lh-inferiortemporal', 'ctx-rh-inferiortemporal',
      'wm-lh-ilf', 'wm-rh-ilf', 'wm-lh-ifof', 'wm-rh-ifof', 'wm-cc-posterior',
    ],
    affectedNetworkIds: ['visual-recognition', 'visual-processing'],
    structureContributions: [
      { structureId: 'ctx-lh-lateraloccipital', role: 'Intermediate 3D contour and shape grouping; bilateral injury impairs perceptual form assembly.', evidenceLevel: 'established' },
      { structureId: 'ctx-lh-fusiform', role: 'High-level ventral visual feature and category representations.', evidenceLevel: 'established' },
      { structureId: 'wm-lh-ilf', role: 'Ventral white-matter highway linking occipital visual form to anterior temporal semantic memory.', evidenceLevel: 'network-level' },
      { structureId: 'wm-cc-posterior', role: 'Splenial commissure transferring right-hemisphere visual form to left-hemisphere semantic/lexical systems.', evidenceLevel: 'established' },
    ],
    establishedVsSimplified: {
      established: 'Lissauer’s apperceptive vs. associative distinction reflects a continuum of ventral stream computations rather than two rigid boxes; lesions are heterogeneous and often involve underlying white matter (ILF, IFOF, splenium).',
      simplified: 'Educational diagrams separate "shape assembly" (lateral occipital) from "meaning access" (ventral temporal/ILF), though recurrent feedback links them continuously.',
    },
    educationalExamples: [
      {
        title: 'Hypothetical vignette: Sight vs. touch dissociation',
        description: 'An educational case student observes a padlock on a table, describes its shiny curved loop and rectangular base, yet cannot tell what it is—then touches it for one second and immediately says, "It’s a padlock."',
        illustrative: true,
      },
    ],
    references: [sourceById['farah-agnosia'], sourceById['goodale'], sourceById['bauer-agnosia']],
    limitations: [
      'Educational synthesis only; never use for clinical diagnosis.',
      'There is no single "agnosia center"—highlighted Desikan–Killiany parcels represent broad cortical and tract territories participating in ventral visual recognition.',
    ],
    subtypes: [
      {
        id: 'apperceptive-visual',
        name: 'Apperceptive visual agnosia',
        category: 'Visual agnosia subtype',
        overview: 'Failure to integrate local visual edges, luminance and contours into a coherent global 3D object percept despite preserved basic visual acuity and brightness detection.',
        definition: 'Impaired intermediate perceptual organization in extrastriate occipital/occipitotemporal networks, preventing construction of a stable structural description of seen shapes.',
        normalFunction: 'Extrastriate lateral occipital and ventral occipital circuits group local V1 orientation cues across occlusion, shading and viewpoint into unified object forms.',
        cognitiveFunctions: ['Perceptual contour grouping', 'Figure–ground segregation', 'Viewpoint-invariant shape matching'],
        recognitionVsSensation: 'Local brightness, color and isolated line orientation can be detected, yet global shape perception fails—so the person cannot copy a simple line drawing or match two views of the same unfamiliar shape.',
        sensoryPathways: ['Retinogeniculocalcarine pathway delivers local feature fragments to occipital cortex'],
        associationAreas: ['Bilateral lateral occipital cortex', 'Lingual and posterior fusiform gyri'],
        mechanisms: ['Widespread bilateral posterior/lateral occipital cortical or hypoxic injury disrupting mid-level perceptual grouping while dorsal visuomotor grasping (via superior parietal stream) may remain surprisingly preserved'],
        symptoms: [
          { description: 'Severely impaired copying of simple geometric drawings and failure to match identical shapes across angles', qualifiers: ['Distinguishes apperceptive from associative agnosia'] },
          { description: 'Preserved ability to draw an object from memory or recognize it instantly by touch or verbal definition', qualifiers: ['Demonstrates intact stored semantic knowledge'] },
        ],
        affectedStructureIds: [
          'ctx-lh-lateraloccipital', 'ctx-rh-lateraloccipital',
          'ctx-lh-lingual', 'ctx-rh-lingual',
          'ctx-lh-cuneus', 'ctx-rh-cuneus',
        ],
        affectedNetworkIds: ['visual-recognition', 'visual-processing'],
        structureContributions: [
          { structureId: 'ctx-lh-lateraloccipital', role: 'Overlaps object-selective lateral occipital complex (LOC) critical for 3D shape perception.', evidenceLevel: 'established' },
          { structureId: 'ctx-rh-lateraloccipital', role: 'Bilateral involvement typically required to prevent compensation across hemispheres.', evidenceLevel: 'established' },
        ],
        establishedVsSimplified: {
          established: 'Patients such as Goodale & Milner’s classic ventral-stream cases could accurately scale finger grip aperture to grasp plaques (dorsal stream) whose orientation or shape they could not consciously judge (ventral stream).',
          simplified: 'Grouped onto whole lateral occipital and lingual DK parcels; clinical lesions rarely respect sulcal boundaries.',
        },
        educationalExamples: [
          {
            title: 'Hypothetical vignette: Unable to copy, able to grasp',
            description: 'Presented with overlapping line drawings of a fork and a key, the learner traces individual lines piecemeal without seeing whole shapes, yet reaches out with an accurately scaled hand grip to pick up the real fork.',
            illustrative: true,
          },
        ],
        references: [sourceById['goodale'], sourceById['farah-agnosia']],
        limitations: ['Educational illustration; apperceptive agnosia encompasses multiple sub-profiles (form agnosia vs. integrative agnosia).'],
      },
      {
        id: 'associative-visual',
        name: 'Associative visual agnosia',
        category: 'Visual agnosia subtype',
        overview: 'Preserved ability to perceive, match and painstakingly copy complex visual shapes, paired with an inability to link that intact visual percept to stored semantic meaning ("a normal percept stripped of its meaning").',
        definition: 'Ventral occipitotemporal cortical or white-matter disconnection preventing structured visual representations from activating multimodal conceptual knowledge.',
        normalFunction: 'Ventral fusiform, inferior temporal and parahippocampal cortices communicate bidirectionally via ILF, IFOF and the splenium of the corpus callosum with anterior temporal and perisylvian semantic systems.',
        cognitiveFunctions: ['Visual-to-semantic mapping', 'Cross-modal conceptual retrieval', 'Category-level object identification'],
        recognitionVsSensation: 'Both primary sensation AND mid-level shape perception are demonstrably intact (the person can copy a detailed drawing of an anchor accurately), yet cannot say what an anchor is used for until given its name or allowed to touch one.',
        sensoryPathways: ['Optic radiation, V1 and extrastriate shape-assembly stages remain functional enough to build a visual structural description'],
        associationAreas: ['Left or bilateral ventral occipitotemporal cortex (fusiform, inferior temporal, parahippocampal)', 'Inferior longitudinal fasciculus (ILF)', 'Splenium of corpus callosum & forceps major'],
        mechanisms: ['Ventromedial occipitotemporal lesions or disconnection of left/bilateral ILF and splenial callosal fibers isolating visual perception from semantic memory'],
        symptoms: [
          { description: 'Accurate, slavish line-by-line copying of complex figures that the person still cannot identify afterward', qualifiers: ['Hallmark dissociation from apperceptive agnosia'] },
          { description: 'Inability to sort silent pictures by functional category (e.g., grouping an umbrella with a raincoat) despite matching identical pictures', qualifiers: ['Semantic access failure, not merely a naming/anomia deficit'] },
        ],
        affectedStructureIds: [
          'ctx-lh-fusiform', 'ctx-rh-fusiform',
          'ctx-lh-inferiortemporal', 'ctx-lh-parahippocampal', 'ctx-lh-temporalpole',
          'wm-lh-ilf', 'wm-lh-ifof', 'wm-cc-posterior', 'wm-forceps-major',
        ],
        affectedNetworkIds: ['visual-recognition'],
        structureContributions: [
          { structureId: 'ctx-lh-fusiform', role: 'Left/bilateral ventral occipitotemporal interface linking visual form to conceptual semantics.', evidenceLevel: 'established' },
          { structureId: 'wm-lh-ilf', role: 'Disconnection interrupts anterior propagation from fusiform to anterior temporal semantic hub.', evidenceLevel: 'network-level' },
          { structureId: 'wm-cc-posterior', role: 'Prevents intact right-hemisphere visual percepts from reaching left-hemisphere semantic/language systems.', evidenceLevel: 'established' },
        ],
        establishedVsSimplified: {
          established: 'Distinguished clinically from optic aphasia (where semantic pantomime succeeds and only verbal naming fails) by testing non-verbal semantic matching.',
          simplified: 'Shown across canonical left-weighted/bilateral ventral parcels and tracts; individual lesion topology varies.',
        },
        educationalExamples: [
          {
            title: 'Hypothetical vignette: Detailed copy without meaning',
            description: 'Shown a picture of a whistle, the learner produces a recognizable pencil copy, yet guesses it might be a spoon—until hearing its sharp trill and immediately identifying it.',
            illustrative: true,
          },
        ],
        references: [sourceById['farah-agnosia'], sourceById['bauer-agnosia'], sourceById['catani-tracts']],
        limitations: ['Educational model only; does not diagnose visual agnosia or distinguish individual vascular territories.'],
      },
    ],
  },
  {
    id: 'prosopagnosia',
    name: 'Prosopagnosia (face recognition impairment)',
    category: 'Agnosia (face-selective / ventral network)',
    overview: 'Selective difficulty recognizing familiar faces—sometimes even close family members or one’s own photograph—despite intact vision, preserved object reading/recognition in many cases, and immediate person recognition by voice, gait or clothing.',
    definition: 'Acquired or developmental dysfunction within the distributed, predominantly right-lateralized or bilateral occipitotemporal–anterior temporal face-processing network.',
    normalFunction: 'Face identity recognition emerges across a distributed network: lateral occipital patches analyze facial features, middle/posterior fusiform regions integrate holistic face geometry, STS tracks dynamic gaze/expression, and anterior temporal + uncinate/ILF/IFOF connections link faces to person-specific biographical memory.',
    cognitiveFunctions: ['Holistic face configuration processing', 'View-invariant facial identity matching', 'Visual access to person-identity memory'],
    recognitionVsSensation: 'The viewer clearly sees eyes, nose, mouth and often facial expressions or age cues, yet the holistic configuration fails to trigger familiarity or identity—whereas hearing a single spoken syllable from the person triggers immediate recognition.',
    sensoryPathways: ['Retinogeniculocalcarine visual pathway and optic radiations deliver intact visual detail to occipital cortex'],
    associationAreas: ['Right and/or bilateral fusiform gyrus', 'Lateral occipital cortex', 'Anterior temporal pole &banks of STS', 'Right inferior longitudinal (ILF) and inferior fronto-occipital (IFOF) fasciculi'],
    mechanisms: [
      'Apperceptive-type prosopagnosia: posterior/middle fusiform–occipital disruption impairing holistic facial geometry perception',
      'Associative/amnestic prosopagnosia: right anterior temporal or ILF disconnection isolating intact face perception from person-specific semantic stores',
    ],
    symptoms: [
      { description: 'Failure to recognize familiar colleagues, friends or family members from facial features alone', qualifiers: ['Often relies on hairstyle, voice, glasses or context clues'] },
      { description: 'Preserved ability to recognize voices, emotional tone and everyday non-face objects (though fine within-category visual distinctions like bird or car models may co-occur)', qualifiers: ['Highlights distributed network specificity debates'] },
    ],
    affectedStructureIds: [
      'ctx-rh-fusiform', 'ctx-lh-fusiform',
      'ctx-rh-lateraloccipital', 'ctx-lh-lateraloccipital',
      'ctx-rh-temporalpole', 'ctx-rh-bankssts',
      'sub-rh-amygdala',
      'wm-rh-ilf', 'wm-rh-ifof', 'wm-rh-uncinate',
    ],
    affectedNetworkIds: ['face-perception', 'visual-recognition'],
    structureContributions: [
      { structureId: 'ctx-rh-fusiform', role: 'Contains right fusiform face-selective patches (FFA1/FFA2); right or bilateral damage is the most frequent cortical correlate of acquired prosopagnosia.', evidenceLevel: 'established' },
      { structureId: 'ctx-rh-lateraloccipital', role: 'Overlaps occipital face area (OFA) contributing early facial part geometry.', evidenceLevel: 'established' },
      { structureId: 'ctx-rh-temporalpole', role: 'Anterior temporal face patch linking facial appearance to biographical person memory.', evidenceLevel: 'network-level' },
      { structureId: 'wm-rh-ilf', role: 'Reduced microstructural connectivity along right ILF is documented in both acquired and developmental prosopagnosia.', evidenceLevel: 'network-level' },
    ],
    establishedVsSimplified: {
      established: 'Prosopagnosia does NOT arise from a single universal "face spot": lesions in right occipital cortex, fusiform gyrus, anterior temporal cortex or connecting ILF tracts produce distinct perceptual vs. associative subtypes.',
      simplified: 'Whole fusiform and lateral occipital gyral parcels are highlighted here because individual millimeter-scale FFA/OFA patches cannot be defined without a subject-specific fMRI localizer.',
    },
    educationalExamples: [
      {
        title: 'Hypothetical vignette: Recognizing the voice, not the face',
        description: 'Meeting a close friend unexpectedly in an unfamiliar supermarket aisle, a learner looks directly at the friend’s face without recognition—until the friend says "Hello!" and is recognized instantly.',
        illustrative: true,
      },
    ],
    references: [sourceById['haxby'], sourceById['duchaine'], sourceById['farah-agnosia'], sourceById['xtract']],
    limitations: [
      'Whole Desikan–Killiany fusiform gyrus is NOT the fusiform face area (FFA).',
      'Educational overview only; developmental and acquired prosopagnosia differ substantially in etiology and compensation.',
    ],
  },
  {
    id: 'auditory-agnosia',
    name: 'Auditory agnosia',
    category: 'Agnosia (modality-specific recognition)',
    overview: 'Impaired recognition of spoken words (pure word deafness), environmental sounds (sound agnosia), or music (amusia) despite preserved peripheral hearing on standard pure-tone audiometry.',
    definition: 'Cortical or subcortical thalamotemporal auditory network dysfunction in which sounds are heard as audible acoustic events, yet cannot be mapped onto recognizable sound categories or phonological forms.',
    normalFunction: 'Brainstem and medial geniculate thalamic relays deliver frequency-time cues via the acoustic radiation to Heschl’s transverse temporal gyrus, which feeds superior and middle temporal belt/parabelt networks for environmental sound and speech recognition.',
    cognitiveFunctions: ['Spectrotemporal acoustic pattern analysis', 'Environmental sound identification', 'Phonological speech decoding'],
    recognitionVsSensation: 'Pure-tone hearing thresholds and startle/alerting to quiet sounds are preserved—the person hears that a sound occurred and can often judge loudness—but cannot recognize whether it is jingling keys, a barking dog, or spoken syllables, while reading written words fluently.',
    sensoryPathways: ['Brainstem cochlear/collicular relays → Thalamic MGN → Sublenticular acoustic radiation → Transverse temporal cortex (Heschl’s gyrus)'],
    associationAreas: ['Bilateral superior temporal gyrus (auditory belt/parabelt)', 'Middle temporal gyrus', 'Mid-posterior corpus callosum (isthmus)'],
    mechanisms: [
      'Bilateral temporal belt/Heschl lesions or subcortical acoustic-radiation disconnections isolating auditory association cortex from ascending MGN input',
      'Left temporal lesion combined with callosal isthmus disconnection isolating speech-dominant temporal cortex from both ears (pure word deafness)',
    ],
    symptoms: [
      { description: 'Environmental sound agnosia: confusing a ringing telephone, running water and applause despite hearing them clearly', qualifiers: ['Often associated with right or bilateral temporal involvement'] },
      { description: 'Pure word deafness: spoken language sounds like muffled foreign noise or static while reading, writing and speaking remain intact', qualifiers: ['Dissociates pre-lexical auditory decoding from aphasia'] },
    ],
    affectedStructureIds: [
      'ctx-lh-transversetemporal', 'ctx-rh-transversetemporal',
      'ctx-lh-superiortemporal', 'ctx-rh-superiortemporal',
      'ctx-lh-middletemporal', 'ctx-rh-middletemporal',
      'wm-lh-acoustic-radiation', 'wm-rh-acoustic-radiation',
      'wm-cc-mid-posterior',
    ],
    affectedNetworkIds: ['auditory-processing', 'auditory-language'],
    structureContributions: [
      { structureId: 'ctx-lh-transversetemporal', role: 'Primary/core auditory territory analyzing rapid temporal transitions critical for speech consonants.', evidenceLevel: 'established' },
      { structureId: 'ctx-rh-superiortemporal', role: 'Auditory belt/parabelt critical for spectral timbre, environmental sound identity and musical contour.', evidenceLevel: 'established' },
      { structureId: 'wm-lh-acoustic-radiation', role: 'Sublenticular thalamocortical input; bilateral interruption disconnects cortical sound recognition.', evidenceLevel: 'established' },
    ],
    establishedVsSimplified: {
      established: 'Because ascending brainstem auditory pathways project bilaterally to both thalami, unilateral cortical damage rarely causes deafness; clinically significant auditory agnosia typically involves bilateral temporal/sublenticular lesions or unilateral + callosal disconnection.',
      simplified: 'Grouped across transverse and superior temporal parcels without separating core A1 from lateral belt fields.',
    },
    educationalExamples: [
      {
        title: 'Hypothetical vignette: Hearing clearly without recognizing sound identity',
        description: 'Hearing rain tapping on a window, a learner turns toward the window and notes a steady crisp noise, yet cannot tell whether it is typing, frying food or rain until looking outside.',
        illustrative: true,
      },
    ],
    references: [sourceById['bauer-agnosia'], sourceById['hickok-poeppel'], sourceById['xtract']],
    limitations: ['Educational overview only; peripheral sensorineural hearing loss and central auditory processing profiles require clinical audiological assessment.'],
  },
  {
    id: 'tactile-agnosia',
    name: 'Tactile agnosia (astereognosis)',
    category: 'Agnosia (modality-specific recognition)',
    overview: 'Inability to recognize familiar objects held in the hand by touch alone (eyes closed) despite preserved elementary touch sensitivity, temperature, pain, vibration and finger motor exploration.',
    definition: 'Unilateral (typically contralesional hand) somatosensory association disorder in which elementary cutaneous and proprioceptive inputs fail to integrate into a 3D haptic object representation or connect to semantic memory.',
    normalFunction: 'Ascending lemniscal inputs reach postcentral primary somatosensory cortex (S1) via the superior thalamic radiation, then integrate across parietal opercular S2, supramarginal and superior parietal cortices to construct 3D tactile shape, texture and size.',
    cognitiveFunctions: ['Haptic 3D shape synthesis (macrogeometry)', 'Microgeometric texture integration', 'Tactile-to-semantic object recognition'],
    recognitionVsSensation: 'Light touch, pinprick, two-point discrimination and finger proprioception are preserved enough to describe "cold, flat, metallic, serrated edge," yet the person cannot recognize the object in that hand until opening their eyes or transferring it to the unaffected hand.',
    sensoryPathways: ['Medulla/pons medial lemniscus → Ventroposterior thalamus → Superior thalamic radiation → Postcentral gyrus (S1)'],
    associationAreas: ['Contralateral supramarginal gyrus & parietal operculum (S2)', 'Superior parietal cortex', 'Posterior insula', 'Central corpus callosum (for interhemispheric tactile naming)'],
    mechanisms: [
      'Apperceptive haptic impairment (amorphognosia/ahylognosia): posterior parietal/opercular disruption of 3D tactile form and texture synthesis',
      'Associative tactile agnosia: disconnection of intact somatosensory structural percepts (parietal/insular) from ventrolateral temporal semantic memory',
    ],
    symptoms: [
      { description: 'Inability to identify a coin, button or paperclip placed in the contralesional hand with eyes closed', qualifiers: ['Hand-specific when lesion is unilateral'] },
      { description: 'Immediate recognition when the exact same item is placed in the opposite hand or viewed visually', qualifiers: ['Rules out general semantic loss or anomia'] },
    ],
    affectedStructureIds: [
      'ctx-lh-postcentral', 'ctx-rh-postcentral',
      'ctx-lh-supramarginal', 'ctx-rh-supramarginal',
      'ctx-lh-superiorparietal', 'ctx-rh-superiorparietal',
      'ctx-lh-insula', 'ctx-rh-insula',
      'wm-lh-thalamic-radiation', 'wm-rh-thalamic-radiation',
      'wm-cc-central',
    ],
    affectedNetworkIds: ['somatosensory-processing', 'sensorimotor'],
    structureContributions: [
      { structureId: 'ctx-rh-postcentral', role: 'Primary somatosensory cortex (areas 3b/1/2) providing elementary contralateral cutaneous and proprioceptive features.', evidenceLevel: 'established' },
      { structureId: 'ctx-rh-supramarginal', role: 'Inferior parietal & opercular association territory integrating multi-finger exploration into 3D haptic form.', evidenceLevel: 'established' },
      { structureId: 'ctx-rh-insula', role: 'Posterior/granular insula links S2 haptic representations toward limbic and temporal semantic hubs.', evidenceLevel: 'network-level' },
    ],
    establishedVsSimplified: {
      established: 'True tactile agnosia requires demonstrating intact elementary somatosensory thresholds (distinguishing it from cortical sensory loss after S1/thalamic stroke) and intact exploratory finger movements.',
      simplified: 'Parietal opercular S2 sits on the deep bank of supramarginal/postcentral parcels and is not segmented as an isolated sub-parcel.',
    },
    educationalExamples: [
      {
        title: 'Hypothetical vignette: Feeling features without recognizing the key',
        description: 'Eyes closed, a learner explores a house key in the left hand, accurately reporting "hard, cool metal, flat with little notches," yet cannot tell what object it is until shifting it to the right hand.',
        illustrative: true,
      },
    ],
    references: [sourceById['bauer-agnosia'], sourceById['purves'], sourceById['xtract']],
    limitations: ['Educational overview only; peripheral neuropathy, dorsal-column sensory ataxia and motor weakness must always be distinguished in real neurology.'],
  },
  {
    id: 'aphasia',
    name: 'Aphasia (distributed language network syndromes)',
    category: 'Language & communication disorders',
    overview: 'Acquired impairment of language production, comprehension, repetition, reading or writing caused by injury to distributed left-dominant (or bilateral) perisylvian cortical and white-matter networks—not loss of vocal muscle strength or general intelligence.',
    definition: 'Multimodal core language system disruption across dorsal phonological-articulatory pathways (arcuate/SLF, supramarginal, inferior frontal/premotor) and ventral lexical-semantic pathways (superior/middle/polar temporal, IFOF, uncinate).',
    normalFunction: 'Fluent human language relies on rapid interplay between bilateral superior/middle temporal comprehension networks and predominantly left-lateralized frontoparietal-cerebellar syntactic and phonological-motor systems.',
    cognitiveFunctions: ['Lexical-semantic comprehension', 'Syntactic assembly & parsing', 'Phonological encoding & speech repetition'],
    recognitionVsSensation: 'Hearing acuity and vocal-cord/tongue muscle strength can be completely intact, yet symbolic linguistic mapping between concepts, grammar and phonological sequences breaks down across spoken AND written modalities.',
    symptoms: [
      { description: 'Non-fluent/expressive pattern: effortful, halting speech and simplified grammar with relatively preserved everyday comprehension', qualifiers: ['Requires broader fronto-insular/subcortical involvement than pars opercularis alone'] },
      { description: 'Fluent/receptive pattern: effortless prosodic speech containing sound/word substitutions (paraphasias) paired with impaired word comprehension', qualifiers: ['Posterior superior/middle temporal & inferior parietal network'] },
      { description: 'Conduction pattern: fluent speech and good comprehension with marked difficulty repeating heard phrases and frequent self-corrected sound errors', qualifiers: ['Dorsal arcuate fasciculus / supramarginal interface'] },
    ],
    affectedStructureIds: [
      'ctx-lh-parsopercularis', 'ctx-lh-parstriangularis', 'ctx-lh-parsorbitalis',
      'ctx-lh-precentral', 'ctx-lh-insula',
      'ctx-lh-superiortemporal', 'ctx-lh-middletemporal', 'ctx-lh-temporalpole',
      'ctx-lh-supramarginal', 'ctx-lh-inferiorparietal',
      'wm-lh-arcuate', 'wm-lh-slf2', 'wm-lh-ifof', 'wm-lh-uncinate',
      'cb-rh-posterior-superior',
    ],
    affectedNetworkIds: ['auditory-language', 'auditory-processing'],
    structureContributions: [
      { structureId: 'ctx-lh-parsopercularis', role: 'Posterior inferior frontal node supporting phonological-articulatory sequencing and syntactic hierarchy.', evidenceLevel: 'established' },
      { structureId: 'ctx-lh-superiortemporal', role: 'Phonological recognition and auditory-verbal feedback control.', evidenceLevel: 'established' },
      { structureId: 'ctx-lh-middletemporal', role: 'Core lexical-semantic hub; chronic comprehension deficits correlate strongly with middle temporal + white-matter damage.', evidenceLevel: 'established' },
      { structureId: 'wm-lh-arcuate', role: 'Dorsal stream white-matter bottleneck; disconnection impairs verbatim repetition and phonological assembly.', evidenceLevel: 'established' },
    ],
    establishedVsSimplified: {
      established: 'Modern lesion-symptom mapping shows chronic Broca’s aphasia rarely follows isolated Broca-area cortical damage without underlying arcuate/SLF/insular white-matter injury, and chronic Wernicke comprehension deficits critically involve middle temporal and ventral white-matter bottlenecks.',
      simplified: 'Classic textbook "Broca’s area + Wernicke’s area" diagrams oversimplify a broad dual-stream cortical-subcortical network.',
    },
    educationalExamples: [
      {
        title: 'Hypothetical vignette: Dorsal repetition vs. ventral comprehension',
        description: 'Comparing two network profiles shows how dorsal arcuate/supramarginal disruption impairs repeating "no ifs, ands, or buts" despite clear understanding, whereas posterior/middle temporal disruption impairs matching spoken words to their meaning.',
        illustrative: true,
      },
    ],
    references: [sourceById['hickok-poeppel'], sourceById['catani-tracts'], sourceById['xtract']],
    limitations: [
      'Educational model only; language lateralization varies (especially in left-handed or ambidextrous individuals).',
      'Desikan–Killiany gyral parcels do not delineate individual functional language zones.',
    ],
  },
  {
    id: 'amnesia',
    name: 'Amnesia (hippocampal–diencephalic episodic memory syndromes)',
    category: 'Memory & consolidation disorders',
    overview: 'Severe impairment in forming new long-term declarative/episodic memories (anterograde amnesia) and/or retrieving recent memories, while immediate working memory, language, intellect and procedural motor learning remain preserved.',
    definition: 'Disruption anywhere along the interconnected medial temporal–fornix–mammillary–anterior thalamic–retrosplenial episodic memory circuit.',
    normalFunction: 'The hippocampus binds distributed neocortical sensory/contextual representations (via entorhinal/parahippocampal gateways) and coordinates consolidation across the fornix, mammillary bodies, anterior thalamus and cingulum bundle.',
    cognitiveFunctions: ['Episodic spatiotemporal encoding', 'Relational memory binding', 'Systems-level memory consolidation'],
    recognitionVsSensation: 'Moment-to-moment perception, conversation, digit span (frontoparietal working memory) and motor skill learning (striatal/cerebellar procedural memory) remain intact, yet newly experienced events fade within minutes once attention shifts.',
    symptoms: [
      { description: 'Anterograde episodic amnesia: inability to recall conversations, meals or visitors from 15 minutes earlier despite normal engagement in the moment', qualifiers: ['Medial temporal OR diencephalic Papez-circuit injury'] },
      { description: 'Temporally graded retrograde sparing: remote childhood autobiographical facts and general vocabulary are typically far better preserved than recent events', qualifiers: ['Reflects neocortical systems consolidation'] },
      { description: 'Intact procedural learning: steady day-by-day improvement on mirror-tracing or motor puzzles without conscious memory of ever practicing the task', qualifiers: ['Demonstrates multiple independent memory systems'] },
    ],
    affectedStructureIds: [
      'sub-lh-hippocampus', 'sub-rh-hippocampus',
      'wm-lh-fornix', 'wm-rh-fornix',
      'sub-mammillary',
      'sub-lh-thalamus', 'sub-rh-thalamus',
      'ctx-lh-entorhinal', 'ctx-rh-entorhinal',
      'ctx-lh-parahippocampal', 'ctx-rh-parahippocampal',
      'ctx-lh-isthmuscingulate', 'ctx-rh-isthmuscingulate',
      'wm-lh-cingulum', 'wm-rh-cingulum',
    ],
    affectedNetworkIds: ['memory-context', 'learning-cognition'],
    structureContributions: [
      { structureId: 'sub-lh-hippocampus', role: 'Core relational binding formation; bilateral injury produces classic medial-temporal anterograde amnesia.', evidenceLevel: 'established' },
      { structureId: 'wm-lh-fornix', role: 'Hippocampal efferent tract; bilateral fornix transection replicates severe episodic amnesia.', evidenceLevel: 'established' },
      { structureId: 'sub-mammillary', role: 'Diencephalic memory node vulnerable to metabolic thiamine deficiency (Korsakoff syndrome).', evidenceLevel: 'established' },
      { structureId: 'sub-lh-thalamus', role: 'Anterior/mediodorsal thalamic nuclei; strategic paramedian thalamic infarction causes diencephalic amnesia.', evidenceLevel: 'established' },
    ],
    establishedVsSimplified: {
      established: 'Episodic amnesia is a circuit syndrome (Aggleton & Brown, 1999): damage to the fornix, mammillary bodies or anterior thalamus impairs episodic recall just as profoundly as hippocampal damage.',
      simplified: 'Popular culture equates "memory" with the hippocampus alone and confuses neurogenic anterograde amnesia with total loss of personal identity.',
    },
    educationalExamples: [
      {
        title: 'Hypothetical vignette: Faster skill without episodic recollection',
        description: 'Across three days, a learner solves a mechanical tower puzzle twice as fast via intact basal ganglia and cerebellar learning, while sincerely reporting seeing the puzzle for the very first time.',
        illustrative: true,
      },
    ],
    references: [sourceById['aggleton-brown'], sourceById['fischl-aseg'], sourceById['cit168'], sourceById['xtract']],
    limitations: ['Educational overview only; neurodegenerative, vascular, metabolic and transient amnestic etiologies differ fundamentally.'],
  },
  {
    id: 'apraxia',
    name: 'Limb apraxia (skilled action & praxis network disorder)',
    category: 'Higher-order motor & praxis disorders',
    overview: 'Impaired execution, imitation or pantomime of learned, purposeful skilled actions (such as using a screwdriver or waving goodbye) despite preserved muscle strength, coordination, reflexes, sensation and task comprehension.',
    definition: 'Disruption of the predominantly left-lateralized frontoparietal praxis system (supramarginal/inferior parietal, superior parietal, premotor/IFG and connecting SLF/callosal tracts) storing spatiotemporal gesture representations and mechanical tool affordances.',
    normalFunction: 'Left inferior parietal cortex integrates stored tool-action schemas with real-time body posture and transmits motor-program parameters via SLF III/arcuate fibers to premotor cortex (and across the corpus callosum to right premotor cortex for the left hand).',
    cognitiveFunctions: ['Stored gesture engrams & tool-use knowledge', 'Visuokinesthetic posture transformation', 'Goal-directed action sequencing'],
    recognitionVsSensation: 'Elementary corticospinal strength, cerebellar coordination and sensory feedback are intact—an individual who cannot pantomime brushing teeth on command may execute an automatic reach naturally in context.',
    symptoms: [
      { description: 'Spatial and postural errors during tool pantomime (e.g., using one’s finger as the toothbrush bristles—"body-part-as-object"—or rotating scissors in the wrong plane)', qualifiers: ['Ideomotor apraxia'] },
      { description: 'Callosal left-hand apraxia: mid-corpus callosum disconnection isolates left-hemisphere praxis schemas from right motor cortex, impairing left-hand pantomime only', qualifiers: ['Classic interhemispheric disconnection sign'] },
    ],
    affectedStructureIds: [
      'ctx-lh-supramarginal', 'ctx-lh-inferiorparietal', 'ctx-lh-superiorparietal',
      'ctx-lh-parsopercularis', 'ctx-lh-caudalmiddlefrontal', 'ctx-lh-precentral',
      'wm-lh-slf2', 'wm-lh-arcuate', 'wm-cc-mid-posterior', 'wm-cc-central',
    ],
    affectedNetworkIds: ['sensorimotor', 'spatial-attention'],
    structureContributions: [
      { structureId: 'ctx-lh-supramarginal', role: 'Left inferior parietal hub integrating hand-posture representations with tool manipulation knowledge.', evidenceLevel: 'established' },
      { structureId: 'wm-lh-slf2', role: 'Frontoparietal SLF connection translating parietal gesture plans into premotor execution.', evidenceLevel: 'established' },
      { structureId: 'wm-cc-mid-posterior', role: 'Transcallosal conduit transmitting left-hemisphere praxis commands to right-hemisphere motor areas.', evidenceLevel: 'established' },
    ],
    establishedVsSimplified: {
      established: 'Buxbaum’s two-action-system model distinguishes rapid dorso-dorsal structure-based grasping (superior parietal) from ventro-dorsal stored skilled functional tool use (left supramarginal/SLF/IFG).',
      simplified: 'Often mischaracterized as "clumsiness"; apraxia is a cognitive-motor representation syndrome, usually affecting both hands after left frontoparietal damage.',
    },
    educationalExamples: [
      {
        title: 'Hypothetical vignette: Strong hand, disrupted gesture plan',
        description: 'With normal grip strength and dexterity for buttoning a shirt automatically, a learner asked to pantomime "show me how you slice bread with a knife" chops vertically with a stiff open palm.',
        illustrative: true,
      },
    ],
    references: [sourceById['buxbaum-apraxia'], sourceById['catani-tracts'], sourceById['xtract']],
    limitations: ['Educational overview only; aphasia frequently co-occurs with left perisylvian injury, requiring non-verbal imitation testing.'],
  },
  {
    id: 'hemispatial-neglect',
    name: 'Hemispatial neglect (unilateral spatial inattention)',
    category: 'Attention & spatial awareness disorders',
    overview: 'Failure to attend, explore, orient or respond to stimuli on the contralesional side of space (overwhelmingly the left side following right-hemisphere network injury) despite preserved primary sensory pathways.',
    definition: 'Network-level attentional imbalance caused by right ventral frontoparietal (TPJ/supramarginal, IFG, insula) injury and white-matter SLF II/III disconnection that functionally unbalances bilateral dorsal spatial priority maps.',
    normalFunction: 'Right ventral attention circuits detect salient events across space and couple via right SLF II/III with bilateral dorsal intraparietal–frontal eye field networks to distribute spatial awareness evenly across left and right hemispace.',
    cognitiveFunctions: ['Stimulus-driven spatial reorienting', 'Balanced interhemispheric attentional priority', 'Egocentric & allocentric spatial representation'],
    recognitionVsSensation: 'Unlike left homonymous hemianopia (a primary visual field cut where patients actively turn their head and eyes leftward to compensate), a person with pure spatial neglect may have intact V1/optic radiations yet loses awareness that left space even exists to be searched.',
    symptoms: [
      { description: 'Eating food only from the right half of a plate, reading only the right half of words/pages, or bisecting horizontal lines far to the right of center', qualifiers: ['Most severe and persistent after right-hemisphere damage'] },
      { description: 'Visual or tactile extinction: detecting a stimulus on the left when presented alone, but missing it whenever a simultaneous right-sided stimulus competes for attention', qualifiers: ['Demonstrates intact primary sensation with competitive attentional bias'] },
    ],
    affectedStructureIds: [
      'ctx-rh-supramarginal', 'ctx-rh-inferiorparietal', 'ctx-rh-superiortemporal',
      'ctx-rh-parsopercularis', 'ctx-rh-caudalmiddlefrontal', 'ctx-rh-superiorparietal',
      'ctx-rh-insula', 'sub-rh-thalamus',
      'wm-rh-slf2', 'wm-rh-ifof',
    ],
    affectedNetworkIds: ['spatial-attention', 'executive-control'],
    structureContributions: [
      { structureId: 'ctx-rh-supramarginal', role: 'Right temporoparietal junction (TPJ) ventral reorienting hub alerting dorsal spatial maps.', evidenceLevel: 'established' },
      { structureId: 'wm-rh-slf2', role: 'Right SLF II/III frontoparietal disconnection is among the strongest predictors of chronic spatial neglect.', evidenceLevel: 'established' },
      { structureId: 'ctx-rh-superiorparietal', role: 'Structurally intact dorsal parietal cortex becomes functionally hypoactive on the right and hyper-excitable on the left, biasing gaze rightward.', evidenceLevel: 'network-level' },
    ],
    establishedVsSimplified: {
      established: 'Corbetta & Shulman demonstrated that chronic neglect reflects a multi-network disconnection syndrome: structural ventral/SLF damage induces physiological interhemispheric imbalance in structurally spared dorsal parietal cortices.',
      simplified: 'Not a simple "parietal blind spot"—neglect can affect visual, auditory, tactile and even imagined mental space (such as describing only the right side of a familiar plaza from memory).',
    },
    educationalExamples: [
      {
        title: 'Hypothetical vignette: Neglect in visual search and mental imagery',
        description: 'Asked to copy a clock face, a learner crowds numbers 1 through 12 onto the right semicircle—yet when alerted verbally to look far left, can read letters held there clearly, proving primary eyesight is intact.',
        illustrative: true,
      },
    ],
    references: [sourceById['corbetta-shulman'], sourceById['catani-tracts'], sourceById['xtract']],
    limitations: ['Educational overview only; neglect encompasses perceptual, motor-intentional and representational subtypes that often overlap with visual field cuts.'],
  },
];

export const disorderById: Record<string, BrainDisorder> = {};
for (const d of disorders) {
  disorderById[d.id] = d;
  for (const sub of d.subtypes ?? []) {
    disorderById[sub.id] = sub;
  }
}

/** Run at ingestion, including nested subtype records; never silently accept missing anatomy. */
export function validateDisorder(record: BrainDisorder): string[] {
  return [
    ...record.affectedStructureIds.filter(id => !structureById[id]).map(id => `Unknown structure: ${id}`),
    ...record.affectedNetworkIds.filter(id => !networkById[id]).map(id => `Unknown network: ${id}`),
    ...(record.structureContributions ?? [])
      .filter(c => !structureById[c.structureId])
      .map(c => `Unknown contribution structure: ${c.structureId}`),
    ...(!record.references.length ? ['At least one scientific reference is required'] : []),
    ...(!record.limitations.length ? ['Localization limitations are required'] : []),
    ...(record.subtypes ?? []).flatMap(validateDisorder),
  ];
}
