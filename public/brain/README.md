# Vi whole-brain neuroanatomy & tractography assets — modified educational dataset

## Scope and asset inventory

The `public/brain/` directory ships **three locally served, co-registered binary assets** (totaling ~2.5 MB, zero runtime third-party network calls) representing **149 independently addressable 3D anatomical structures** plus a registered MNI305 volumetric cross-section reference:

1. **`cortex-dk.glb`** (`0.81 MB`, `37,467` triangles):
   - **68 Desikan–Killiany (DK) cortical surface parcels** (`34` per cerebral hemisphere) transferred with exact vertex correspondence onto FreeSurfer `fsaverage5` pial surfaces.
2. **`subcortex-tracts.glb`** (`1.05 MB`, `57,012` triangles):
   - **28 Subcortical & Limbic Nuclei**: Left/right thalamus, caudate, putamen, hippocampus, amygdala, nucleus accumbens, and midline optic chiasm from FreeSurfer `fsaverage` `aseg.mgz`, integrated with external globus pallidus (GPe), internal globus pallidus (GPi), subthalamic nucleus (STN), substantia nigra (SNc/SNr), red nucleus, hypothalamus, habenula, and mammillary bodies from the 700-µm **CIT168** human subcortical probabilistic atlas.
   - **3 Brainstem Divisions**: Midbrain (`S ≥ −18.5 mm`), pons (`−48.5 ≤ S < −18.5 mm`), and medulla oblongata (`S < −48.5 mm`) delineated from FreeSurfer `fsaverage` `aseg.mgz` (`Brain-Stem`, label 16).
   - **13 Cerebellar Structures**: Left/right anterior lobe (lobules I–V), superior posterior lobe (VI, Crus I), inferior posterior lobe (Crus II–IX), flocculonodular lobe (X), midline cerebellar vermis, deep cerebellar nuclei (dentate, interposed, fastigial), and cerebellar white-matter core (*arbor vitae*) from **Diedrichsen SUIT** (`atl-Anatom_space-MNISym_dseg`) + FreeSurfer `aseg.mgz`.
   - **6 Ventricular & Choroid Structures**: Left/right lateral ventricles (with inferior temporal horns), third ventricle, fourth ventricle, and left/right choroid plexus from FreeSurfer `fsaverage` `aseg.mgz`.
   - **31 White-Matter Pathways**: Corpus callosum subdivisions (genu, rostral body, midbody, isthmus, splenium) from `aseg.mgz` plus 26 probabilistic diffusion-MRI tracts (forceps minor, forceps major, anterior commissure, middle cerebellar peduncle, and bilateral arcuate fasciculus, SLF II, IFOF, ILF, uncinate fasciculus, cingulum, corticospinal tract, optic radiation, acoustic radiation, anterior thalamic radiation, and fornix) from **XTRACT** (HCP probabilistic tractography), each paired with a 24-point 3D tract centerline in `src/data/brain/deepManifest.json`.
3. **`fsaverage-volume.bin`** (`0.70 MB`, `65 × 79 × 70` voxels at `2.5 mm` isotropic step):
   - Registered FreeSurfer `fsaverage` skull-stripped T1 MRI intensity (`brain.mgz`) interleaved with 17-class `aseg` volumetric tissue labels (`FSV1` header) for real-time sagittal, coronal, and axial 2D cross-section inspection in 3D world space.

All geometry and volumes represent **population-average adult MRI/tractography templates**, never an individual patient scan or diagnostic reference.

---

## Coordinate registration and reproducibility

All 149 meshes and the reference volume share one unified right-handed coordinate frame:

- `fsaverage` has an identity `talairach.xfm`, so FreeSurfer surface RAS equals **MNI305 RAS** (in millimeters).
- MNI152-space atlases (`CIT168`, `Diedrichsen_2009`, `XTRACT`) are transformed into `fsaverage` MNI305 RAS using FreeSurfer's official affine matrix `RB_all_2008-03-26.mni152.2mm.lta`.
- World-space conversion in Three.js is `(x, y, z) = (R, S, -A) / 60`, preserving true left/right biological asymmetry without mirroring or arbitrary recentering.

### Rebuilding assets from pinned upstream revisions

- `scripts/build-brain-asset.py` builds `public/brain/cortex-dk.glb` and `src/data/brain/manifest.json`.
- `scripts/build-deep-brain-assets.py` builds `public/brain/subcortex-tracts.glb`, `public/brain/fsaverage-volume.bin`, `src/data/brain/deepManifest.json`, license files, and `public/brain/provenance.json`.

Exact source URLs, Git commit SHAs, triangle counts, and SHA-256 digests are recorded in [provenance.json](./provenance.json).

---

## Explicitly unsupported / outside atlas resolution

Rather than fabricating schematic proxies, the explorer explicitly documents and surfaces resolution notes when users search for structures outside these volumetric/tractography segmentations:

- **Peripheral cranial nerves (CN I, III–XII)** and sub-millimeter brainstem nuclei (locus coeruleus, raphe, cranial nerve motor/sensory nuclei; optic chiasm *is* segmented).
- **Cerebral vasculature** (Circle of Willis, ACA/MCA/PCA, dural venous sinuses) and **meninges** (dura, arachnoid, pia).
- **Cerebral aqueduct of Sylvius** (1–1.5 mm lumen subject to partial-volume averaging between the segmented 3rd and 4th ventricles).
- **Claustrum** (<1.5 mm sheet between insula and putamen) and **internal thalamic subnuclear laminae** (LGN, MGN, VPL, pulvinar, mediodorsal — represented inside the whole thalamus and linked to their real optic, acoustic, and thalamic radiation tracts).
- **Microscopic cytoarchitectonic Brodmann boundaries and individual task-fMRI patches** (e.g., FFA, OFA, VWFA): cortical parcels represent macroanatomical gyri that overlap—rather than equal—these functional micro-territories.

---

## Licenses and attribution

- **FreeSurfer (`fsaverage` / `fsaverage5` / `aseg.mgz` / `brain.mgz`)**: [FREESURFER-LICENSE.txt](./FREESURFER-LICENSE.txt) — FreeSurfer Software License Agreement v1.0 (The General Hospital Corporation “MGH”). Portions of this product have been obtained under license from MGH; retain the complete agreement when redistributing.
- **Nilearn distribution**: [NILEARN-LICENSE.txt](./NILEARN-LICENSE.txt) — BSD-3-Clause.
- **CIT168 Subcortical Brain Nuclei Atlas** (Pauli, Nili & Tyszka, *Scientific Data* 2018, `10.1038/sdata.2018.63`): [CIT168-LICENSE.txt](./CIT168-LICENSE.txt) — CC BY 4.0 (repository utilities MIT).
- **Diedrichsen SUIT Probabilistic Cerebellar Atlas** (Diedrichsen et al., *NeuroImage* 2009 / 2026): [DIEDRICHSEN-SUIT-LICENSE.txt](./DIEDRICHSEN-SUIT-LICENSE.txt) — CC BY 4.0.
- **XTRACT Probabilistic White-Matter Tract Atlases** (Warrington et al., *NeuroImage* 2020, `10.1016/j.neuroimage.2020.116923`): [XTRACT-HCP-LICENSE.txt](./XTRACT-HCP-LICENSE.txt) — CC BY 4.0.

No endorsement by MGH, FreeSurfer, Nilearn, MNE, Caltech, Western University, University of Nottingham, Oxford, or the Human Connectome Project is implied. Strictly for educational use; never for clinical diagnosis or surgical planning.
