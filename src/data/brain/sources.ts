import type { SourceReference } from '../../types/brain';

export const sources: SourceReference[] = [
  {
    id: 'desikan',
    title: 'Desikan et al. (2006) — Automated labeling of the human cerebral cortex into gyral based regions of interest',
    url: 'https://doi.org/10.1016/j.neuroimage.2006.01.021',
    note: 'Gyral parcellation (34 parcels per hemisphere), not a cytoarchitectonic or functional localization atlas.',
  },
  {
    id: 'fischl',
    title: 'Fischl et al. (1999) — High-resolution intersubject averaging and a coordinate system for the cortical surface',
    url: 'https://doi.org/10.1006/nimg.1998.0396',
  },
  {
    id: 'fischl-aseg',
    title: 'Fischl et al. (2002) — Whole brain segmentation: automated labeling of neuroanatomical structures in the human brain',
    url: 'https://doi.org/10.1016/S0896-6273(02)00569-X',
    note: 'Basis for FreeSurfer aseg subcortical, ventricular, brainstem and callosal segmentations in fsaverage MNI305 space.',
  },
  {
    id: 'purves',
    title: 'Purves et al. — Neuroscience, 2nd edition (2001)',
    url: 'https://www.ncbi.nlm.nih.gov/books/NBK10799/',
    note: 'General sensory, motor, limbic and association-system neurobiology; structure summaries are educational synthesis.',
  },
  {
    id: 'fsaverage',
    title: 'Nilearn fsaverage5 source surfaces (pinned revision)',
    url: 'https://github.com/nilearn/nilearn/tree/e2abc9993bd5d74ce61a0d62493ff6f51868358f/nilearn/datasets/data/fsaverage5',
  },
  {
    id: 'annot',
    title: 'FreeSurfer fsaverage cortical annotations & aseg/brain MRI via MNE testing data',
    url: 'https://github.com/mne-tools/mne-testing-data/tree/20cc221d737a37a6ee3a9c007e91bd69541fefe9/subjects/fsaverage',
  },
  {
    id: 'cit168',
    title: 'Pauli, Nili & Tyszka (2018) — A high-resolution probabilistic in vivo atlas of human subcortical brain nuclei (CIT168)',
    url: 'https://doi.org/10.1038/sdata.2018.63',
    note: 'CC BY 4.0 probabilistic 700 µm subcortical atlas registered from MNI152 to fsaverage MNI305 space.',
  },
  {
    id: 'diedrichsen',
    title: 'Diedrichsen et al. (2009, 2011) — Probabilistic MR atlas of human cerebellar lobules and deep nuclei (SUIT)',
    url: 'https://doi.org/10.1016/j.neuroimage.2009.01.045',
    note: 'CC BY 4.0 DiedrichsenLab cerebellar lobular and nuclear parcellation (DOI: 10.5281/zenodo.15203355).',
  },
  {
    id: 'xtract',
    title: 'Warrington et al. (2020) — XTRACT: Standardised protocols for automated tractography in the human and macaque brain',
    url: 'https://doi.org/10.1016/j.neuroimage.2020.116923',
    note: 'CC BY 4.0 Human Connectome Project cohort probabilistic white-matter tract atlases; thresholded core bundles.',
  },
  {
    id: 'iglesias-bs',
    title: 'Iglesias et al. (2015) — Bayesian segmentation of brainstem structures in MRI',
    url: 'https://doi.org/10.1016/j.neuroimage.2015.03.050',
    note: 'Anatomical reference for MRI landmark delineation of midbrain, pons and medulla oblongata.',
  },
  {
    id: 'goodale',
    title: 'Goodale & Milner (1992) — Separate visual pathways for perception and action',
    url: 'https://doi.org/10.1016/0166-2236(92)90344-8',
  },
  {
    id: 'haxby',
    title: 'Haxby et al. (2000) — The distributed human neural system for face perception',
    url: 'https://doi.org/10.1016/S1364-6613(00)01482-0',
  },
  {
    id: 'duchaine',
    title: 'Duchaine & Yovel (2015) — A revised neural framework for face processing',
    url: 'https://doi.org/10.1146/annurev-vision-082114-035518',
  },
  {
    id: 'farah-agnosia',
    title: 'Farah (2004) — Visual Agnosia, 2nd edition (MIT Press)',
    url: 'https://doi.org/10.7551/mitpress/7122.001.0001',
    note: 'Foundational neuropsychological synthesis distinguishing apperceptive, associative and category-specific agnosias.',
  },
  {
    id: 'bauer-agnosia',
    title: ' Martinaud (2017) & Bauer (2006) — Visual, auditory and tactile agnosia: clinical-anatomical dissociation from primary sensory loss',
    url: 'https://doi.org/10.1016/j.rehab.2016.09.004',
  },
  {
    id: 'hickok-poeppel',
    title: 'Hickok & Poeppel (2007) — The cortical organization of speech processing (dual-stream model)',
    url: 'https://doi.org/10.1038/nrn2113',
  },
  {
    id: 'corbetta-shulman',
    title: 'Corbetta & Shulman (2002, 2011) — Control of goal-directed and stimulus-driven attention in the brain & spatial neglect',
    url: 'https://doi.org/10.1038/nrn755',
  },
  {
    id: 'aggleton-brown',
    title: 'Aggleton & Brown (1999) — Episodic memory, amnesia, and the hippocampal–anterior thalamic axis',
    url: 'https://doi.org/10.1017/S0140525X99002034',
  },
  {
    id: 'alexander-bg',
    title: 'Alexander, DeLong & Strick (1986) — Parallel organization of functionally segregated circuits linking basal ganglia and cortex',
    url: 'https://doi.org/10.1146/annurev.ne.09.030186.002041',
  },
  {
    id: 'buckner-cb',
    title: 'Buckner et al. (2011) — The organization of the human cerebellum estimated by intrinsic functional connectivity',
    url: 'https://doi.org/10.1152/jn.00339.2011',
  },
  {
    id: 'buxbaum-apraxia',
    title: 'Buxbaum & Randerath (2018) — Limb apraxia and the left hemisphere frontoparietal praxis network',
    url: 'https://doi.org/10.1016/B978-0-444-63622-5.00017-6',
  },
  {
    id: 'catani-tracts',
    title: 'Catani & Thiebaut de Schotten (2008) — A diffusion tensor imaging tractography atlas for virtual in vivo dissections',
    url: 'https://doi.org/10.1016/j.cortex.2008.05.004',
  },
];

export const sourceById = Object.fromEntries(sources.map(s => [s.id, s])) as Record<string, SourceReference>;
