# Brain Explorer — implementation and extension guide

## Integration

Open **Brain Anatomy** in Vi's existing navigation, its overview card, or `?m=brain`.
The existing router, lazy module registry, app shell, typography, CSS variables,
buttons and breakpoints are reused. The seven mathematical scene implementations
have not been rewritten. Brain state is isolated from math parameter/camera stores.
The header's existing Share button links to the brain module; **brain interaction
state is not serialized into that link**.

This is a scoped **cortical atlas foundation**, not completion of a full internal
whole-brain atlas. See [asset provenance and full coverage](../public/brain/README.md).

## Files

- `src/app/modules.ts`, `src/app/routes.ts`: additive lazy module registration.
- `src/pages/Overview.tsx`: brain card icon and accurate introduction.
- `src/types/brain.ts`: anatomy, networks, references, disorders, viewer interface.
- `src/data/brain/manifest.json`: generated mesh IDs, bounds, counts, surface adjacency.
- `src/data/brain/structures.ts`: 68 anatomical records, six groups, search.
- `src/data/brain/sources.ts`, `networks.ts`: referenced educational content.
- `src/data/brain/disorders.ts`: future-content requirements and recursive ID validator;
  deliberately no invented disorder records or clinical localization.
- `src/services/brain/brainModelLoader.ts`: abortable local GLB loader, mapping validation,
  bounds, clipping planes, triangle/plane intersection and explicit disposal.
- `src/services/brain/brainSelectionService.ts`: Zustand state and framework-independent API.
- `src/scenes/brain/BrainExplorer.tsx`, `BrainCanvas.tsx`, `BrainCamera.tsx`, `brain.css`:
  module orchestration, actual meshes/events, camera and scoped responsive styles.
- `src/components/brain/*`: browser, information, layer/system controls, toolbar,
  six-direction camera-linked orientation markers.
- `public/brain/*`: GLB, provenance, coverage and complete license notices.
- `scripts/build-brain-asset.py`: reproducible source-to-GLB conversion.
- `src/tests/brain.test.ts`: data, API, actual GLB raycasting and slicing tests.
- `tests/browser/brain.spec.mjs`, `playwright.brain.config.ts`: Chromium/WebGL interaction,
  mobile, errors, cleanup and existing-module smoke tests.
- `package.json`, `package-lock.json`: development-only browser test dependencies/scripts.
- `.gitignore`: ignore asset source cache, Python environment and browser test outputs.

## Working interactions

All 68 parcels map one-to-one to validated nonempty meshes. Hover and click use
real raycasting; invisible and clipped fragments cannot intercept visible anatomy.
Selection is gold; association overlays are cyan; neither represents injury.
Materials return to parcel-group colors when selection/highlights/hover are cleared.

- Search names, side, aliases (e.g. Heschl), categories, lobes and function summaries.
- Collapsible hemisphere → cortical group → parcel browser; hierarchy breadcrumbs.
- Single and Shift/Ctrl/Command or touch-friendly checkbox multi-selection.
- Info modes: quick overview and detailed metadata, location, sensory/motor/cognitive
  associations, boundary neighbors, connection caveats, topics, references.
- Focus, isolate/exit, show/hide and independent opacity for every parcel.
- Compare homologs in their original anatomical positions (isolates the pair).
- Hemisphere-group isolate/highlight and six cortical-group layers, each with
  visibility, opacity, isolate and reset; global surrounding-cortex fade.
- Ten view choices: free orbit, superior, inferior, anterior, posterior, left,
  right, right-hemisphere medial sagittal, coronal cut and axial cut.
- Smooth camera motion, canceled on user orbit/pan/zoom; respects reduced motion.
- Six camera-linked markers R/L/A/P/S/I, with clickable anatomical presets.
- Real sagittal/coronal/axial clipping, reversible retained half, slider position
  in surface-RAS mm, reset position and actual triangle-intersected visible parcels.
- Separate selection, visibility, material, camera and complete reset controls.
- Five carefully qualified educational/functional association groupings. No made-up
  connections, fiber lines, directionality, weights or causality are drawn.
- Collapsible desktop panels; on mobile, a persistent viewport and touch-friendly
  Anatomy/Details/Layers/Networks sheets (not shrunken desktop columns).
- Async loading, retryable asset/render failures, no-WebGL reading fallback,
  context-loss recovery, bounded pixel ratio and existing quality preferences.

The brain viewer deliberately uses **WebGL2**, even if math scenes prefer WebGPU,
because this implementation's clipping is based on WebGL material clipping planes.
Its geometry is small (37,467 triangles) and lazy-loaded only with the brain module.
No runtime dependencies were added. Browser-test packages are development-only.
Geometry/material/texture cleanup runs on unmount; downloads are abortable;
the GLTF scene is not stored in a global GPU cache.

## Reusable neurological-content API

```ts
import { brainViewer } from '../services/brain/brainSelectionService';

brainViewer.selectStructure('ctx-lh-fusiform');
brainViewer.focusStructure('ctx-lh-fusiform');
brainViewer.highlightStructures(['ctx-lh-fusiform', 'ctx-rh-fusiform']);
brainViewer.isolateStructures(['ctx-lh-fusiform']);
brainViewer.setStructureOpacity('ctx-lh-fusiform', 0.45);
brainViewer.highlightNetwork('visual-recognition');
brainViewer.resetBrainView();
```

