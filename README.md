# Vi

**Vi — an interactive 3D visualization engine.** Seven live mathematical explorers (waveforms & complex numbers, polynomial roots, planetary reference frames, Taylor/Fourier series, surfaces, vector fields, parametric geometry), a **Neuron & Synapse Explorer**, a **Human Brain Explorer** (149 co-registered cortical, subcortical, brainstem, cerebellar, ventricular and white-matter pathway structures), guided experiments and a rendering-diagnostics page. In the math modules, moving a slider updates the computed geometry, equation and measured values together. The brain module uses licensed open neuroanatomical MRI and probabilistic tractography atlases.

Built with React 19, TypeScript (strict), Vite, three.js r187 (WebGPURenderer with WebGL2 fallback) through @react-three/fiber, zustand, KaTeX and mathjs. There is no backend, no accounts and no analytics.

> 📖 **[Agent Journal](journal/JOURNAL.md)** — a running markdown log of the agent's thoughts, code changes, commands run and logs found while working (plain files in `journal/`, not part of the website build). Click the link to open it.

---

## Quick start

```bash
npm install
npm run dev          # http://localhost:5173  (binds 0.0.0.0)
npm run typecheck    # tsc -b, strict
npm test             # vitest: unit + integration
npm run build        # tsc -b && vite build → dist/
npm run preview      # serve dist/ on :4173
```

Node 20+ is recommended (developed on Node 22).

## Human Brain Explorer

Open **Brain Anatomy** in the navigation or `?m=brain`. This module integrates four co-registered open neuroanatomical atlases in FreeSurfer MNI305 RAS space (**149 independently interactive 3D structures**):

