import type { SourceReference } from '../../types/brain';
export const sources: SourceReference[] = [
  { id: 'desikan', title: 'Desikan et al. (2006) — Automated labeling of the human cerebral cortex', url: 'https://doi.org/10.1016/j.neuroimage.2006.01.021', note: 'Gyral parcellation, not a functional localization atlas.' },
  { id: 'fischl', title: 'Fischl et al. (1999) — Surface-based analysis: intersubject averaging', url: 'https://doi.org/10.1006/nimg.1998.0396' },
  { id: 'purves', title: 'Purves et al. — Neuroscience, 2nd edition (2001)', url: 'https://www.ncbi.nlm.nih.gov/books/NBK10799/', note: 'General sensory, motor and association-system background; parcel-level summaries are educational synthesis.' },
  { id: 'fsaverage', title: 'Nilearn fsaverage5 source surfaces (pinned revision)', url: 'https://github.com/nilearn/nilearn/tree/e2abc9993bd5d74ce61a0d62493ff6f51868358f/nilearn/datasets/data/fsaverage5' },
  { id: 'annot', title: 'FreeSurfer fsaverage cortical annotations via MNE testing data', url: 'https://github.com/mne-tools/mne-testing-data/tree/20cc221d737a37a6ee3a9c007e91bd69541fefe9/subjects/fsaverage/label' },
  { id: 'goodale', title: 'Goodale & Milner (1992) — Separate visual pathways for perception and action', url: 'https://doi.org/10.1016/0166-2236(92)90344-8' },
  { id: 'haxby', title: 'Haxby et al. (2000) — The distributed human neural system for face perception', url: 'https://doi.org/10.1016/S1364-6613(00)01482-0' },
];
export const sourceById = Object.fromEntries(sources.map(s => [s.id, s]));
