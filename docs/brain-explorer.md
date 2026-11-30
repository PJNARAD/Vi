# Brain Explorer — whole-brain neuroanatomy, circuit & syndrome learning guide

## Overview

Open **Brain Anatomy** (`?m=brain`) in Vi's navigation or from the Overview / Learning pages. The module integrates into Vi's existing lazy router, layout shell, dark aesthetic, and responsive mobile-sheet architecture while leaving all seven mathematical explorers untouched.

The explorer combines **149 co-registered 3D anatomical structures** across **6 major anatomical systems** and **11 toggleable layers** with a **registered 2.5 mm MNI305 T1 MRI & `aseg` cross-section volume**, **13 neural circuits/networks**, **4 step-by-step 3D guided walkthroughs**, and an educational, non-diagnostic **Syndrome & Agnosia Explorer**.

See [public/brain/README.md](../public/brain/README.md) for dataset provenance, registration transforms, and license notices.

---

## Architecture and key files

- `public/brain/cortex-dk.glb`: 68 Desikan–Killiany cortical surface parcels (`37,467` triangles).
- `public/brain/subcortex-tracts.glb`: 81 subcortical, brainstem, cerebellar, ventricular, and white-matter pathway meshes (`57,012` triangles).
- `public/brain/fsaverage-volume.bin`: registered `65 × 79 × 70` (2.5 mm) MNI305 T1 + 17-class `aseg` volume (`FSV1` header), lazy-loaded on demand when volumetric cross-section overlays are enabled.
- `scripts/build-brain-asset.py` & `scripts/build-deep-brain-assets.py`: deterministic, reproducible asset builders from pinned open neuroanatomical repositories.
- `src/types/brain.ts`: strict TypeScript contracts for structures, 3-level explanations, circuits, disorders, presets, tours, bookmarks, and `BrainViewerAPI`.
- `src/data/brain/`:
  - `manifest.json` & `deepManifest.json`: generated bounds, triangle counts, adjacency, and 24-point 3D white-matter tract centerlines.
  - `deepStructures.ts` & `structures.ts`: unified 149-structure catalogue, 11 layers, 6 systems, cortical functional-territory presets, dissection presets, smart ranked search, and honest `unavailableStructures` resolution notes.
  - `networks.ts`: 13 circuits and functional networks with explicit `RelationshipKind` (`anatomical`, `functional`, `correlated`, `educational`), nodes, directional edges, and tract bindings.
  - `disorders.ts`: non-diagnostic educational syndrome explorer (`visual-agnosia` with `apperceptive-visual` and `associative-visual` subtypes, `prosopagnosia`, `auditory-agnosia`, `tactile-agnosia`, `aphasia`, `amnesia`, `apraxia`, `hemispatial-neglect`) validated by `validateDisorder`.
  - `tours.ts`: 4 multi-step interactive 3D walkthroughs (`tour-visual-agnosia`, `tour-memory-papez`, `tour-motor-control`, `tour-ventricles-slices`), also launchable from Vi's global Learning page (`src/data/guided.ts`).
  - `sources.ts`: 22 peer-reviewed neuroanatomical and neuropsychological references.
- `src/services/brain/brainModelLoader.ts`: parallel dual-GLB loader, 149-mesh validation, lazy volume decoder, 2D T1/`aseg` slice texture generator, RAS voxel tissue sampler, and explicit GPU resource disposal.
- `src/services/brain/brainSelectionService.ts`: Zustand state store and framework-independent `brainViewer` (`BrainViewerAPI`) facade.
- `src/scenes/brain/` & `src/components/brain/`: WebGL2 3D viewport (with translucent glass-cortex depth sorting, raycast pass-through to deep nuclei/tracts, animated centerline signal pulses, 3D landmark pins, and registered 2D MRI/segmentation planes) plus progressive 4-tab sidebar, 3-level inspector, and cross-section toolbar.

---

## Core capabilities

