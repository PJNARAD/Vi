import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const modules = ['overview', 'learn', 'settings', 'waveform', 'polynomial', 'planetary', 'series', 'surfaces', 'vectors', 'parametric', 'neuron', 'brain'];

test('appearance options persist, remove patterns, and keep every route usable on desktop and mobile', async ({ page }) => {
  await page.goto('/?m=settings');
  await page.getByLabel('Background appearance').selectOption('white');
  await expect(page.locator('html')).toHaveAttribute('data-appearance', 'white');
  await expect(page.getByRole('radio', { name: 'Pure white' })).toHaveAttribute('aria-checked', 'true');
  await page.reload();
  await expect(page.getByLabel('Background appearance')).toHaveValue('white');
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const module of modules) {
      await page.goto(`/?m=${module}`);
      await expect(page.locator('main h1').first()).toBeVisible();
      expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(255, 255, 255)');
      expect(await page.evaluate(() => getComputedStyle(document.body).backgroundImage)).toBe('none, none');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const bounds = await page.getByLabel('Background appearance').boundingBox();
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);
      if (width === 390) expect(bounds.height).toBeGreaterThanOrEqual(44);
      const audit = await new AxeBuilder({ page }).withRules(['color-contrast', 'target-size']).analyze();
      expect(audit.violations, `${module} at ${width}px`).toEqual([]);
    }
  }
  for (const appearance of ['dark', 'dotted']) {
    await page.getByLabel('Background appearance').selectOption(appearance);
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundImage.includes('radial-gradient'))).toBe(appearance === 'dotted');
  }
});

test('shortcut guide is discoverable, keyboard accessible, and does not change a scene behind it', async ({ page }) => {
  await page.goto('/?m=waveform');
  const opener = page.getByRole('button', { name: 'Keyboard shortcuts' });
  await opener.click();
  const modal = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
  await expect(modal).toBeVisible();
  const close = page.getByRole('button', { name: 'Close keyboard shortcuts' });
  await expect(close).toBeFocused();
  await page.keyboard.press('Tab'); await expect(close).toBeFocused();
  await page.keyboard.press('Escape'); await expect(modal).not.toBeVisible(); await expect(opener).toBeFocused();
  await page.keyboard.press('?'); await expect(modal).toBeVisible();
});

test('brain download has honest progress and a retry path for network failures', async ({ page }) => {
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route('**/brain/*.glb', async route => { await gate; await route.fulfill({ status: 503, body: 'Unavailable' }); });
  await page.goto('/?m=brain');
  await expect(page.getByRole('heading', { name: 'Loading Brain Anatomy' })).toBeVisible();
  await expect(page.getByRole('progressbar', { name: 'Anatomy download' })).not.toHaveAttribute('value');
  await expect(page.getByText('0.0 MB received', { exact: false })).toBeVisible();
  release();
  await expect(page.getByRole('heading', { name: 'Anatomical asset could not be loaded' })).toBeVisible();
  await page.unroute('**/brain/*.glb');
  await page.getByRole('button', { name: 'Retry asset' }).click();
  await expect(page.locator('.brain-canvas canvas')).toBeVisible();
});

test('mobile sliders have 44px hit areas and formatted values support direct entry', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?m=surfaces');
  const numeric = page.getByRole('spinbutton', { name: 'Resolution (number)' });
  await numeric.fill('100'); await numeric.press('Enter');
  await expect(numeric).toHaveValue('100');
  for (const input of [numeric, page.getByRole('slider', { name: 'Resolution', exact: true })]) {
    expect((await input.boundingBox()).height).toBeGreaterThanOrEqual(44);
  }
  await numeric.fill('104'); await numeric.press('Escape'); await expect(numeric).toHaveValue('100');
});