- **68 Desikan–Killiany cortical surface parcels** (`fsaverage5`, 34 per hemisphere)
- **28 subcortical & limbic nuclei** (FreeSurfer `aseg` + 700-µm `CIT168` probabilistic subcortical atlas: thalamus, caudate, putamen, GPe/GPi, subthalamic nucleus, substantia nigra, red nucleus, nucleus accumbens, hippocampus, amygdala, hypothalamus, habenula, mammillary bodies, optic chiasm)
- **3 brainstem divisions** (midbrain, pons, medulla oblongata) and **13 cerebellar structures** (Diedrichsen `SUIT` lobules, vermis, dentate/interposed/fastigial deep nuclei, and cerebellar white matter)
- **6 ventricular & choroid structures** (lateral, 3rd, and 4th ventricles + choroid plexus)
- **31 white-matter pathways** (`aseg` corpus callosum subdivisions + `XTRACT` HCP probabilistic tracts with 3D centerline signal pulses)
- **Co-registered 2.5 mm T1 MRI & `aseg` cross-section volume** (`fsaverage-volume.bin`), **6 dissection presets**, **13 neural circuits**, **4 guided 3D walkthroughs**, and an educational, non-diagnostic **Syndrome & Agnosia Explorer** (*Visual Agnosia* with *Apperceptive* & *Associative* subtypes, *Prosopagnosia*, *Auditory* & *Tactile Agnosia*, *Aphasia*, *Amnesia*, *Apraxia*, *Hemispatial Neglect*). From any disorder, the **Perception Lab** (*Experience the Perception*) opens condition-specific **interactive demonstrations** — sharp-face identity matching for *Prosopagnosia*, contour-grouping vs. meaning-access tasks for *Apperceptive*/*Associative Visual Agnosia*, synthesised hearing-vs-recognition stages for *Auditory Agnosia*, fingertip haptic exploration for *Tactile Agnosia*, three language profiles for *Aphasia*, encoding/decay trials for *Amnesia*, attention scans for *Hemispatial Neglect*, and action-program sequencing for *Apraxia* — each with a seven-point scientific guide, references and limitations, all wired to highlight the same 3D structures. The brain viewer also expands to a **full-screen immersive mode** (browser Fullscreen API with a guaranteed fallback layout) that reuses the live scene, keeps every selection and camera state, and offers floating search, layers, opacity, camera and cross-section controls.

**Scope & scientific honesty:** Population-average educational model, never for clinical diagnosis. Peripheral cranial nerves (except optic chiasm), cerebral vasculature, meninges, claustrum, cerebral aqueduct lumen, and microscopic cytoarchitectonic Brodmann boundaries are not separately segmented and are documented transparently via in-app resolution notes.

- [Architecture, reusable `brainViewer` API, verification and limitations](docs/brain-explorer.md)
- [Asset provenance, registration transforms and license notices](public/brain/README.md)
- `npm run test:brain:browser` runs the real Chromium/WebGL2 regression suite against a running `npm run dev` server.

## Neuron & Synapse Explorer

Open **Neuron & Synapse** or `?m=neuron`. An interactive SVG schematic links dendrites, cell body, axon and a chemical synapse to a live membrane-voltage plot. Adjust excitatory and inhibitory current equivalents and the downstream response scale; play, pause or scrub the 120 ms simulation. Controls recompute the whole run, and the CSV export contains sampled voltages, input and threshold events. Three guided experiments explore threshold, inhibition and response strength. Shareable URLs retain the input settings.

The presynaptic model is a single-compartment **leaky integrate-and-fire** system, with Vrest = −65 mV, threshold = −50 mV, resistance 10 MΩ, membrane time constant 20 ms and a 3 ms absolute refractory reset. A constant net current is applied from 10 to 90 ms. A threshold event is followed by a fixed 5 ms illustrative propagation delay and a phenomenological excitatory postsynaptic exponential response (8 ms time constant). Gold dots mark threshold crossings: the model does **not** simulate the full action-potential waveform, ion channels, detailed synapses or spatial dendrites. Values are illustrative and are not recordings or diagnostic tools.

## Mathematical explorers

| Module | What you can do | Key maths |
|---|---|---|
| **Waveforms & ℂ** | Helix r(t) = (t, A sin(ωt+φ), A cos(ωt+φ)), its XY/XZ projections, the end-on unit circle, the rotating phasor and the velocity vector. Validation table at t = 0, π/2, π, 2π. | Euler's formula; projections of uniform circular motion |
| **Polynomial roots** | Degree 1–5. Drag roots on the complex plane (real and non-real roots styled differently), with conjugate connectors and root vectors. Live expanded and factored P(z), coefficient table, root table with residuals. **Coefficient mode** uses a labelled Durand–Kerner solver with Newton polishing, and shows its iteration count and residual. Vieta panel shows e_k for a selectable k: vector sum, centroid, expected vs. computed and error. Magnitude surface or heatmap of \|P(x+iy)\| with log(1+\|P\|) or clipping. Presets: x²−1, x²+1, (x−1)², x³−1, repeated root, conjugate pair, non-monic. | P(z) = aₙ∏(z−r_j) in complex arithmetic; e_k = (−1)^k a_{n−k}/a_n |
| **Planetary motion** | Sun-locked frame and a frame translating at speed v, side by side with synced cameras and time. Kepler ellipses (eccentricity, inclination, phase, period), trails, play/pause/step/scrub/speed and reverse. Labelled as an illustrative model. | r = (v t, R cos ωt, R sin ωt); Kepler's equation for ellipses; clamped Δt |
| **Series & Fourier** | **Taylor:** eˣ, sin, cos, ln(1+x) (radius 1, converges at x = 1), 1/(1−x). Movable centre, animated term count, error band and convergence warnings. **Fourier:** sine, square, triangle and sawtooth with harmonic slices along an index axis, partial sum, target, error, amplitude spectrum and Gibbs measurement. | Exact and numerical coefficients; RMS and max error; Gibbs overshoot ≈ 8.95 % |
| **Surfaces** | z = f(x, y) from any mathjs expression (never `eval`). Presets x²+y², x²−y², sin x cos y, e^{−(x²+y²)}, √(x²+y²). Height colouring, wireframe, contours (on the surface or the floor), probe point with projection, gradient arrow, x/y cross-section plots, domain and resolution controls. Undefined samples are counted and left as holes. | Sampling, central-difference gradient, marching squares |
| **Vector fields** | Constant, radial, rotational, source/sink, vortex, saddle, helical 3D and a **time-dependent rotating** field, or a custom (Fx, Fy, Fz) in x, y, z, t, k. Instanced arrows (95th-percentile scaling), streamlines, particle streaks, RK4 trajectory from a clickable initial point, and the dashed streamline through x₀ to contrast streamline vs. trajectory. Readouts for div and curl. | RK4, streamline integration, finite-difference div and curl |
| **Parametric geometry** | Curves: circle, helix, Lissajous, trefoil, custom r(t). Surfaces: sphere, torus, Möbius strip. Moving point with Frenet T/N/B or r_u, r_v, n; speed, arc length, area factor. Möbius **seam check**: \|r(0,v) − r(2π,−v)\| ≈ 5e−16 and n·n = −1. | Tangents, normals, arc length, non-orientability |

Every explorer has the same structure:
- **Left:** title, active KaTeX equation (copy as LaTeX or plain text), assumption chips and parameter controls.
- **Centre:** the 3D viewport.
- **Right:** measurements, plus a *Learn* tab with Concept → Definition → Geometric interpretation → Controls → What to notice → Guided experiments → Why it happens → Assumptions & limitations.
- **Bottom:** camera presets, perspective/orthographic, fit, reset and playback.

On mobile the panels become tabs under the viewport.

### App pages
- **Explore (Overview):** introduction, explorer cards with thumbnails computed from the real formulas, layout and axis conventions, renderer status, and a short beginner/advanced onboarding tour that launches an experiment.
- **Learning:** 21 guided experiments across all seven explorers. *Start* opens the explorer, applies the set-up and highlights the experiment card. Progress is stored in `localStorage`.
- **Settings:**
  - Renderer status and preference (Auto / WebGPU / WebGL2).
  - Last measured diagnostics: scene, FPS, vertices, triangles, draw calls, geometries/textures, canvas resolution and DPR.
  - Quality (auto-adaptive / high / medium / low), reduced motion, display toggles, and a copyable diagnostics report.

### Discovery and accessibility

- **Search** in the top bar finds explorers, guided experiments, brain structures and neurological conditions. Selecting a result opens its relevant module or atlas context. The search dialog and mobile navigation support keyboard focus containment and Escape.
- **Related concepts** in explorer learning panels link to other modules. In the Perception Lab, select an input, processing or output point and choose **View selected stage in 3D** to see an approximate corresponding atlas node and connected tracts. Use the profile selector to compare presentations where available; these are educational schematics, not diagnostic maps.
- The app respects both its motion setting and the system reduced-motion preference, and provides textual labels and keyboard-accessible alternatives for the human diagram. The 3D atlas also has an anatomy browser for selecting structures without using the canvas.

### Appearance and usability

- **Background appearance** in the top bar (also in Settings) offers **Dotted**, **Plain dark**, and **Pure white**, remembered in this browser.
- **Shortcuts** or **?** opens a keyboard guide with focus containment and Escape dismissal.
- Mobile controls have larger touch targets; formatted sliders separate the editable number from units. Brain opacity and slice controls also support direct numeric entry.
- Brain downloads report real bytes and preparation stages; MRI slices show loading/error/retry feedback.
- [Implementation and targeted accessibility verification](docs/usability.md). Run `npm run test:usability:browser` for the browser regression suite.

### Sharing and export
- The address bar always encodes the module, its parameters and the camera preset (`?m=surfaces&expr=x%5E2-y%5E2&cam=xy&proj=o`). Invalid or unknown link parameters are ignored, with a notice.
- The header has **Share** (copy link), **Screenshot** (PNG of what is rendered; WebGPU canvases are read back through a render target) and **CSV** (the sampled data of the current scene).
- Readouts can copy coordinates, and equations can be copied as LaTeX or plain text.

### Keyboard
These work outside text fields:

| Key | Action |
|---|---|
| `Space` | play / pause |
| `,` `.` | step |
| `1`–`4` | camera presets |
| `R` | reset camera |
| `F` | fit |
| `O` | perspective / orthographic |

## Architecture

```
src/
  math/        pure, unit-tested maths (complex, polynomial, waveform, orbit, series, fourier,
               vectors, parametric, sampling/contours, safe expression parser, colormaps, formatting)
  store/       typed URL-serialisable parameter stores (defineParams), clocks, settings, runtime
  scenes/
    shared/    Viewport (renderer selection, diagnostics, adaptive quality, capture, context loss),
               CameraRig (presets, fit, transitions), Axes, TextSprite, primitives, SurfaceMesh
    <module>/  params.ts · <Module>Scene.tsx · <Module>Module.tsx
  components/  controls, KaTeX, readouts, charts, playback, camera toolbar, learning panel, layout
  pages/       Overview, Learn, Settings
  app/         module registry, routing, URL state, App shell
  tests/       math.*.test.ts (unit) · integration.test.tsx (App-level)
```

- **Expressions** are parsed by a whitelisted mathjs pipeline (`src/math/parser.ts`) that allows only known functions, constants and variables. `eval`/`Function` are never used. Code-like input such as `constructor.constructor(...)` is rejected, and there is a test for this.
- **Renderer:**
  - In *Auto*, WebGPU is used only if an adapter **and** a device can be obtained. Otherwise WebGL2 is used.
  - If WebGPU initialisation fails, or the device is lost later, every viewport remounts on WebGL2 and the reason is logged in Settings.
  - The UI reports *WebGPU* only when `WebGPURenderer` initialised with its WebGPU backend.
  - GPU resources (geometries, materials, textures) are disposed when scenes unmount.
- **Time:**
  - Animated modules use a shared clock with a clamped Δt, so a background tab cannot cause a jump.
  - Each clock supports loop, reverse, step and speed.
  - With reduced motion, nothing auto-plays.

## Tests

`npm test` runs 109 tests in 6 files:

- **Unit (82):**
  - sin/cos and helix identities
  - complex arithmetic
  - polynomial multiplication and reconstruction from roots
  - Vieta for every k, including the non-monic case
  - root finding, conjugate pairing and repeated roots
  - Taylor coefficients and convergence intervals
  - Fourier coefficients (exact vs. numerical), partial sums and Gibbs
  - Kepler and orbit reductions (v = 0, ω = 0, reversal)
  - RK4 accuracy, streamlines, div and curl
  - parametric tangents, arc length and the Möbius seam
  - sampling, contours, colormaps
  - invalid or unsafe expressions
- **Integration (27):** renders the real `<App/>` in jsdom.
  - Every module and page loads.
  - Overview navigation; unknown-module fallback; the graceful no-GPU viewport state.
  - Slider and number-input updates with clamping.
  - Polynomial: root edit → coefficients; conjugate-pair preset; coefficient mode with the Durand–Kerner solver (z³ − 8 → 2, −1 ± 1.7321i); degree change.
  - Camera presets → active preset and projection; playback step and play/pause.
  - Reset → defaults; URL hydration with invalid values rejected.
  - Invalid and unsafe expressions show an error; Möbius seam readout; a guided experiment applies its set-up.

---

## §15 Acceptance checklist

| Requirement | Status |
|---|---|
| Navigation: Overview, 7 explorers, Learning, Settings. No empty items or fake controls | ✅ every nav item is a working page (integration test loads each) |
| Shared scene contract: title, KaTeX equation, controls, viewport, camera presets, readouts, play/pause for time | ✅ via `ModuleLayout` in all 7 explorers |
| Explanation panel: Concept / Definition / Geometric interpretation / Controls / Observation / Experiments / Explanation / Limitations | ✅ `LearningPanel` (8 sections) in all explorers |
| Reset, assumptions/axis conventions, GPU cleanup | ✅ Reset (tested), assumption chips, disposal on unmount |
| A. Helix, projections, unit circle, vectors, φ → π/2 experiment, validation at t = 0, π/2, π, 2π | ✅ |
| B. Degree 1–5, draggable roots, real/non-real styling, conjugate connectors, root vectors, live P, coefficient panel, root table | ✅ |
| B. Coefficient-edit mode with labelled Durand–Kerner solver | ✅ (tested) |
| B. General Vieta e_k with selectable k, vector sum, centroid, expected vs. error | ✅ |
| B. \|P\| surface with log/clip, heatmap, domain/resolution; listed presets; non-monic | ✅ |
| C. Sun-locked + translated frames, synced split view, ellipse-consistent params, time controls, trails, clamped Δt, "illustrative model" label | ✅ |
| C. v = 0 → local orbit, ω = 0 → translation, reversal | ✅ unit tests + guided experiments |
| D. Taylor (5 functions incl. ln(1+x) on (−1, 1] and 1/(1−x) on \|x\| < 1), centre, partial sums, error, warnings, animated terms | ✅ |
| D. Fourier (4 waves), components, partial sum, target, error, spectrum, Gibbs, multi-slice 3D with harmonic axis | ✅ |
| E. Safe mathjs surfaces, 5 presets, wireframe, height colour, contours, probe + projection, cross-sections, domain/resolution, NaN handling | ✅ |
| F. Constant / radial / rotational / source-sink / circular in 2D & 3D, instanced arrows with adaptive density, streamlines, RK4 particles, initial conditions, time-dependent field, magnitude, field vs. vector vs. trajectory vs. streamline | ✅ |
| G. Circle, helix, Lissajous, torus, sphere, Möbius with correct seam, ranges, tangent, readouts | ✅ (+ trefoil and custom curve) |
| Renderer: prefer WebGPU, tested WebGL2 fallback, never claim WebGPU falsely; Settings diagnostics | ✅ fallback exercised (init failure and device loss); see limitations |
| Design palette, layout (left / centre / right / bottom), mobile tabs | ✅ |
| Sharing/export: URL state, PNG, CSV, copy LaTeX/plain, copy coordinates | ✅ |
| Unit + integration tests, typecheck, production build, visual check at desktop & mobile | ✅ see report |

## §16 Final report

**Assessment.** The repository started empty except for this README. Vi is now a complete client-side application: all seven explorers and the Overview, Learning and Settings pages are implemented, and no feature is stubbed.

**Mathematical coverage.**
- All formulas live in `src/math` as pure functions, independent of rendering, and are unit-tested against closed forms.
- Scenes display values computed from those functions; nothing is hardcoded.
- Examples verified on screen:
  - P = z³ + 0.13z + 1.884 → e₁ = 0, e₂ = 0.13, e₃ = −1.884, error 0.
  - Square wave, N = 7: S₇(1) = 1.006599; Gibbs peak 1.18423 (9.21 %) vs. the 8.95 % limit.
  - T₁₂ of ln(1+x) at x = 1: 0.653211 vs. 0.693147.
  - sin x cos y at (1, 0.5): f = 0.738460, ∇f = (0.4742, −0.4034).
  - Möbius seam gap 5.3e−16 with n·n = −1.000000.

**Visual verification.**
- Every explorer and page was screenshotted in headless Chromium at 1440×900; Overview and Parametric also at 390×844 (mobile).
- Covered views:
  - each explorer's camera presets
  - polynomial top view
  - both series tabs
  - Möbius strip
  - time-dependent and 3D helical fields
  - learning-flow hand-off
  - the Settings page with live diagnostics
- No console errors in WebGL2 runs.
- Issues found during these checks and fixed:
  - overlapping labels and occluded handles
  - opaque plot bands
  - over-dense 3D streamlines
  - experiments not applying under StrictMode
  - wrong scene name in diagnostics
  - text labels lost after a renderer remount (now one texture cache per renderer)

**Measured performance.** Measured in headless Chromium with **software rendering** (SwiftShader on 2 CPU cores, viewport 538×724, DPR 1). These are worst-case numbers, not representative of GPU hardware. Adaptive quality dropped sampling to ×0.6 where FPS < 32.

| Scene | FPS | Vertices | Triangles | Draw calls |
|---|---|---|---|---|
| Series | 60 | 5,206 | 1,626 | 40 |
| Planetary (per split view) | 32 | 6,483 | 5,834 | 23 |
| Surfaces | 29 | 14,443 | 6,942 | 43 |
| Polynomial | 22 | 13,611 | 16,678 | 68 |
| Parametric | 22 | 10,612 | 16,148 | 44 |
| Vectors | 20 | 54,579 | 6,754 | 33 |
| Waveform | 14 | 24,872 | 43,010 | 58 |

**Commands and results (last run).**
- `npm run typecheck` → exit 0
- `npm test` → 9 files, **281 passed**
- `npm run build` → built successfully

**Known limitations.**
- **WebGPU was not visually verified.** In the headless SwiftShader sandbox, `WebGPURenderer` does initialise its WebGPU backend, and pixels read back from a render target are correct. However, the WebGPU canvas is never presented to screenshots, and Chromium drops the WebGPU instance after a few seconds — even on a bare three.js page. The app detects this as device loss and switches to WebGL2, which is what the screenshots show. Real-GPU WebGPU rendering still needs a check on hardware.
- The main chunk is about 985 kB (≈268 kB gzip), dominated by three.js; mathjs (646 kB) and the WebGPU build (734 kB) are lazy chunks. Explorers are code-split.
- Planetary motion is an illustrative two-body model (no perturbations); bodies are not to scale.
- Derivatives (gradient, div/curl, tangents, normals) use central differences (h ≈ 1e−5). The Frenet normal is undefined where curvature vanishes.
- Durand–Kerner may converge slowly for clusters of near-repeated roots. The solver reports iterations and residuals.

**Next work.**
- Check WebGPU on real hardware.
- Split three.js into a vendor chunk.
- End-to-end browser tests (Playwright) for drag interactions.
- Add a keyboard-driven way to move polynomial roots.
- Optional: export to GLTF.

### Telecommunication Lab — Inside the Phone

Open **Inside the Phone** from the overview, or `/?m=telecom`. Phase 1 is a representative electronic landline with 69 selectable parts/functional regions, exploded assembly, linked educational schematic, six call/signal/failure scenarios, optional DTMF audio, and electronics/math experiments. Mobile devices are roadmap-only. See [scope, safety, sources, architecture and verification](docs/telecommunication-lab.md).
