# Telecommunication Lab — Inside the Phone

## Open it

From Vi’s overview choose **Inside the Phone**, or navigate to `/?m=telecom`.
Choose **Open the telephone**. A direct device link is `/?m=telecom&device=landline`.

This is Phase 1: **one representative analog, corded, electronic push-button landline**. The 3G, 4G and 5G cards are explicitly roadmap-only. They do not open unfinished explorers or load device assets.

## What is implemented

- Full-window black dotted engineering workspace with no site sidebar or reserved sidebar column. Browser fullscreen with the existing fallback/exit hook. The ordinary Vi shell is restored on leaving the module; its dark/plain/white appearance settings are not modified.
- Original procedural model with **69 independently selectable elements: 65 physical parts/assemblies and 4 labelled logical regions**. Housing halves, cradle, handset halves, acoustic grilles, twelve keys and three function buttons, hook plunger/switch, coiled handset cord, line lead and modular interfaces, PCB/mounts/screws, microphone/receiver/piezo ringer, three physical ICs, four bridge diodes, passives, transistor, PTC and shunt protection, connectors, signal traces and floating supply/return.
- Orbit/pan/zoom, four camera presets, focus and isolate, per-part hide/show, show-all, smoothly interpolated explode/reassembly and continuous separation, translucent case, X-ray **style**, labels, X/Y/Z material clipping, fit/reset, screenshot PNG and shareable device/content parameters.
- Component search/category browser. Beginner/intermediate/advanced explanations, definition, construction/materials/internal structure, operating principle, electrical behaviour, input/output, role, position and linked neighbours, equation, failure/removal consequences, applications and references. Repeated passive/fastener instances share an appropriate detailed lesson and have individual placement and circuit roles.
- Device, circuit, human, network and complete-system perspectives sharing selection, call supervision, failure state, and simulation clock. The human view is an original animated **2D vector explanation**, not a second 3D human model.
- Separate interactive **educational schematic / connection atlas**: symbols and blocks, electrical versus mechanical relationships, directional links, shared-clock signal dots, normalized I/O traces, incoming-ring waveform and virtual loop/set readings. Selecting either a 3D part or a schematic tile updates the same component lesson/browser selection.
- Six guided processes with pause, restart, seek and manual controls:
  1. Outgoing call: pickup → supervision → dial tone → `204` → digit analysis/routing → far-end ringing → answer.
  2. Voice path: acoustic → microphone → speech network/hybrid → line/network → receiver → acoustic, with independent TX/RX status.
  3. Incoming call: AC ring branch → ringer → pickup → ring termination → conversation. Hang up manually to release.
  4. DTMF: all twelve keys, optional quiet user-gesture-only dual-tone previews, individual/summed waves, finite-window spectrum, eight receiving correlations and decoded key; either tone group can be removed.
  5. Exchange: five logical nodes, one registered destination, signalling and connection supervision.
  6. Reversible virtual faults: microphone, receiver, open main cable, stuck-open hook, keypad, ringer and open main-loop return.
- Electronics panel: adjustable exchange supply/loop/set resistance and Ohm/Kirchhoff feedback; independent KCL example; sine amplitude/frequency and three-term superposition; attenuation; complex capacitor impedance; adjustable RC low-pass magnitude/phase/cutoff and frequency/time graphs; normalized transducer conversion. Links to Vi’s Fourier and waveform explorers.

### A quick guided visit

1. Open the telephone; choose **Explode**.
2. Search `microphone`, select it, switch explanation level and inspect its connections.
3. Switch to **Circuit** and choose another symbol; its component lesson stays synchronized.
4. Choose **A · Make a call**, then play or scrub beyond 14 seconds. `204` connects and virtual loop current is shown.
5. Open **DTMF**, enable sound if desired and press `5`: 770 + 1336 Hz. Disable a frequency group to see rejection.
6. Choose **F · Failure laboratory**, scrub past 2.5 seconds, then inject microphone versus receiver failure. The affected speech directions differ.
7. Switch to Human/Network/Complete system. Run the clock to animate the same call state.

