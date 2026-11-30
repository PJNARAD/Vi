import { test, expect } from '@playwright/test';

const storePath = '/src/services/brain/brainSelectionService.ts';
const fiberPath = '/node_modules/.vite/deps/@react-three_fiber.js';
async function ready(page) {
  await page.goto('/?m=brain');
  await expect(page.locator('.brain-canvas canvas')).toBeVisible();
  await page.evaluate(async () => {
    const { useSettingsStore } = await import('/src/store/useSettingsStore.ts');
    useSettingsStore.getState().set({ motion: 'reduce', quality: 'low', rendererPreference: 'webgl' });
  });
  await expect.poll(() => page.evaluate(async path => {
    const f = await import(path); const root = [...f._roots.values()][0];
    return root?.store.getState().scene.children.filter(c => c.name.startsWith('ctx-')).length;
  }, fiberPath)).toBe(68);
}
async function frame(page) { await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); }

test('every actual parcel can be hovered, clicked, highlighted, faded and hidden', async ({ page }) => {
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await ready(page);
  const parcels = await page.evaluate(async () => (await import('/src/data/brain/structures.ts')).structures.map(s => ({ id: s.id, name: s.name })));
  for (const parcel of parcels) {
    await page.evaluate(async ({ path, id }) => {
      const { useBrainStore: store } = await import(path);
      store.getState().resetBrainView(); store.getState().isolateStructures([id]); store.getState().focusStructure(id);
    }, { path: storePath, id: parcel.id });
    await frame(page);
    // Project real triangle centroids, then raycast to ensure an actual hit before pointer input.
    const pixel = await page.evaluate(async ({ fiberPath, id }) => {
      const f = await import(fiberPath), t = await import('/node_modules/.vite/deps/three.js');
      const state = [...f._roots.values()][0].store.getState();
      const mesh = state.scene.getObjectByName(id), pos = mesh.geometry.attributes.position, indices = mesh.geometry.index;
      const rect = state.gl.domElement.getBoundingClientRect();
      state.scene.updateMatrixWorld(true); state.camera.updateMatrixWorld(true);
      for (let k = 0; k < indices.count; k += 9) {
        const p = new t.Vector3();
        for (let j = 0; j < 3; j++) p.add(new t.Vector3().fromBufferAttribute(pos, indices.getX(k+j)));
        p.divideScalar(3).project(state.camera);
        if (Math.abs(p.x) > .9 || Math.abs(p.y) > .8) continue;
        const ray = new t.Raycaster(); ray.setFromCamera(new t.Vector2(p.x, p.y), state.camera);
        if (ray.intersectObject(mesh).length) return { x: rect.x+(p.x+1)*rect.width/2, y: rect.y+(1-p.y)*rect.height/2 };
      }
      throw new Error(`No projected geometry for ${id}`);
    }, { fiberPath, id: parcel.id });
    await page.mouse.move(pixel.x, pixel.y);
    await expect(page.locator('.brain-hover')).toHaveText(parcel.name);
    await page.mouse.click(pixel.x, pixel.y);
    await expect(page.getByTestId('brain-selected-name')).toHaveText(parcel.name);
    const result = await page.evaluate(async ({ path, fiberPath, id }) => {
      const store = (await import(path)).useBrainStore;
      const f = await import(fiberPath), root = [...f._roots.values()][0].store.getState();
      const mesh = root.scene.getObjectByName(id);
      const selectedColor = mesh.material.color.getHexString();
      store.getState().setStructureOpacity(id, 0.4);
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const opacity = mesh.material.opacity;
      store.getState().setVisible(id, false);
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      return { selectedColor, opacity, hidden: !mesh.visible };
    }, { path: storePath, fiberPath, id: parcel.id });
    expect(result).toEqual({ selectedColor: 'ffd166', opacity: 0.4, hidden: true });
  }
  expect(errors).toEqual([]);
});

