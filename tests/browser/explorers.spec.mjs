import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const math = ['waveform', 'polynomial', 'planetary', 'series', 'surfaces', 'vectors', 'parametric'];
const sizes = [{ width: 1440, height: 1000 }, { width: 1024, height: 768 }, { width: 768, height: 1024 }, { width: 390, height: 844 }];
async function disjoint(a, b) {
  const x = await a.boundingBox(), y = await b.boundingBox();
  expect(x && y).toBeTruthy();
  expect(x.x + x.width <= y.x + 1 || y.x + y.width <= x.x + 1 || x.y + x.height <= y.y + 1 || y.y + y.height <= x.y + 1).toBe(true);
}
async function openTool(shell, name) {
  const tool = shell.locator(':scope > .explorer-scene > .explorer-dock').getByRole('button', { name, exact: true });
  if (await tool.getAttribute('aria-expanded') !== 'true') await tool.click();
}
async function checkPanel(shell, name) {
  await openTool(shell, name);
  const panel = shell.locator(':scope > .explorer-panel:not([hidden])');
  await expect(panel).toHaveCount(1);
  await expect(panel).toHaveAttribute('aria-label', name);
  await disjoint(shell.locator(':scope > .explorer-scene'), panel);
}
for (const module of [...math, 'brain', 'neuron', 'telecom&device=landline']) {
  test(`${module}: model-first defaults, exclusive panels and responsive rotation`, async ({ page }) => {
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(`/?m=${module}`);
    const shell = page.locator('.explorer-shell').first();
    await expect(shell).toBeVisible();
    await expect(shell).toHaveAttribute('data-panel-open', 'false');
    await expect(shell.locator('.explorer-panel:visible')).toHaveCount(0);
    const view = shell.locator(':scope > .explorer-scene');
    const canvas = shell.locator('canvas').first();
    if (module !== 'neuron') await expect(canvas).toBeVisible();
    const canvasHandle = module !== 'neuron' ? await canvas.elementHandle() : null;
    const buttons = shell.locator(':scope > .explorer-scene > .explorer-dock button[aria-expanded]');
    const names = await buttons.evaluateAll(els => els.map(el => el.getAttribute('aria-label')));
    for (const size of sizes) {
      await page.setViewportSize(size);
      const box = await view.boundingBox();
      expect(box.width).toBeGreaterThan(200);
      for (const name of names) await checkPanel(shell, name);
      await shell.locator('.explorer-panel:not([hidden])').getByRole('button', { name: /^Close / }).click();
      await expect(shell).toHaveAttribute('data-panel-open', 'false');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    if (canvasHandle) expect(await canvasHandle.evaluate(el => el.isConnected)).toBe(true);
    expect(errors).toEqual([]);
  });
}

test('math settings survive hidden panels; fullscreen retains parameters and hides site chrome', async ({ page }) => {
  await page.goto('/?m=waveform');
  const shell = page.locator('.explorer-shell');
  await openTool(shell, 'Controls');
  await page.getByTestId('slider-A').fill('2');
  await checkPanel(shell, 'Measurements');
  await checkPanel(shell, 'Controls');
  await expect(page.getByTestId('slider-A')).toHaveValue('2');
  await page.getByRole('button', { name: 'Close Controls', exact: true }).click();
  await page.getByRole('button', { name: 'Enter full screen', exact: true }).click();
  await expect(page.locator('.math-explorer')).toHaveClass(/lens-immersive/);
  await expect(page.locator('.sidebar')).toBeHidden();
  await expect(page.locator('.topbar')).toBeHidden();
  await openTool(shell, 'View');
  await page.getByTestId('preset-xy').click();
  await page.keyboard.press('Escape');
  await expect(shell).toHaveAttribute('data-panel-open', 'false');
  await page.getByRole('button', { name: 'Exit full screen', exact: true }).click();
  await openTool(shell, 'Controls');
  await expect(page.getByTestId('slider-A')).toHaveValue('2');
});

test('PCB is minimal, accessible, keyboard dismissible and restores the original model camera', async ({ page }) => {
  await page.goto('/?m=telecom&device=landline');
  const outer = page.locator('.explorer-shell').first();
  await expect(outer.locator('canvas')).toBeVisible();
  const opener = page.getByRole('button', { name: 'Inspect landline PCB', exact: true });
  await opener.click();
  const modal = page.getByRole('dialog', { name: 'Inside the printed circuit board' });
  const shell = modal.locator('.explorer-shell');
  await expect(shell).toHaveAttribute('data-panel-open', 'false');
  await expect(page.locator('canvas')).toHaveCount(1);
  await expect(modal.getByRole('button', { name: 'Close PCB inspection' })).toBeFocused();
  await checkPanel(shell, 'PCB parts');
  await modal.getByLabel('Search PCB components').fill('bias resistor');
  await modal.getByRole('navigation', { name: 'PCB components' }).getByRole('button').click();
  await expect(shell.locator('.explorer-panel:not([hidden])')).toHaveAttribute('aria-label', 'Component details');
  await expect(modal.getByTestId('telecom-selected')).toHaveText('Microphone bias resistor');
  await checkPanel(shell, 'Board view');
  await modal.getByLabel('PCB camera view').selectOption('top');
  await modal.getByLabel('Labels', { exact: true }).check();
  await checkPanel(shell, 'PCB parts');
  await expect(modal.getByLabel('Search PCB components')).toHaveValue('bias resistor');
  await page.keyboard.press('Escape');
  await expect(modal).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(modal).toHaveCount(0);
  await expect(opener).toBeFocused();
  await expect(outer.locator('canvas')).toBeVisible();
});

test('perception opens on the pathway, preserves exercise state through minimization, and all sections are available', async ({ page }) => {
  await page.goto('/?m=brain');
  await page.evaluate(async () => (await import('/src/components/brain/simulations/labStore.ts')).usePerceptionLabStore.getState().open('visual-agnosia'));
  const lab = page.getByTestId('perception-lab');
  const shell = lab.locator('.explorer-shell');
  await expect(shell).toHaveAttribute('data-panel-open', 'false');
  await expect(lab.locator('.hv--model')).toBeVisible();
  await lab.getByRole('button', { name: 'Compare', exact: true }).click();
  for (const size of sizes) {
    await page.setViewportSize(size);
    for (const name of ['Pathway', 'Overview', 'Exercise', 'Anatomy', 'Networks', 'Everyday', 'Science']) await checkPanel(shell, name);
  }
  await checkPanel(shell, 'Exercise');
  await lab.getByTestId('sim-mode-apperceptive').click();
  await lab.getByLabel('Perceptual grouping strength').fill('0.9');
  await lab.getByRole('button', { name: 'Minimize perception lab' }).click();
  await expect(lab).toBeHidden();
  await page.getByTestId('lab-restore').click();
  await expect(lab.getByLabel('Perceptual grouping strength')).toHaveValue('0.9');
  await expect(lab.getByRole('button', { name: 'Compare', pressed: true })).toBeVisible();
  await lab.getByRole('button', { name: 'Close perception lab' }).click();
});

test('background selections and accessibility survive minimal and expanded interfaces', async ({ page }) => {
  for (const module of ['waveform', 'brain', 'neuron', 'telecom&device=landline']) {
    await page.goto(`/?m=${module}`);
    const shell = page.locator('.explorer-shell').first();
    await expect(shell).toBeVisible();
    for (const appearance of ['white', 'dark', 'dotted']) {
      await page.evaluate(async appearance => (await import('/src/store/useSettingsStore.ts')).useSettingsStore.getState().set({ appearance }), appearance);
      await expect(page.locator('html')).toHaveAttribute('data-appearance', appearance);
      const bg = await shell.evaluate(el => ({ color: getComputedStyle(el).backgroundColor, image: getComputedStyle(el).backgroundImage }));
      expect(bg.image.includes('radial-gradient')).toBe(appearance === 'dotted');
      if (appearance === 'white') expect(bg.color).toBe('rgb(255, 255, 255)');
    }
    const audit = await new AxeBuilder({ page }).include('.explorer-shell').withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(audit.violations.filter(v => ['critical', 'serious'].includes(v.impact))).toEqual([]);
  }
});