## Scientific boundaries (important)

This is **not** a manufacturer teardown, exact PCB/netlist, validated SPICE simulation, public-network connection, real fault diagnostic, repair guide or fabrication drawing. Geometry is illustrative and dimensions are arbitrary model units. A casing screw is not an electrical ground; VEE is a floating circuit reference.

The selected topology uses an electret microphone, electromagnetic receiver and electronic piezo ringer. Physical U1 is inspired by TEA1062-style line-powered speech circuitry, U2 is a generic dialler, and U3 is inspired by an LS1240-style electronic ringer. Hybrid/line functions inside U1 and control/tone functions inside U2 are **logical overlays, not four extra chips**. There is no fitted LCD, caller-ID subsystem, battery, external supply or hybrid transformer. Other real telephone designs can have those parts, carbon transmitters, mechanical bells and different architectures.

The connection atlas is deliberately a **block/symbol connectivity explanation**, not a complete electrical pin-level schematic. Mechanical reference tiles are dashed. It illustrates relations and signal/power pathways but does not solve each node’s voltage/current. Some routes, the bridge network, bias networks and four-conductor handset wiring are abstracted. Selected-neighbour highlighting is not a verified PCB trace map.

### Numerical models

- Resistive loop example: source magnitude 48 V by default, 400 Ω feed, 1200 Ω loop and 300 Ω set surrogate. With a healthy seized loop, `I = (Vs − 1.4) / (400 + Rloop + Rset)`. The 1.4 V is two illustrative 0.7 V diode drops. An open loop reads zero current. DC set voltage is `I Rset`; these are **not** TEA1062’s nonlinear I–V characteristic or the set’s AC impedance.
- Incoming-ring illustration: virtual 75 V RMS, 20 Hz sine until answer. Country/network voltages, frequencies, cadence and tolerances differ. There is no full ring-load, surge, threshold or cadence solution. The ringer fault suppresses the alert but not ring voltage or answering; the stuck-open hook leaves the independent AC ringer branch available.
- DTMF uses nominal Q.23 frequencies. Analysis is 800 samples at 8 kHz, with a 100 ms rectangular window, a displayed 10 Hz spectral grid and direct arbitrary-frequency correlations at eight bands. Its illustrative amplitude/dominance/group-ratio checks **do not implement all Q.24 guard times, frequency/twist tolerances or talk-off rejection**. A–D can be tested by the pure helpers but are not fitted to this twelve-key phone.
- Only direct user keypad interactions produce optional audio: short sine pairs with gain capped at 0.08 total and approximately 180 ms envelope. Audio is disposed on unmount, stops on document hiding, and asynchronous resume is cancellable. There is no microphone permission, real voice recording or automatic loud ring playback. Visual analysis works without audio support.
- Voice and conversion waveforms are synthetic and normalized. There is no calibrated speech pressure, microphone sensitivity, diaphragm resonance or full electromechanical model. The mathematical RC and conversion panels are independent teaching experiments, not extra solved stages of the telephone.
- RC calculations use `H(jω)=1/(1+jωRC)`. The harmonic lab applies attenuation and each harmonic’s own phase/gain by superposition. Its 16 kHz sample grid is bounded below Nyquist for offered controls.
- Exchange routing is a finite-state abstraction, accelerated and restricted to `204`; other digits deliberately have no destination. Ringback to the caller is distinct from ringing applied to the destination. No actual switch/carrier or VoIP service is contacted.
- Signal dots indicate functional direction, not electron speed, individual packets on an analog pair, or literal material transport. Human diagrams do not imply one-way-only calling.

**Safety:** real telephone pairs may carry hazardous ringing voltages and surges even when other equipment is unplugged. Do not touch exposed wires or connect homemade circuits. All interactions here are virtual; neither the diagrams nor the values authorize hardware experiments or live-line repairs.

## Reuse / extension architecture

`src/scenes/telecom/` contains:

