// Settled-render visual review: npm run dev, then node scripts/audit-explorer.mjs.
// Screenshots are ignored artifacts, not repository assets.
import { chromium as pw, expect } from '@playwright/test';
import chromium from '@sparticuz/chromium';
const browser = await pw.launch({ executablePath: await chromium.executablePath(), args: chromium.args, env: { ...process.env, LD_LIBRARY_PATH: `${process.cwd()}/.cache/chromium/lib` } });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = []; page.on('pageerror', e => errors.push(e.message));
async function settled() {
  await expect.poll(() => page.evaluate(async () => {
    const { _roots } = await import('/node_modules/.vite/deps/@react-three_fiber.js');
    return [..._roots.values()].some(root => root.store.getState().gl.info.render.frame > 30);
  }), { timeout: 30000 }).toBe(true);
  await page.evaluate(() => new Promise(resolve => {
    const start = performance.now();
    const tick = () => performance.now() - start > 800 ? resolve() : requestAnimationFrame(tick);
    requestAnimationFrame(tick);
  }));
}
try {
  for (const m of ['waveform', 'brain', 'telecom&device=landline', 'neuron']) {
    await page.goto(`http://localhost:5173/?m=${m}`);
    await expect(page.locator('.explorer-shell').first()).toBeVisible();
    if (m !== 'neuron') await settled();
    await page.screenshot({ path: `screenshots/lens-${m.split('&')[0]}.png` });
    if (m === 'brain') {
      await page.getByRole('button', { name: 'Atlas', exact: true }).click();
      await settled();
      await page.screenshot({ path: 'screenshots/lens-brain-panel.png' });
      await page.evaluate(async () => (await import('/src/components/brain/simulations/labStore.ts')).usePerceptionLabStore.getState().open('visual-agnosia'));
      await expect(page.getByTestId('human-visualization')).toBeVisible();
      await page.screenshot({ path: 'screenshots/lens-perception.png' });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.screenshot({ path: 'screenshots/lens-perception-mobile.png' });
      await page.setViewportSize({ width: 1440, height: 1000 });
    }
    if (m.startsWith('telecom')) {
      await page.getByRole('button', { name: 'Inspect landline PCB', exact: true }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await settled();
      await page.screenshot({ path: 'screenshots/lens-pcb.png' });
      await page.setViewportSize({ width: 390, height: 844 });
      await settled();
      await page.screenshot({ path: 'screenshots/lens-pcb-mobile.png' });
      await page.getByRole('button', { name: 'PCB parts', exact: true }).click();
      await settled();
      await page.screenshot({ path: 'screenshots/lens-pcb-mobile-panel.png' });
      await page.setViewportSize({ width: 1440, height: 1000 });
    }
  }
  console.log('Page errors:', errors);
  if (errors.length) process.exitCode = 1;
} finally { await browser.close(); }