1. **Whole-Brain Exploration & Glass-Cortex Dissection**
   - Inspect all **149** structures across Cerebral Cortex (`68`), Subcortical & Limbic Nuclei (`28`), Brainstem (`3`), Cerebellum & Deep Nuclei (`13`), Ventricular System & Choroid Plexus (`6`), and White-Matter Pathways (`31`).
   - One-click **Glass Cortex** button and **Cortical Peel** slider fade cortical lobes smoothly so deep nuclei, ventricles, and fiber tracts remain crisp and directly clickable inside the translucent brain.
   - Six curated **Dissection Presets** (*Whole brain surface*, *Glass cortex → Deep nuclei*, *White-matter connectome*, *Limbic & Papez memory dissection*, *Basal ganglia & motor system*, *Ventricular CSF cast*).

2. **Co-Registered 3D Surface Cutaways & 2D T1 MRI / `aseg` Cross-Sections**
   - Real sagittal, coronal, and axial WebGL clipping across all 149 meshes with RAS millimeter readouts and live triangle-intersection lists.
   - Switch any slice plane between **3D Surface Cutaway**, **Registered T1 MRI**, and **Volumetric Segmentation (`aseg`)**; hovering the 2D plane reports exact RAS coordinates and tissue classification.
   - **Slice here** button on any selected structure snaps the coronal cross-section directly to its 3D centroid.

3. **Circuits, Directional Pathway Pulses, Guided Tours & Bookmarks**
   - 13 networks with explicit relationship badges (`Anatomical circuit`, `Functional association`, `Correlated system`, `Simplified educational grouping`) and animated signal pulses traveling along extracted 24-point 3D white-matter tract centerlines (automatically paused in static midpoint positions when `prefersReducedMotion` is active).
   - 4 multi-step Guided 3D Tours + user-created **Saved Views** bookmarks.

4. **Progressive 3-Level Explanations & Non-Diagnostic Syndrome / Agnosia Explorer**
   - Switch structure explanations between **Quick overview** (Beginner), **Intermediate**, and **Detailed explanation** (Advanced metadata, Brodmann caveats, sensory/motor/cognitive roles, connections, adjacent structures, everyday examples, and references).
   - Explore **Visual Agnosia** (including **Apperceptive** vs. **Associative** subtypes), **Prosopagnosia**, **Auditory Agnosia**, **Tactile Agnosia**, **Aphasia**, **Amnesia**, **Apraxia**, and **Hemispatial Neglect**, with side-by-side 3D comparison mode (cyan vs. coral) and explicit distinctions between elementary sensation and perceptual recognition.

---

## Reusable `brainViewer` API

```ts
import { brainViewer } from '../services/brain/brainSelectionService';

brainViewer.selectStructure('sub-lh-hippocampus');
brainViewer.focusStructure('sub-lh-hippocampus');
brainViewer.highlightStructures(['sub-lh-hippocampus', 'wm-lh-fornix', 'sub-mammillary']);
brainViewer.isolateStructures(['sub-lh-thalamus', 'sub-rh-thalamus']);
brainViewer.setStructureOpacity('ctx-lh-temporalpole', 0.25);
brainViewer.highlightNetwork('memory-context'); // or pass string[] of structure IDs
brainViewer.resetBrainView();
```

---

## Verification summary

- `npm run typecheck`: strict TypeScript compilation (`tsc -b`), 0 errors.
- `npm test`: **7 test files, 269 passed** (all 149 structures raycasted and validated against both GLBs, `fsaverage-volume.bin` T1/`aseg` slicing & tissue sampling, all 13 networks, all disorders + agnosia subtypes, guided tours, bookmarks, plus all mathematical & App integration tests).
- `npx playwright test --config=playwright.brain.config.ts`: **6 passed** in headless Chromium with SwiftShader WebGL2 (projected pointer hover + click + gold selection + opacity + hide verified across all **149** meshes, 3-level inspector, glass-cortex preset, guided tour, agnosia subtype & syndrome comparison, registered T1 MRI & `aseg` slice planes, mobile `390 × 844` layout with zero horizontal overflow, 3× route-cycle GPU disposal of all 149 geometries & 149 materials, asset-retry & no-WebGL2 fallback, and smoke verification of all 7 mathematical modules).
- `npm run build`: clean production bundle.