| File / directory | Responsibility |
| --- | --- |
| `params.ts` | Lightweight typed URL schema, safe for the global registry |
| `TelecomModule.tsx` | Catalogue and cancellable lazy device loading/error/retry |
| `engine/types.ts` | Device/component hierarchy, stable IDs, physical versus hosted functional regions, lesson/reference, connections/pathways, network nodes, failures, timelines, bundle/registration contracts |
| `engine/registry.ts` | One available lazy bundle and roadmap metadata only |
| `engine/electronics.ts` | Pure call reducer, loop readings, DTMF synthesis/detection, RC transfer functions |
| `engine/useSimulation.ts` | Shared clock, deterministic seek/replay and manual event dispatch |
| `engine/audio.ts` | Bounded, optional, disposable Web Audio preview |
| `engine/{Schematic,CircuitMonitor,Communication,ComponentInfo,Laboratories}.tsx` | Linked teaching surfaces |
| `devices/landline/{definition,lessons}.ts` | Device-specific component instances, content, topology and six scenarios |
| `devices/landline/{TelephoneScene,LandlineExplorer}.tsx` | Procedural meshes and device controls / synchronized workspace |

Every selectable group is named `telecom:<componentId>` and carries component/physical metadata. Invisible groups remove their pointer handlers, so hidden geometry cannot intercept picking. Logical markers are distinguished both in content and geometry and only revealed for inspection/explosion.

The existing shared **Viewport**, **CameraRig/OrbitControls**, material/text infrastructure, quality adaptation, renderer recovery, screenshot registry, clock, controls, KaTeX, SVG charts, URL store and fullscreen hook are reused. `Viewport.rendererMode` is an optional, backward-compatible override: this device requests WebGL for material clipping; every existing module retains its automatic renderer preference. Device models are created procedurally only after selection; leaving unmounts/disposes the scene. Other explorers are not rewritten.

To add a future device: implement a new `DeviceDefinition` and independent lazy `DeviceBundle` behind a registration, extend only the lightweight allowed device IDs when it is complete, and add device-specific simulation/renderer strategies and tests. Do not preload every device or reuse landline electronics as if they were an LTE/NR modem.

### Roadmap only — no mobile explorers in this release

- **3G:** SIM/battery, RF/baseband, UMTS/WCDMA, Node B/RNC/core.
- **4G:** SoC/GPU/modem, antennas/RF front end, PMIC/sensors/cameras, EPC/VoLTE.
- **5G:** MIMO/beamforming, sub-6 and optional mmWave, thermal systems, gNodeB/5G Core/SA versus NSA.

A verified commercial set teardown, exact manufacturer schematic, transistor-level simulation, speech codec or real modem/network are outside this representative Phase 1. Further lesson examples, noise/timing impairment experiments and calibrated transducer models can deepen future revisions without implying that they are already present.

## References and provenance

Original geometry, diagrams and educational descriptions are authored for this repository. No third-party 3D models, textures, audio clips or manufacturer schematics are redistributed.

