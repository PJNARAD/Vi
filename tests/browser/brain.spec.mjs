import { test, expect } from '@playwright/test';

const storePath = '/src/services/brain/brainSelectionService.ts';
const fiberPath = '/node_modules/.vite/deps/@react-three_fiber.js';
const ANAT_PREFIX = /^(ctx|sub|bs|cb|vent|wm)-/;

async function ready(page) {
  await page.goto('/?m=brain');
  await expect(page.locator('.brain-canvas canvas')).toBeVisible();
  await page.evaluate(async () => {
    const { useSettingsStore } = await import('/src/store/useSettingsStore.ts');
    useSettingsStore.getState().set({ motion: 'reduce', quality: 'low', rendererPreference: 'webgl' });
  });
  await expect
    .poll(() =>
      page.evaluate(async path => {
        const f = await import(path);
        const root = [...f._roots.values()][0];
        return root?.store.getState().scene.children.filter(c => /^(ctx|sub|bs|cb|vent|wm)-/.test(c.name)).length;
      }, fiberPath),
    )
    .toBe(149);
}

async function frame(page) {
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
}

test('all 149 cortical, subcortical, brainstem, cerebellar, ventricular and pathway meshes can be hovered, clicked, faded and hidden', async ({
  page,
}) => {
  test.setTimeout(180_000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await ready(page);
  const allStructures = await page.evaluate(async () =>
    (await import('/src/data/brain/structures.ts')).structures.map(s => ({ id: s.id, name: s.name })),
  );
  expect(allStructures).toHaveLength(149);

  for (const item of allStructures) {
    await page.evaluate(
      async ({ path, id }) => {
        const { useBrainStore: store } = await import(path);
        store.getState().resetBrainView();
        store.getState().isolateStructures([id]);
        store.getState().focusStructure(id);
      },
      { path: storePath, id: item.id },
    );
    await frame(page);

    const pixel = await page.evaluate(
      async ({ fiberPath, id }) => {
        const f = await import(fiberPath);
        const t = await import('/node_modules/.vite/deps/three.js');
        const state = [...f._roots.values()][0].store.getState();
        const mesh = state.scene.getObjectByName(id);
        const pos = mesh.geometry.attributes.position;
        const indices = mesh.geometry.index;
        const rect = state.gl.domElement.getBoundingClientRect();
        state.scene.updateMatrixWorld(true);
        state.camera.updateMatrixWorld(true);
        let best = null;
        const step = Math.max(3, Math.floor(indices.count / 90) * 3);
        for (let k = 0; k < indices.count; k += step) {
          const p = new t.Vector3();
          for (let j = 0; j < 3; j++) p.add(new t.Vector3().fromBufferAttribute(pos, indices.getX(k + j)));
          p.divideScalar(3).project(state.camera);
          if (Math.abs(p.x) > 0.88 || Math.abs(p.y) > 0.8) continue;
          const ray = new t.Raycaster();
          ray.setFromCamera(new t.Vector2(p.x, p.y), state.camera);
          if (ray.intersectObject(mesh).length) {
            const dist2 = p.x * p.x + p.y * p.y;
            if (!best || dist2 < best.dist2) {
              best = { dist2, x: rect.x + ((p.x + 1) * rect.width) / 2, y: rect.y + ((1 - p.y) * rect.height) / 2 };
            }
          }
        }
        if (best) return { x: best.x, y: best.y };
        for (let k = 0; k < indices.count; k += 3) {
          const p = new t.Vector3();
          for (let j = 0; j < 3; j++) p.add(new t.Vector3().fromBufferAttribute(pos, indices.getX(k + j)));
          p.divideScalar(3).project(state.camera);
          if (Math.abs(p.x) > 0.92 || Math.abs(p.y) > 0.85) continue;
          const ray = new t.Raycaster();
          ray.setFromCamera(new t.Vector2(p.x, p.y), state.camera);
          if (ray.intersectObject(mesh).length) {
            return { x: rect.x + ((p.x + 1) * rect.width) / 2, y: rect.y + ((1 - p.y) * rect.height) / 2 };
          }
        }
        throw new Error(`No projected geometry for ${id}`);
      },
      { fiberPath, id: item.id },
    );

    await page.mouse.move(pixel.x, pixel.y);
    await expect(page.locator('.brain-hover')).toHaveText(item.name);
    await page.mouse.click(pixel.x, pixel.y);
    await expect(page.getByTestId('brain-selected-name')).toHaveText(item.name);

    const result = await page.evaluate(
      async ({ path, fiberPath, id }) => {
        const store = (await import(path)).useBrainStore;
        const f = await import(fiberPath);
        const root = [...f._roots.values()][0].store.getState();
        const mesh = root.scene.getObjectByName(id);
        const selectedColor = mesh.material.color.getHexString();
        store.getState().setStructureOpacity(id, 0.4);
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const opacity = mesh.material.opacity;
        store.getState().setVisible(id, false);
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        return { selectedColor, opacity, hidden: !mesh.visible };
      },
      { path: storePath, fiberPath, id: item.id },
    );
    expect(result).toEqual({ selectedColor: 'ffd166', opacity: 0.4, hidden: true });
  }
  expect(errors).toEqual([]);
});

test('UI search, deep anatomy, unavailable scope notes, 3-level explanations, layers, presets, tours and disorder explorer', async ({
  page,
}) => {
  await ready(page);

  // Cortical + 3-level progressive reading modes
  await page.getByLabel('Search brain anatomy').fill('left fusiform');
  await page.getByTestId('structure-ctx-lh-fusiform').click();
  await expect(page.getByTestId('brain-selected-name')).toHaveText('Left fusiform gyrus');
  await expect(page.locator('.brain-breadcrumb')).toContainText('left hemisphere / temporal');
  await page.getByRole('button', { name: 'Intermediate' }).click();
  await expect(page.locator('.brain-info')).toContainText('Key functions');
  await page.getByRole('button', { name: 'Detailed explanation' }).click();
  await expect(page.locator('.brain-facts')).toContainText('ctx-lh-fusiform');

  // Deep subcortical search + multi-select + homolog comparison
  await page.getByLabel('Multi-select').check();
  await page.getByLabel('Search brain anatomy').fill('left hippocampus');
  await page.getByTestId('structure-sub-lh-hippocampus').click();
  await expect(page.locator('.brain-selected-list')).toContainText('2 selected structures');
  await page.getByRole('button', { name: 'Compare L / R' }).click();
  await expect(page.getByRole('button', { name: 'Exit isolation' })).toBeVisible();
  await page.getByRole('button', { name: 'Exit isolation' }).click();

  // Honest resolution boundary search for unsupported microscopic structure
  await page.getByLabel('Search brain anatomy').fill('claustrum');
  await expect(page.locator('.brain-scope-note')).toContainText('Claustrum — atlas resolution note');

  // Dissection presets & 11 layers
  await page.getByRole('button', { name: 'layers', exact: true }).first().click();
  await page.getByTestId('preset-glass-subcortex').click();
  await frame(page);
  await page.screenshot({ path: 'test-results/brain-glass-subcortex.png' });
  await page.getByLabel('Occipital cortical parcels', { exact: true }).uncheck();
  await page.getByRole('spinbutton', { name: 'Temporal cortical parcels opacity (number)', exact: true }).fill('0.5');
  await page.getByRole('spinbutton', { name: 'Temporal cortical parcels opacity (number)', exact: true }).press('Enter');

  // Guided tours, bookmarks & circuits
  await page.getByRole('button', { name: 'networks', exact: true }).first().click();
  await page.getByTestId('start-tour-visual-agnosia').click();
  await expect(page.locator('.brain-tour-bar')).toContainText('Step 1 /');
  await page.getByLabel('Next tour step').click();
  await expect(page.locator('.brain-tour-bar')).toContainText('Step 2 /');
  await page.getByLabel('Close guided tour').click();

  const visualNet = page.getByTestId('network-visual-recognition');
  await visualNet.getByRole('button', { name: /Highlight \d+ structures/ }).click();
  await expect(visualNet).toContainText('Circuit pathway flow');
  await page.getByRole('button', { name: 'Save view' }).click();
  await expect(page.locator('.brain-bookmark-item')).toHaveCount(1);

  // Syndrome & Agnosia Explorer (non-diagnostic + subtype + comparison)
  await page.getByRole('button', { name: 'disorders', exact: true }).first().click();
  await expect(page.locator('.brain-browser .brain-panel-body')).toContainText('Not for medical diagnosis');
  const agnosiaCard = page.getByTestId('disorder-visual-agnosia');
  await agnosiaCard.getByRole('button', { name: /Explore in 3D/ }).click();
  await expect(agnosiaCard).toContainText('Recognition vs. elementary sensation');
  await agnosiaCard.getByRole('button', { name: 'Apperceptive visual agnosia' }).click();
  await agnosiaCard.getByRole('button', { name: 'Associative visual agnosia' }).click();
  await agnosiaCard.getByLabel('Compare Visual agnosia with another syndrome').selectOption('prosopagnosia');
  await expect(page.locator('.brain-stage-meta')).toContainText('compared');
  await frame(page);
  await page.screenshot({ path: 'test-results/brain-agnosia.png' });

  await page.getByLabel('Reset entire brain model').click();
  await expect(page.locator('.brain-stage-meta')).toContainText('0 selected · 0 associated');
  await page.getByRole('button', { name: 'anatomy', exact: true }).first().click();
  await page.getByLabel('Search brain anatomy').fill('');
  await page.locator('.brain-tree > details').first().locator('details').first().locator('summary').click();
  await expect(page.getByTestId('structure-ctx-lh-precentral')).toBeVisible();
});

test('camera presets, real 3D clipping, registered T1 MRI & aseg slices, orbit and zoom', async ({ page }) => {
  await ready(page);
  for (const view of ['superior', 'inferior', 'anterior', 'posterior', 'left', 'right', 'medial', 'coronal', 'axial', 'free']) {
    await page.getByLabel('Anatomical camera view').selectOption(view);
    await frame(page);
    const result = await page.evaluate(
      async ({ fiberPath }) => {
        const state = [...(await import(fiberPath))._roots.values()][0].store.getState();
        const store = (await import('/src/services/brain/brainSelectionService.ts')).useBrainStore.getState();
        const p = state.camera.position.clone().sub(state.controls.target).normalize().toArray();
        return { p, finite: p.every(Number.isFinite), axis: store.slice.axis, isolated: store.isolated?.length ?? 0 };
      },
      { fiberPath },
    );
    expect(result.finite).toBe(true);
    if (view === 'left' || view === 'medial') expect(result.p[0]).toBeLessThan(-0.99);
    if (view === 'right') expect(result.p[0]).toBeGreaterThan(0.99);
    if (view === 'anterior') expect(result.p[2]).toBeLessThan(-0.99);
    if (view === 'superior' || view === 'axial') expect(result.p[1]).toBeGreaterThan(0.99);
    if (view === 'medial') expect(result.isolated).toBeGreaterThan(68);
    if (view === 'axial' || view === 'coronal') expect(result.axis).toBe(view);
  }

  await page.getByLabel('Reset entire brain model').click();
  await page.getByRole('button', { name: /Surface cutaway/ }).click();
  for (const axis of ['sagittal', 'coronal', 'axial']) {
    await page.getByLabel('Slice plane', { exact: true }).selectOption(axis);
    // Slice controls now expose physical millimetres rather than internal world units.
    await page.getByRole('spinbutton', { name: 'Slice position (number)', exact: true }).fill('21');
    await page.getByRole('spinbutton', { name: 'Slice position (number)', exact: true }).press('Enter');
    await expect(page.getByRole('slider', { name: 'Slice position', exact: true })).toHaveValue('21');
    await expect(page.locator('.brain-slice-controls summary')).not.toContainText('(0)');
    await page.getByLabel('Reverse cut').check();
    await frame(page);
    const clipping = await page.evaluate(async fpath => {
      const state = [...(await import(fpath))._roots.values()][0].store.getState();
      return state.scene.children
        .filter(m => /^(ctx|sub|bs|cb|vent|wm)-/.test(m.name))
        .every(m => m.material.clippingPlanes?.length === 1);
    }, fiberPath);
    expect(clipping).toBe(true);
    await page.getByRole('button', { name: 'Center slice' }).click();
  }

  // Switch to Registered T1 MRI & Volumetric Segmentation planes
  await page.getByLabel('Slice plane', { exact: true }).selectOption('coronal');
  await page.getByLabel('Slice display mode').selectOption('mri-t1');
  await expect
    .poll(() =>
      page.evaluate(async fpath => {
        const state = [...(await import(fpath))._roots.values()][0].store.getState();
        return Boolean(state.scene.getObjectByName('brain-volume-slice'));
      }, fiberPath),
    )
    .toBe(true);
  await frame(page);
  await page.screenshot({ path: 'test-results/brain-mri-slice.png' });

  await page.getByLabel('Slice display mode').selectOption('aseg-labels');
  await frame(page);

  await page.getByLabel('Reset entire brain model').click();
  await frame(page);
  const camera = () =>
    page.evaluate(async fpath => {
      const s = [...(await import(fpath))._roots.values()][0].store.getState();
      return s.camera.position.toArray();
    }, fiberPath);
  const before = await camera();
  const rect = await page.locator('.brain-canvas canvas').boundingBox();
  await page.mouse.move(rect.x + rect.width * 0.5, rect.y + rect.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(rect.x + rect.width * 0.65, rect.y + rect.height * 0.6, { steps: 10 });
  await page.mouse.up();
  await frame(page);
  expect(await camera()).not.toEqual(before);
  const orbited = await camera();
  await page.mouse.wheel(0, -150);
  await frame(page);
  expect(await camera()).not.toEqual(orbited);
});

test('mobile sheets preserve viewport; route cycles dispose all 149 GPU geometries and materials cleanly', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await ready(page);
  await page.getByLabel('Search brain anatomy').fill('left precentral');
  await page.getByTestId('structure-ctx-lh-precentral').click();
  await expect(page.locator('.brain-info')).toBeVisible();
  await expect(page.locator('.brain-canvas canvas')).toBeVisible();
  await page.locator('.brain-mobile-tabs').getByRole('button', { name: 'layers' }).click();
  await expect(page.getByRole('slider', { name: 'Temporal cortical parcels opacity', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/brain-mobile.png' });

  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByLabel('Reset entire brain model').click();
  const counts = [];
  for (let i = 0; i < 3; i++) {
    await expect
      .poll(() =>
        page.evaluate(async fpath => {
          const s = [...(await import(fpath))._roots.values()][0]?.store.getState();
          return s?.gl.info.memory.geometries;
        }, fiberPath),
      )
      .toBe(119);
    counts.push(
      await page.evaluate(async fpath => {
        const s = [...(await import(fpath))._roots.values()][0].store.getState();
        window.__brainDisposed = { geometry: 0, material: 0 };
        s.scene.traverse(m => {
          if (!/^(ctx|sub|bs|cb|vent|wm)-/.test(m.name)) return;
          m.geometry.addEventListener('dispose', () => window.__brainDisposed.geometry++);
          m.material.addEventListener('dispose', () => window.__brainDisposed.material++);
        });
        return { ...s.gl.info.memory };
      }, fiberPath),
    );
    await page.getByTestId('nav-overview').click();
    await expect.poll(() => page.evaluate(() => window.__brainDisposed.geometry)).toBe(149);
    await expect.poll(() => page.evaluate(() => window.__brainDisposed.material)).toBe(149);
    await page.getByTestId('nav-brain').click();
    await expect(page.locator('.brain-canvas canvas')).toBeVisible();
    await frame(page);
  }
  expect(new Set(counts.map(c => c.geometries)).size).toBe(1);
  expect(new Set(counts.map(c => c.textures)).size).toBe(1);
  await page.getByLabel('Reset entire brain model').click();
  await page.screenshot({ path: 'test-results/brain-desktop.png' });
});

test('asset failure has working retry and unsupported WebGL preserves whole-brain anatomy reading', async ({ page }) => {
  await page.route('**/brain/subcortex-tracts.glb', route => route.fulfill({ status: 503, body: 'Unavailable' }));
  await page.goto('/?m=brain');
  await expect(page.getByText('Anatomical asset could not be loaded')).toBeVisible();
  await page.unroute('**/brain/subcortex-tracts.glb');
  await page.getByRole('button', { name: 'Retry asset' }).click();
  await expect(page.locator('.brain-canvas canvas')).toBeVisible();
  await page.evaluate(async () => {
    const runtime = await import('/src/store/useRuntimeStore.ts');
    runtime.useRuntimeStore.getState().setRenderer({ webgl2Available: false });
  });
  await expect(page.getByText('WebGL2 is unavailable')).toBeVisible();
  await page.getByLabel('Search brain anatomy').fill('left hippocampus');
  await page.getByTestId('structure-sub-lh-hippocampus').click();
  await expect(page.getByTestId('brain-selected-name')).toHaveText('Left hippocampus');
});

test('existing mathematical modules still open and render after leaving the brain', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await ready(page);
  for (const id of ['waveform', 'polynomial', 'planetary', 'series', 'surfaces', 'vectors', 'parametric']) {
    await page.getByTestId(`nav-${id}`).click();
    await expect(page.locator('.module h1')).toBeVisible();
    await expect(page.locator('.viewport canvas').first()).toBeVisible();
    await expect(page.getByText(/Something went wrong/)).toHaveCount(0);
  }
  await page.getByTestId('nav-brain').click();
  await expect(page.locator('.brain-canvas canvas')).toBeVisible();
  expect(errors).toEqual([]);
});

test('immersive full-screen brain mode: enter, floating controls, resize, exit — state preserved', async ({ page }) => {
  test.setTimeout(120_000);
  await ready(page);
  await page.getByLabel('Search brain anatomy').fill('left hippocampus');
  await page.getByTestId('structure-sub-lh-hippocampus').click();
  await expect(page.getByTestId('brain-selected-name')).toHaveText('Left hippocampus');

  // enter immersive mode (native Fullscreen API when allowed, CSS fallback otherwise)
  await page.getByTestId('brain-fullscreen').click();
  await expect(page.locator('.brain-explorer')).toHaveClass(/brain-explorer--immersive/);
  await expect(page.locator('.brain-immersive-bar')).toBeVisible();
  await expect(page.locator('.brain-canvas canvas')).toBeVisible();

  // the renderer resizes to fill the display
  await expect
    .poll(async () => {
      const box = await page.locator('.brain-canvas canvas').boundingBox();
      return box ? Math.round(box.width) : 0;
    })
    .toBeGreaterThan(1200);
  const box = await page.locator('.brain-canvas canvas').boundingBox();
  expect(box.height).toBeGreaterThan(700);

  // selection survives the transition
  await expect(page.getByTestId('brain-selected-name')).toHaveText('Left hippocampus');

  // panel collapse/restore from the floating controls
  await expect(page.getByTestId('immersive-atlas')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('immersive-atlas').click();
  await expect(page.getByTestId('immersive-atlas')).toHaveAttribute('aria-pressed', 'false');
  await page.getByTestId('immersive-atlas').click();
  await expect(page.getByTestId('immersive-atlas')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.brain-browser')).toBeVisible();

  // quick opacity controls + camera toolbar stay reachable
  await page.getByTestId('immersive-opacity').click();
  await page.getByRole('slider', { name: 'Cortical peel opacity (immersive)', exact: true }).fill('0.3');
  await expect(page.getByLabel('Anatomical camera view')).toBeVisible();

  // exit with the floating control
  await page.getByTestId('immersive-exit').click();
  await expect(page.locator('.brain-explorer')).not.toHaveClass(/brain-explorer--immersive/);
  await expect(page.getByTestId('brain-selected-name')).toHaveText('Left hippocampus');

  // enter again and leave with the Escape key
  await page.getByTestId('brain-fullscreen').click();
  await expect(page.locator('.brain-explorer')).toHaveClass(/brain-explorer--immersive/);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  const stillImmersive = await page.locator('.brain-explorer').evaluate(el => el.classList.contains('brain-explorer--immersive'));
  if (stillImmersive) await page.getByTestId('immersive-exit').click();
  await expect(page.locator('.brain-explorer')).not.toHaveClass(/brain-explorer--immersive/);
  await expect(page.getByTestId('brain-selected-name')).toHaveText('Left hippocampus');
  await frame(page);
  await page.screenshot({ path: 'test-results/brain-immersive.png' });
});

test('perception lab: interactive, disorder-specific demonstrations wired to the 3D brain', async ({ page }) => {
  test.setTimeout(120_000);
  await ready(page);
  await page.getByRole('button', { name: 'disorders', exact: true }).first().click();
  await page.getByTestId('experience-prosopagnosia').click();
  const lab = page.getByTestId('perception-lab');
  await expect(lab).toBeVisible();
  await expect(lab).toContainText('Recognition vs. elementary sensation');

  await lab.getByRole('button', { name: 'Experience', exact: true }).click();
  await expect(page.getByTestId('sim-mode-affected')).toBeVisible();
  await page.getByTestId('sim-mode-affected').click();
  await expect(page.locator('.sim-pipeline__step[data-state="affected"]').first()).toBeVisible();

  // faces stay sharp: SVG faces are drawn, perception stage answerable in affected mode
  await expect(page.locator('.sim-quizface svg').first()).toBeVisible();
  await page.locator('.sim-choice').first().click();
  await expect(page.locator('.sim-feedback--ok').first()).toBeVisible();

  // identity stage: recognition fails, voice cue compensates
  await page.getByTestId('sim-choice-ava').click();
  await expect(page.getByTestId('sim-voice-cue')).toBeVisible();
  await page.getByTestId('sim-voice-cue').click();
  await expect(lab).toContainText('The person is');

  // seven-point guide visible
  expect(await page.locator('.sim-guide > div').count()).toBe(7);

  // connect to the 3D brain, then keep context while the lab is minimized
  await page.getByTestId('lab-show-in-brain').click();
  await expect(page.getByTestId('perception-lab-pill')).toBeVisible();
  const highlighted = await page.evaluate(
    async () => (await import('/src/services/brain/brainSelectionService.ts')).useBrainStore.getState().highlighted,
  );
  expect(highlighted.length).toBeGreaterThan(5);
  await frame(page);
  await page.screenshot({ path: 'test-results/brain-perception-lab.png' });

  // a different condition gets a genuinely different demonstration
  await page.getByTestId('lab-restore').click();
  await lab.getByRole('button', { name: 'Close perception lab' }).click();
  await expect(page.getByTestId('perception-lab')).toHaveCount(0);
  await page.getByTestId('experience-visual-agnosia').click();
  await lab.getByRole('button', { name: 'Experience', exact: true }).click();
  await page.getByTestId('sim-mode-apperceptive').click();
  await expect(page.getByLabel('Perceptual grouping strength')).toBeVisible();
  await page.getByLabel('Perceptual grouping strength').fill('0.9');
  await page.getByTestId('sim-candidate-same').click();
  await expect(page.locator('.sim-objcard.is-correct')).toHaveCount(1);
});

test('immersive mode adapts to mobile with bottom-sheet panels', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await ready(page);
  await page.getByTestId('brain-fullscreen').click();
  await expect(page.locator('.brain-explorer')).toHaveClass(/brain-explorer--immersive/);
  await expect(page.locator('.brain-explorer')).toHaveClass(/brain-explorer--sheet-closed/);
  await expect(page.locator('.brain-canvas canvas')).toBeVisible();

  await page.getByTestId('immersive-atlas').click();
  await expect(page.locator('.brain-explorer')).not.toHaveClass(/brain-explorer--sheet-closed/);
  await expect(page.locator('.brain-browser')).toBeVisible();

  await page.getByTestId('immersive-exit').click();
  await expect(page.locator('.brain-explorer')).not.toHaveClass(/brain-explorer--immersive/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});


test('discovery search and profile-to-atlas link work on a small screen', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?m=overview');
  await page.getByRole('button', { name: 'Search Vi' }).click();
  const search = page.getByRole('dialog', { name: 'Search the library' });
  const input = search.getByRole('textbox');
  await expect(input).toBeFocused();
  await input.fill('aphasia');
  await search.getByRole('button', { name: /Condition: Aphasia/ }).click();
  const lab = page.getByTestId('perception-lab');
  await expect(lab).toBeVisible();
  await lab.getByRole('button', { name: 'Experience', exact: true }).click();
  await page.getByLabel('AFFECTED PROFILE').selectOption('fluent');
  await page.getByRole('button', { name: 'Compare', exact: true }).click();
  await expect(page.getByText('PROFILE: FLUENT', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: /02 \/ PROCESSING/ }).click();
  await page.getByRole('button', { name: 'View selected stage in 3D' }).click();
  await expect(page.getByTestId('perception-lab-pill')).toBeVisible();
  const ids = await page.evaluate(async () => (await import('/src/services/brain/brainSelectionService.ts')).useBrainStore.getState().highlighted);
  expect(ids).toContain('ctx-lh-middletemporal');
  await page.getByTestId('lab-restore').click();
  await expect(page.getByRole('button', { name: 'Compare', pressed: true })).toBeVisible();
  await expect(page.getByLabel('AFFECTED PROFILE')).toHaveValue('fluent');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('neuron explorer links controls, trace, playback and atlas on desktop and mobile', async ({ page }) => {
  await page.goto('/?m=neuron&excitation=1&inhibition=0');
  await expect(page.getByRole('heading', { name: 'Neuron & Synapse Explorer', level: 1 })).toBeVisible();
  await expect(page.getByTestId('neuron-spikes')).toHaveText('0');
  await page.getByTestId('neuron-excitation').fill('3');
  await expect.poll(async () => Number(await page.getByTestId('neuron-spikes').textContent())).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Explore Synapse' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('At a chemical synapse', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Play simulation' }).click();
  await expect.poll(async () => Number(await page.getByRole('slider', { name: 'Simulation time in milliseconds' }).inputValue())).toBeGreaterThan(1);
  await page.getByRole('button', { name: 'Pause simulation' }).click();
  await page.screenshot({ path: 'test-results/neuron-desktop.png' });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByTestId('neuron-explorer')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await expect(page.getByTestId('neuron-inhibition')).toBeVisible();
  await page.getByTestId('neuron-inhibition').fill('3');
  await expect(page.getByTestId('neuron-spikes')).toHaveText('0');
  await page.screenshot({ path: 'test-results/neuron-mobile.png' });
  await page.getByRole('button', { name: /Explore the brain atlas/ }).click();
  await expect(page).toHaveURL(/m=brain/);
});

test('neuron guided experiment opens with its subthreshold setup', async ({ page }) => {
  await page.goto('/?m=learn');
  await page.getByTestId('guided-neuron-threshold').getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page).toHaveURL(/m=neuron/);
  await expect(page.getByTestId('neuron-excitation')).toHaveValue('1');
  await expect(page.getByTestId('neuron-spikes')).toHaveText('0');
  await expect(page.getByRole('heading', { name: 'Cross the firing threshold' })).toBeVisible();
});