test('UI search, hierarchy, multi-selection, comparison, layers, systems and reset', async ({ page }) => {
  await ready(page);
  await page.getByLabel('Search brain anatomy').fill('left fusiform');
  await page.getByTestId('structure-ctx-lh-fusiform').click();
  await expect(page.getByTestId('brain-selected-name')).toHaveText('Left fusiform gyrus');
  await expect(page.locator('.brain-breadcrumb')).toContainText('left hemisphere / temporal');
  await page.getByRole('button', { name: 'Detailed explanation' }).click();
  await expect(page.locator('.brain-facts')).toContainText('ctx-lh-fusiform');
  await page.getByLabel('Multi-select').check();
  await page.getByLabel('Search brain anatomy').fill('right fusiform');
  await page.getByTestId('structure-ctx-rh-fusiform').click();
  await expect(page.locator('.brain-selected-list')).toContainText('2 selected structures');
  await page.getByRole('button', { name: 'Compare L / R' }).click();
  await expect(page.getByRole('button', { name: 'Exit isolation' })).toBeVisible();
  await page.getByRole('button', { name: 'Exit isolation' }).click();
  await page.getByLabel('Fade surrounding cortex').check();
  await page.getByRole('button', { name: 'layers', exact: true }).first().click();
  await page.getByLabel('Occipital cortical parcels', { exact: true }).uncheck();
  await page.getByLabel('Temporal cortical parcels opacity').fill('0.5');
  await page.getByRole('button', { name: 'networks', exact: true }).first().click();
  await page.getByRole('button', { name: 'Highlight 10 parcels', exact: true }).first().click();
  await expect(page.locator('.brain-stage-meta')).toContainText('10 associated');
  await expect(page.locator('.brain-network.is-active')).toContainText('Not a complete pathway');
  await page.getByLabel('Reset entire brain model').click();
  await expect(page.locator('.brain-stage-meta')).toContainText('0 selected · 0 associated');
  await page.getByRole('button', { name: 'anatomy', exact: true }).first().click();
  await page.getByLabel('Search brain anatomy').fill('');
  await page.locator('.brain-tree > details').first().locator('details').first().locator('summary').click();
  await expect(page.getByTestId('structure-ctx-lh-precentral')).toBeVisible();
});

test('camera presets, real clipping, triangle intersections, orbit and zoom', async ({ page }) => {
  await ready(page);
  for (const view of ['superior', 'inferior', 'anterior', 'posterior', 'left', 'right', 'medial', 'coronal', 'axial', 'free']) {
    await page.getByLabel('Anatomical camera view').selectOption(view);
    await frame(page);
    const result = await page.evaluate(async ({ fiberPath, view }) => {
      const state = [...(await import(fiberPath))._roots.values()][0].store.getState();
      const store = (await import('/src/services/brain/brainSelectionService.ts')).useBrainStore.getState();
      const p = state.camera.position.clone().sub(state.controls.target).normalize().toArray();
      return { p, finite: p.every(Number.isFinite), axis: store.slice.axis, isolated: store.isolated?.length ?? 0 };
    }, { fiberPath, view });
    expect(result.finite).toBe(true);
    if (view === 'left' || view === 'medial') expect(result.p[0]).toBeLessThan(-.99);
    if (view === 'right') expect(result.p[0]).toBeGreaterThan(.99);
    if (view === 'anterior') expect(result.p[2]).toBeLessThan(-.99);
    if (view === 'superior' || view === 'axial') expect(result.p[1]).toBeGreaterThan(.99);
    if (view === 'medial') expect(result.isolated).toBe(34);
    if (view === 'axial' || view === 'coronal') expect(result.axis).toBe(view);
  }
  await page.getByLabel('Reset entire brain model').click();
  await page.getByRole('button', { name: /Surface cutaway/ }).click();
  for (const axis of ['sagittal', 'coronal', 'axial']) {
    await page.getByLabel('Slice plane', { exact: true }).selectOption(axis);
    await page.getByLabel('Slice position', { exact: true }).fill('0.5');
    await expect(page.locator('.brain-slice-controls output')).toContainText('30 mm');
    await expect(page.locator('.brain-slice-controls summary')).not.toContainText('(0)');
    await page.getByLabel('Reverse cut').check();
    await frame(page);
    const clipping = await page.evaluate(async fpath => {
      const state = [...(await import(fpath))._roots.values()][0].store.getState();
      return state.scene.children.filter(m => m.name.startsWith('ctx-')).every(m => m.material.clippingPlanes?.length === 1);
    }, fiberPath);
    expect(clipping).toBe(true);
    await page.getByRole('button', { name: 'Center slice' }).click();
  }
  await page.getByLabel('Reset entire brain model').click();
  await frame(page);
  const camera = () => page.evaluate(async fpath => {
    const s = [...(await import(fpath))._roots.values()][0].store.getState();
    return s.camera.position.toArray();
  }, fiberPath);
  const before = await camera();
  const rect = await page.locator('.brain-canvas canvas').boundingBox();
  await page.mouse.move(rect.x+rect.width*.5, rect.y+rect.height*.5);
  await page.mouse.down(); await page.mouse.move(rect.x+rect.width*.65, rect.y+rect.height*.6, { steps: 10 }); await page.mouse.up();
  await frame(page);
  expect(await camera()).not.toEqual(before);
  const orbited = await camera(); await page.mouse.wheel(0, -150); await frame(page);
  expect(await camera()).not.toEqual(orbited);
});