APIs reject unknown anatomical/network IDs. Selection/focus reveal hidden targets;
zero-opacity targets/layers are restored so a search result cannot silently remain
invisible. Other nonzero transparency settings are preserved. Highlighting and
selection are independent. Isolation does not discard per-parcel visibility state;
reset visibility clears isolation and visibility overrides. Material reset clears
opacity/dimming; selection reset clears both gold and cyan overlays. A complete
reset additionally clears clipping, multi-select and camera state.

Stable ID format: `ctx-{lh|rh}-{FreeSurfer annotation label}`. Mesh array order is
never an anatomical identifier. Parent hierarchy nodes are groups of real parcels,
not fictitious separately selectable geometry. Adding deeper structures requires
a legitimately segmented, licensed asset, matching manifest/records and data tests.
Do not alias an absent functional ROI to a nearby gyral mesh.

## Future agnosia content

`BrainDisorder` supports nested subtypes, definitions, normal function, symptoms,
pathways, association areas, mechanisms, cases, sensory-vs-recognition distinctions,
structure/network IDs, references and explicit limitations. Call `validateDisorder`
at ingestion; it recursively rejects unresolved anatomy/network references and
records without references or limitations. Keep the renderer independent of
condition names. No diagnosis can be inferred from these educational overlays.

Prepare visual, auditory, tactile, apperceptive visual, associative visual and
prosopagnosia records separately. They must not inherit one fixed lesion site.
A future module can switch between normal, multi-region association, dimmed,
isolated and side-specific states using the same API without rebuilding geometry.
The existing visual-recognition and face-perception groupings are deliberately
broad; they are **not** complete agnosia localization masks. Full disorder lessons,
normal-vs-impaired cases, annotation layouts and comparison lesson UI remain future
content work, not features being claimed here.

## Verification results (2026-11-30)

- `npm run build`: passed (strict TypeScript + production Vite build).
- `npm test`: **187 passed**, including 77 new brain tests and the existing
  application/math regression suite.
- `npm run test:brain:browser -- --reporter=line`: **6 passed** in Chromium with
  actual SwiftShader WebGL2 rendering; last full run approximately 2.5 minutes.
- All 68 actual meshes: pointer hover/click, correct information name, gold material,
  independent opacity and hidden state verified in the browser, plus GLB raycasts.
- All ten view choices and all three clipping axes tested; triangle intersection
  results, multi-select, homolog comparison, layers, networks and resets verified.
- Mobile tested at 390 × 844; desktop at 1440 × 1000. No horizontal overflow in
  the mobile sheet test. Three teardown/reload cycles disposed all parcel GPU
  geometries/materials with stable full-view geometry/texture counts.
- Existing seven mathematical modules opened and rendered after leaving the brain;
  their source scene files were not modified. Existing numerical tests passed.
- `git diff --check`: clean. No generated source caches, screenshots or traces tracked.

Known test-environment warnings: jsdom lacks `scrollTo`, and an existing dependency
emits a Three.js CommonJS deprecation warning; neither fails the suite. `npm audit`
reports one pre-existing low-severity KaTeX advisory; its unrelated major-version
upgrade was intentionally not included in this feature.

## Reproduce and test

```sh
npm ci
npm run build
npm test
npm run dev                    # keep running in one terminal
npm run test:brain:browser      # separate terminal; Linux bundled Chromium + SwiftShader
```

Browser tests use the real Vite application and software WebGL2, not mocked Canvas.
The test harness accesses existing ES modules/R3F roots only from the dev server;
there is no production debug hook or global clinical state. Run against a freshly
started dev server after editing the registry, to avoid Vite HMR creating multiple
timestamped module instances in test-side dynamic imports.

The browser suite includes a pointer hit on a projected real triangle for **every
parcel**, hover/name verification, selected-material verification, per-mesh opacity
and visibility, UI search/multi-select/homologs/layers/networks/resets, all presets,
three actual clipping planes, orbit/zoom, mobile sheets, retry/no-WebGL behavior,
and three route-unmount/reload cycles. Disposal events for all 68 geometries and
68 parcel materials are checked, with stable uploaded geometry/texture counts
across full-view remounts. This is a bounded cleanup regression test, not proof
against all long-session/driver-specific memory leaks.

To rebuild the asset (not needed to run Vi):

```sh
python3 -m venv .venv
.venv/bin/pip install nibabel scipy
.venv/bin/python scripts/build-brain-asset.py
```

The source downloads use pinned GitHub revisions via `gh`; the complete notices
must remain with any redistributed model. All generated/source caches and browser
screenshots/traces stay ignored rather than bloating the repository.

## Remaining limitations

This asset has no deep nuclei, brainstem, cerebellum, ventricles, white matter or
fiber pathways. Functional areas are discussed as qualified associations, not
misrepresented as individually segmented structures. Surface cuts are uncapped
and do not show internal tissue. Boundaries are low-resolution atlas boundaries,
not individual anatomy. Network overlays are educational territory groupings,
not anatomical connectomes. Details are concise referenced educational synthesis,
not a comprehensive clinical neuroanatomy textbook. No full disorder lesson ships.
Brain view state is session-local, and Share currently links to the module only.