const mathExplorers = ['waveform', 'polynomial', 'planetary', 'series', 'surfaces', 'vectors', 'parametric'];
const tabletSizes = [
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1180, height: 820 },
];
async function noOverlap(a, b) {
  const x = await a.boundingBox(), y = await b.boundingBox();
  expect(x).not.toBeNull(); expect(y).not.toBeNull();
  expect(x.x + x.width <= y.x + 1 || y.x + y.width <= x.x + 1 ||
    x.y + x.height <= y.y + 1 || y.y + y.height <= x.y + 1).toBe(true);
}
async function insideScreen(locator, size) {
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(size.width + 1);
  expect(box.y + box.height).toBeLessThanOrEqual(size.height + 1);
}
for (const module of mathExplorers) {
  test(`${module}: tablet controls and details do not cover the visualization after rotation`, async ({ page }) => {
    await page.setViewportSize(tabletSizes[0]);
    await page.goto(`/?m=${module}`);
    await expect(page.locator('.module .viewport canvas').first()).toBeVisible();
    for (const size of tabletSizes) {
      await page.setViewportSize(size);
      const stage = page.locator('.module__stage');
      await insideScreen(stage, size);
      if (size.width < 900) {
        await noOverlap(stage, page.locator('.module__sheet'));
        await page.getByRole('tab', { name: 'Data', exact: true }).click();
        await noOverlap(stage, page.locator('.module__sheet'));
      } else {
        await expect(page.locator('.module--tablet')).toBeVisible();
        const show = page.getByRole('button', { name: 'Show details panel', exact: true });
        if (await show.count()) await show.click();
        await noOverlap(stage, page.getByLabel('Measurements and explanations', { exact: true }));
        await noOverlap(page.locator('.stage__viewports').first(), page.locator('.module__stage > .toolbar'));
        await page.getByRole('button', { name: 'Hide details panel', exact: true }).click();
        await noOverlap(stage, page.locator('.panel--left'));
        expect((await stage.boundingBox()).width).toBeGreaterThan(500);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  });
}

test('search, shortcuts and navigation remain inside tablet and short landscape screens', async ({ page }) => {
  await page.goto('/?m=waveform');
  for (const size of [...tabletSizes, { width: 1024, height: 600 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(size);
    await page.getByRole('button', { name: 'Keyboard shortcuts', exact: true }).click();
    const shortcuts = page.getByRole('dialog', { name: 'Keyboard shortcuts', exact: true });
    await insideScreen(shortcuts, size);
    await page.getByRole('button', { name: 'Close keyboard shortcuts' }).click();
    await page.getByRole('button', { name: 'Search Vi', exact: true }).click();
    const search = page.getByRole('dialog', { name: 'Search the library' });
    await search.getByRole('textbox').fill('brain');
    await expect(search.getByRole('list')).toBeVisible();
    await insideScreen(search, size);
    await insideScreen(search.getByRole('button', { name: 'Close search' }), size);
    await page.getByRole('button', { name: 'Close search' }).click();
    if (size.width < 900) {
      await page.getByRole('button', { name: 'Open navigation' }).click();
      await insideScreen(page.getByRole('dialog', { name: 'Navigation', exact: true }), size);
      await page.getByRole('button', { name: 'Close navigation' }).click();
    }
  }
});

test('brain tablet panels, immersive opacity popup and perception lab remain usable in both orientations', async ({ page }) => {
  await page.setViewportSize(tabletSizes[0]);
  await page.goto('/?m=brain');
  await expect(page.locator('.brain-canvas canvas')).toBeVisible();
  for (const size of tabletSizes) {
    await page.setViewportSize(size);
    await page.locator('.brain-mobile-tabs').getByRole('button', { name: 'anatomy', exact: true }).click();
    await noOverlap(page.locator('.brain-stage'), page.locator('.brain-browser'));
    await page.locator('.brain-mobile-tabs').getByRole('button', { name: 'details', exact: true }).click();
    await noOverlap(page.locator('.brain-stage'), page.locator('.brain-info'));
    await page.getByTestId('brain-fullscreen').click();
    await page.getByTestId('immersive-opacity').click();
    const opacity = page.getByRole('dialog', { name: 'Opacity controls', exact: true });
    await insideScreen(opacity, size);
    // A bounding box alone does not detect a popup clipped by its parent's overflow.
    await opacity.getByLabel('Pathway signal pulses', { exact: true }).uncheck();
    await opacity.getByRole('button', { name: 'Restore all layers' }).click();
    await page.getByTestId('immersive-opacity').click();
    await page.getByTestId('immersive-atlas').click();
    await expect(page.locator('.brain-browser')).toBeVisible();
    if (size.width >= 900) await noOverlap(page.locator('.brain-stage'), page.locator('.brain-browser'));
    await page.getByTestId('immersive-exit').click();
    await page.evaluate(async () => {
      const { usePerceptionLabStore } = await import('/src/components/brain/simulations/labStore.ts');
      usePerceptionLabStore.getState().open('visual-agnosia');
    });
    const lab = page.getByTestId('perception-lab');
    await insideScreen(lab, size);
    await lab.getByRole('button', { name: 'Experience', exact: true }).click();
    await insideScreen(lab, size);
    await lab.getByRole('button', { name: 'Close perception lab' }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test('neuron controls and diagram remain separate when a tablet rotates', async ({ page }) => {
  await page.goto('/?m=neuron');
  await expect(page.locator('.neuron-layout')).toBeVisible();
  for (const size of tabletSizes) {
    await page.setViewportSize(size);
    await noOverlap(page.locator('.neuron-stage'), page.locator('.neuron-sidebar'));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});
