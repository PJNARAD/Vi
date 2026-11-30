# Vi cortical atlas asset — modified educational dataset

## Scope (not a complete whole-brain segmentation)

`cortex-dk.glb` contains **68 independently addressable cortical surface meshes**:
34 Desikan–Killiany (DK) gyral parcels in each hemisphere. There are 37,467
triangles after excluding unknown/medial-wall and corpuscallosum labels.
The GLB is approximately 0.81 MB; all assets are served locally, with no runtime
third-party model, font, or texture requests.

This is an average cortical surface, not an individual subject or a clinical
reference. Real cortical folds are preserved at fsaverage5 resolution.

## Source and provenance

- FreeSurfer `fsaverage5` pial and spherical surfaces, distributed in Nilearn:
  https://github.com/nilearn/nilearn/tree/e2abc9993bd5d74ce61a0d62493ff6f51868358f/nilearn/datasets/data/fsaverage5
- FreeSurfer `fsaverage` DK annotations and reference spheres, distributed via MNE testing data:
  https://github.com/mne-tools/mne-testing-data/tree/20cc221d737a37a6ee3a9c007e91bd69541fefe9/subjects/fsaverage
- FreeSurfer license source revision:
  https://github.com/freesurfer/freesurfer/blob/0221ae04d00fb1a5cc0caa460e4cd2a320bcf59b/LICENSE.txt
- Dataset fingerprint, source revisions and triangle count: [provenance.json](./provenance.json).
- Scientific atlas: Desikan et al. (2006), https://doi.org/10.1016/j.neuroimage.2006.01.021
- Surface averaging: Fischl et al. (1999), https://doi.org/10.1006/nimg.1998.0396

## Modification and reproducibility

**This GLB is a modified derivative, not an original FreeSurfer distribution.**
Use `scripts/build-brain-asset.py` in the repository to reproduce it. The script
fetches pinned public GitHub files with `gh`; original files are cached in the
ignored `.cache/brain` directory. Python dependencies: numpy (via nibabel),
nibabel and scipy. No Python packages are needed by the web application.

For each fsaverage5 spherical vertex, the nearest full-resolution fsaverage
spherical vertex supplies its DK label. The checked maximum correspondence
distance is **0.0 on both hemispheres**. This verifies vertex correspondence;
it is not a claim of individual-subject anatomical accuracy.

Each surface triangle is assigned to the majority of its three vertex labels;
three-way ties use the first vertex label. Unknown and corpuscallosum labels are
excluded. Vertices at boundaries are duplicated between parcel meshes; normals
are calculated on the original full hemisphere for consistent lighting. No
sphere, ellipsoid, guessed brain lobe or procedural decorative fold is used.
Parcel boundaries are approximate at this mesh resolution. Shared-vertex
adjacency is recorded as nearby surface parcels, **not** fiber connectivity.

Coordinates are FreeSurfer **surface RAS** in millimeters (not scanner coordinates,
MNI coordinates or patient locations). The right-handed Three.js conversion is
`(x, y, z) = (R, S, -A) / 60`. No hemisphere mirroring or independent recentering
is performed. Slice readouts convert back to source-space mm.

## Actual parcel coverage (both left and right)

| Browser group | DK parcels |
|---|---|
| Frontal | Caudal middle frontal, rostral middle frontal, superior frontal, frontal pole, lateral orbitofrontal, medial orbitofrontal, pars opercularis, pars orbitalis, pars triangularis, precentral, paracentral |
| Parietal | Inferior parietal, superior parietal, postcentral, precuneus, supramarginal |
| Temporal | Banks of superior temporal sulcus, entorhinal, fusiform, inferior temporal, middle temporal, superior temporal, transverse temporal, temporal pole, parahippocampal |
| Occipital | Cuneus, lateral occipital, lingual, pericalcarine |
| Cingulate | Caudal anterior cingulate, rostral anterior cingulate, posterior cingulate, isthmus cingulate |
| Insula | Insular cortex |

These are browser groupings of gyral parcels, not separately rendered duplicate
lobe meshes. Paracentral cortex spans sensorimotor functional boundaries.
Cingulate and medial temporal parcels represent some limbic-associated cortex;
they do not constitute a complete separately segmented limbic lobe.

## Explicitly unsupported

- Thalamus, hypothalamus, hippocampus, amygdala, caudate, putamen, pallidum,
  corpus callosum, internal capsule and other deep nuclei/white matter.
- Cerebellum, brainstem, ventricular system, optic pathways, white-matter tracts.
- Individually segmented sulci or Brodmann/retinotopic/functional masks.
- Separate exact motor, premotor, SMA, Broca, Wernicke, auditory or visual areas.
  Nearby gyral parcels are named as such; they are not interchangeable with these
  functional regions. The fusiform parcel is **not** the fusiform face area.
- Filled cross-sections, internal tissue volumes or MRI intensities. Slicing
  clips actual triangles but produces an **open surface cutaway**, not a tissue
  section. Fading the cortex cannot reveal absent deep structures.
- Subject-specific connectivity, lesion predictions or clinical localization.
  Network overlays are referenced educational groupings/functional associations,
  not tractography, causal diagrams or complete networks.

## Licenses and attribution

All or portions of this licensed product (such portions are the "Software") have
been obtained under license from The General Hospital Corporation "MGH" and are
subject to the following terms and conditions:

The complete [FreeSurfer Software License Agreement, version 1.0 (February 2011)](./FREESURFER-LICENSE.txt)
is included with this asset and applies to the FreeSurfer-derived surfaces and
annotations and their modified derivative. In particular, Part B permits use,
modification, display and redistribution subject to its notice, attribution,
modified-version identification and other conditions. It is **not** CC0 and
must not be relabeled as such. Retain the complete agreement and this notice
when redistributing the asset.

Nilearn's redistribution notice is included in [NILEARN-LICENSE.txt](./NILEARN-LICENSE.txt)
(BSD 3-clause, copyright the Nilearn developers). Preserve that notice as well.
No endorsement by MGH, FreeSurfer, Nilearn, MNE or the cited authors is implied.
The model and accompanying summaries are for education only, not diagnosis,
surgical planning or other clinical use.
