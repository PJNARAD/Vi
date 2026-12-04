# Model-first explorers

## Design direction

**Maximum visualization, minimum visible interface.** Opening an explorer now shows its model, a small title, essential transport where relevant, and a compact tool dock. Educational content and advanced controls remain available, but no longer compete with the model at entry.

This refinement covers the seven mathematical explorers, Brain Explorer, Neuron & Synapse, Perception Lab, the landline explorer, and PCB inspection. It does not redesign catalogue, learning-library, or settings pages.

## Shared interaction architecture

`src/components/layout/ExplorerShell.tsx` is a controlled, reusable workspace. `ExplorerPlayback.tsx` supplies essential play/pause without exposing the complete timeline.

- A single `panel: string | null` value makes optional panels mutually exclusive. Ordinary entry starts at `null`.
- Selecting a dock tool opens its panel; selecting it again closes it. Close and Escape also dismiss the panel.
- Desktop/tablet inspectors **reserve** space beside the canvas rather than covering it. The inspector is at most 360px / 38% wide.
- Below 700px, the inspector takes the lower 44% of the workspace. The model remains above it. Short landscape screens retain the side inspector.
- Below 1200px, dock labels collapse to icons with accessible names and tooltips. Action tools are always icon-only. Docks scroll horizontally when necessary instead of shrinking touch targets.
- Panels are lazy-mounted on first use, then retained under native `hidden`. They occupy no layout space and expose no hidden controls to keyboard navigation. Panel edits and local exercise state survive switching tools.
- Model children are not moved or remounted when tools change. Parameter stores, canvas state, simulation time, and selection stay independent of panel visibility.
- Guided-experiment entry can explicitly open its teaching panel. This is intentional context supplied by the learner, not an exception that reopens panels on ordinary entry.

### Tool organization

| Workspace | Optional tools |
| --- | --- |
| Mathematical models | Controls, Measurements, Learn, View, Timeline |
| Brain | Atlas, Inspect, View, Guide |
| Neuron | Controls, Inspect, Voltage & timeline, Learn |
| Perception | Pathway, Overview, Exercise, Anatomy, Networks, Everyday, Science |
| Landline | Parts, Inspect, Labs, View tools |
| PCB | PCB parts, Component details, Board view |

Math retains its complete view controls, exports, presets, measurements, equations, and teaching content. Brain retains anatomy/layers/networks/disorders, three reading levels, bookmarks, MRI slices, tours, and perception links. Landline timelines live inside Labs; perspectives, sharing, capture, reset, and display controls live inside View tools. Direct model selection opens the relevant inspection context.

Perception separates the human diagram from contextual reading. Both presentations use shared parent state. Observed normal/affected outcomes and subtype descriptions are available in Pathway; exercises retain their existing scientific controls. Minimization hides rather than unmounts the lab, preserving the exercise and comparison mode.

### Focus, keyboard, and immersion

- Opening a panel focuses its close button. Closing restores focus to the initiating control, with a dock-tool fallback for programmatic selection.
- Escape closes the innermost optional panel before dismissing a containing dialog. Numeric/expression editors consume Escape to cancel their draft first; this must not close the surrounding panel or commit a blurred draft.
- PCB remains a trapped modal dialog, excludes hidden elements from its Tab cycle, makes the outer workspace inert, and restores the original camera and opener after closing. Only one WebGL canvas is mounted during PCB inspection.
- Fullscreen/CSS immersive fallback removes site sidebar and topbar. Panels and parameters remain usable without leaving immersion.
- Controls retain 44px touch areas, visible focus, accessible names, and reduced-motion behavior.

### Appearance and rendering

The shell inherits existing global appearance tokens: **Dotted**, **Plain dark**, and **Pure white**. This is the workspace background, not a decorative dotted border. No runtime dependencies were added.

The brain camera responds to viewport size changes. Landline focus/isolation requests fitting after the inspector closes, allowing canvas resize to settle first. Screenshot checks must wait for real WebGL frames, not just the presence of a canvas element.

## Extending to future device generations

A future 3G/4G/5G explorer can use the same shell:

1. Keep its model, simulation, selection, and parameters independent of optional UI state.
2. Define semantic tool panels such as Parts, Inspect, Labs, and View.
3. Supply one controlled panel value through `useExplorerPanel()`; do not add independent panel booleans.
4. Keep only essential transport and direct model actions outside panels.
5. Use the existing immersive hook, appearance tokens, and camera fitting infrastructure.
6. Add its route to the cross-explorer responsive regression list.

The shell is deliberately domain-agnostic: it owns workspace layout and focus, not scientific logic or model rendering.

## Validation (2026-12-04)

- `npm test`: **436 tests passed, 17 files**.
- `npm run typecheck`: passed.
- `npm run build`: passed.
- `npm run test:explorers:browser`: **14 passed**. Covers all ten top-level model routes at 1440×1000, 1024×768, 768×1024, and 390×844; exclusive panels; stable canvases; non-overlapping scene/inspector layout; fullscreen state; PCB focus; perception minimization; backgrounds; serious/critical accessibility violations.
- `npm run test:brain:browser`: **10 passed**, including all 149 mesh interactions, three-level scientific reading, tours, clipping/MRI, resource disposal, failure recovery, perception and neuron flows.
- `npm run test:telecom:browser`: **7 passed**, including all 69 part selections in browser/schematic and real geometry raycasts, focus/hide/reset, all six simulations, DTMF decoding and failures, backgrounds and accessibility.
- `npm run test:usability:browser`: **5 passed**, including appearance/contrast/target size, numeric draft cancellation, shortcuts, download recovery, and tablet/short-landscape overlays.
- `node scripts/audit-explorer.mjs`: settled screenshots generated; **no page errors**. Reviewed the brain with Atlas open, mobile PCB with its parts panel, and mobile Perception Lab. Brain remains fully framed; PCB and panel are disjoint; the human model remains the primary content. Screenshots are ignored local artifacts under `screenshots/lens-*.png`.

Existing scientific browser assertions were migrated to explicit contextual tools. Old always-open sheet/fullscreen-layout checks are replaced by the shared cross-explorer suite, rather than enforcing the superseded interface. The long 69-part browser flows allow six minutes because repeatedly opening contextual inspectors is intentionally slower than selecting from an always-visible list.