- [ITU-T Q.23](https://www.itu.int/rec/T-REC-Q.23/en): nominal push-button signalling frequency plan.
- [ITU-T Q.24](https://www.itu.int/rec/T-REC-Q.24/en): receiver requirements, deliberately beyond the toy detector’s compliance scope.
- [Philips TEA1062/TEA1062A datasheet, 3 September 1997, archive](https://www.rcscomponents.kiev.ua/datasheets/datasheet_tea1062.pdf): line-powered speech, DTMF injection, regulation and sidetone architecture. Part-specific values must not be generalized to every set.
- [ST LS1240 manufacturer PDF via DigiKey](https://media.digikey.com/pdf/Data%20Sheets/ST%20Microelectronics%20PDFS/ls1240.pdf): electronic ring-powered alerting and piezo/dynamic drive.
- [Microsemi MT8870D](https://www.microsemi.com/product-directory/dtmf-dual-tone-multiple-frequency-receivers/4317-mt8870d): receiving band split/detection architecture, not a claimed extra phone IC.
- [Lessons in Electric Circuits — DC](https://www.allaboutcircuits.com/textbook/direct-current/) and [AC](https://www.allaboutcircuits.com/textbook/alternating-current/): elementary circuit laws, impedance and filtering.

## Verification

Commands:

```sh
npm run typecheck
npm test
npm run build
npm run test:telecom:browser
npm run test:brain:browser
npm run test:usability:browser
```

Use a fresh Vite process for mesh-store browser tests after editing store modules: HMR-versioned versus manually imported store URLs can otherwise produce duplicate test-only store instances.

- **431 unit/integration tests across 16 files**, including 109 telephone tests: every component’s required content/host/parent/reference integrity, all link targets, twelve physical keys, all sixteen nominal DTMF helper pairs, missing tones/silence, superposition, spectral amplitudes, call guards, six deterministic scenario replays, every fault class, mute, Ohm/KVL/RC and bounded/cancellable audio.
- **5 telephone browser tests:** 69 real mesh raycast pointer selections in isolation; 69 browser and 69 bidirectional schematic selections; hide/focus, explosion/reassembly; lazy catalogue and no-sidebar layout; all six scrubbed scenarios; independent fault effects; actual opt-in Web Audio preview/decoder; orbit/zoom, presets/clipping/x-ray/labels/reset, fullscreen/exit, responsive 1024/768/390 widths and screenshot export. Serious/critical accessibility audit passes (automated contrast rule is separately excluded in that broad interaction audit).
- Existing **4 usability browser tests** passed, including the full route appearance sweep on desktop/mobile, white/plain/dotted preservation, Brain error retry and mobile numeric controls.
- Existing **12 Brain browser tests** passed across the broad run and the two selector-correction reruns, including all 149 meshes, MRI/clipping, Perception Lab, immersive/mobile, GPU disposal and old mathematical modules. Two old tests used a substring label matching both the new numeric input and slider; their selectors now explicitly target the intended role, without changing Brain implementation.
- TypeScript and production build pass. Build emits separate catalogue, definition and explorer chunks. Software-rendered headless Chromium is not a substitute for performance measurement on a physical phone; real-device GPU/driver and acoustic-volume behaviour remain environment-dependent.

Representative screenshots are recorded under `docs/images/telecom/`; the browser suite also regenerates detailed captures under ignored `screenshots/`.

## Captured UI

Actual Chromium captures of the implemented explorer (not mockups):

![Assembled telephone workspace](images/telecom/device.png)
![Independent exploded assembly](images/telecom/exploded.png)
![Linked educational schematic and component explanation](images/telecom/circuit.png)
![Device and two-person communication perspective](images/telecom/system.png)
![Responsive mobile DTMF laboratory](images/telecom/mobile-lab.png)

## PCB inspection modal

Choose **PCB** in the landline’s bottom control bar to open the enlarged populated-board model. The casing, handset, loose cables and removable keypad sheet are omitted so the electronics are exposed. The modal includes **28 physical board components and 4 logical IC regions**: speech/dialler/ringer ICs, bridge diodes, resistors/capacitors, transistor, protection, connectors, hook switch, piezo ringer, copper signal paths and floating supply/return.

Select a mesh or searchable component button to read the same detailed construction, materials, operation, electrical behaviour, equations, connections, failures and references as in the main explorer. Focus, isolate, hide/show, board reset, label toggle, optional IC-region overlays and oblique/top/underside camera views are available. Connections outside the PCB close the modal and synchronize the main telephone selection.

The background is inert; Tab stays within the dialog, Escape/backdrop/Close dismiss it, and focus returns to the PCB opener. The call clock pauses on entry. The main 3D viewport unmounts during inspection, so only one renderer/device view is mounted. Inspection labels, separation and visibility are local rather than overwriting the main model’s view controls. The prior named camera/projection is restored when returning (custom zoom/pan reframes). Original representative-model and electrical-safety boundaries still apply; this is not an exact commercial PCB layout.

Follow-up verification: **432 unit/integration tests**, TypeScript and production build pass. The PCB browser test checks every board selection, search, detail synchronization, focus/isolate/hide/reset, one-canvas rendering, keyboard focus/dismissal and a 390 px mobile layout.

![Detailed PCB inspection modal](images/telecom/pcb-inspection.png)