test('mobile sheets preserve viewport; route cycles dispose actual GPU resources', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await ready(page);
  await page.getByLabel('Search brain anatomy').fill('left precentral');
  await page.getByTestId('structure-ctx-lh-precentral').click();
  await expect(page.locator('.brain-info')).toBeVisible();
  await expect(page.locator('.brain-canvas canvas')).toBeVisible();
  await page.locator('.brain-mobile-tabs').getByRole('button', { name: 'layers' }).click();
  await expect(page.getByLabel('Temporal cortical parcels opacity')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/brain-mobile.png' });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByLabel('Reset entire brain model').click();
  const counts = [];
  for (let i = 0; i < 3; i++) {
    // Wait for GPU upload, not just Canvas mount: the HUD has its own render pass.
    await expect.poll(() => page.evaluate(async fpath => {
      const s = [...(await import(fpath))._roots.values()][0]?.store.getState();
      return s?.gl.info.memory.geometries;
    }, fiberPath)).toBe(69);
    counts.push(await page.evaluate(async fpath => {
      const s = [...(await import(fpath))._roots.values()][0].store.getState();
      window.__brainDisposed = { geometry: 0, material: 0, texture: 0 };
      s.scene.traverse(m => {
        if (!m.name.startsWith('ctx-')) return;
        m.geometry.addEventListener('dispose', () => window.__brainDisposed.geometry++);
        m.material.addEventListener('dispose', () => window.__brainDisposed.material++);
      });
      return { ...s.gl.info.memory };
    }, fiberPath));
    await page.getByTestId('nav-overview').click();
    await expect.poll(() => page.evaluate(() => window.__brainDisposed.geometry)).toBe(68);
    await expect.poll(() => page.evaluate(() => window.__brainDisposed.material)).toBe(68);
    await page.getByTestId('nav-brain').click();
    await expect(page.locator('.brain-canvas canvas')).toBeVisible(); await frame(page);
  }
  expect(new Set(counts.map(c => c.geometries)).size).toBe(1);
  expect(new Set(counts.map(c => c.textures)).size).toBe(1);
  await page.getByLabel('Reset entire brain model').click();
  await page.screenshot({ path: 'test-results/brain-desktop.png' });
});

test('asset failure has working retry and unsupported WebGL preserves anatomy reading', async ({ page }) => {
  await page.route('**/brain/cortex-dk.glb', route => route.fulfill({ status: 503, body: 'Unavailable' }));
  await page.goto('/?m=brain');
  await expect(page.getByText('Anatomical asset could not be loaded')).toBeVisible();
  await page.unroute('**/brain/cortex-dk.glb');
  await page.getByRole('button', { name: 'Retry asset' }).click();
  await expect(page.locator('.brain-canvas canvas')).toBeVisible();
  await page.evaluate(async () => {
    const runtime = await import('/src/store/useRuntimeStore.ts');
    runtime.useRuntimeStore.getState().setRenderer({ webgl2Available: false });
  });
  await expect(page.getByText('WebGL2 is unavailable')).toBeVisible();
  await page.getByLabel('Search brain anatomy').fill('left fusiform');
  await page.getByTestId('structure-ctx-lh-fusiform').click();
  await expect(page.getByTestId('brain-selected-name')).toHaveText('Left fusiform gyrus');
});

test('existing mathematical modules still open and render after leaving the brain', async ({ page }) => {
  const errors = []; page.on('pageerror', e => errors.push(e.message));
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
