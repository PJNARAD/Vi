# Appearance and usability

## Appearance

Use **Background appearance** in the top bar, or **Settings → Appearance**:

- **Dotted** (default): dark workspace, tiled dot field, subtle teal glow.
- **Plain dark**: dark workspace without the dots or backdrop glow.
- **Pure white**: `#ffffff` workspace without dots/glow, light controls and panels,
  dark readable text and appropriately darker semantic text/plot colours.

The choice is part of `vi-settings-v1` in localStorage. It survives navigation and
reloads, requires no account, and resets to Dotted with Restore default settings.
Existing saved settings without an appearance property keep the default. Scientific
anatomy/material colours are preserved rather than using an image-inversion filter.
PNG composition uses the selected background colour.

Theme tokens and shared responsive rules live in `src/styles/usability.css`.
Exhibit-specific legacy CSS uses fallback variables for light surfaces, borders and
foreground text. `useUiColor`/`colorOnWhite` make colour-coded text and companion plots
legible on both white and pale-grey cards; 3D material colours are not globally inverted.

## Controls and keyboard

- On narrow screens or coarse pointers, buttons, numeric fields, range inputs and
  selects have at least 44px height; icon buttons also have at least 44px width.
  Larger slider thumbs improve grabbing while vertical scrolling remains possible.
- The mobile top bar puts actions on a horizontally scrollable second row instead of
  pushing them outside the page. The appearance selector remains at the start.
- Shared sliders offer editable numbers, bounds-clamped on Enter/blur. A formatted
  value (e.g. `80²` or `100%`) is separate from the raw numeric field. Escape cancels
  an uncommitted edit; an untouched field does not commit rounded display values.
- Brain layer/structure/immersive opacity sliders now share numeric entry (0–1).
  Slice position has direct entry in millimetres, converted to the existing world units.
- **Shortcuts** in the header, or **?** outside fields/dialogs, opens a guide. Focus
  stays inside; Escape dismisses it and restores focus to the opener. The guide
  distinguishes mathematical-explorer keys from global navigation/field controls.

## Loading

The atlas reports streamed download bytes for both GLB assets, files downloaded,
preparation and geometry-validation stages. Progress is indeterminate until both
response sizes are known, or when Content-Length describes compressed data. There
is no simulated percentage. Preparation remains indeterminate after download.
HTTP failures retain the retry button; leaving/retrying aborts requests, and partial
successful assets are disposed on failure. A failed request cancels its sibling.
Reference MRI slices also display loading/error feedback with their own retry action.

## Verification

```sh
npm test
npm run build
npm run test:usability:browser
```

The browser suite uses the same registry-distributed Chromium setup as the existing
brain suite. It checks appearance persistence, pure-white backgrounds and removed
patterns on all 12 routes at desktop (1440px) and phone (390px) widths; checks for
horizontal document overflow; and runs axe `color-contrast` and `target-size` rules
on those rendered views. It also checks shortcut focus/escape, formatted numeric
entry, 44px slider/field targets, and the brain loading/error/retry flow.

A separate development check covered the dotted theme on all 12 routes at both
widths, and the Perception Lab experience in pure white at both widths. White-mode
Overview, Neuron and Brain screenshots were visually reviewed.

These are targeted checks, not a claim of comprehensive WCAG conformance. Canvas
geometry, hover-only information, every hidden tab/preset and every possible user
expression still need ongoing manual accessibility testing on real devices.
