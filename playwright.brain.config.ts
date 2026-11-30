import { defineConfig } from '@playwright/test';
import chromium from '@sparticuz/chromium';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { createRequire } from 'node:module';
// The registry-distributed Linux browser includes NSS/NSPR for minimal CI images.
const require = createRequire(import.meta.url);
const libRoot = resolve('.cache/chromium');
if (!existsSync(`${libRoot}/lib/libnspr4.so`)) {
  mkdirSync(libRoot, { recursive: true });
  const pkg = resolve('node_modules/@sparticuz/chromium');
  const archive = `${libRoot}/al2023.tar`;
  writeFileSync(archive, brotliDecompressSync(readFileSync(`${pkg}/bin/al2023.tar.br`)));
  execFileSync('tar', ['xf', archive, '-C', libRoot]);
}
export default defineConfig({
  testDir: './tests/browser', testMatch: 'brain.spec.mjs', workers: 1,
  timeout: 180_000, expect: { timeout: 15_000 },
  webServer: process.env.BRAIN_TEST_URL
    ? undefined
    : { command: 'npm run dev -- --port 5173', url: 'http://127.0.0.1:5173', reuseExistingServer: true, timeout: 60_000 },
  use: {
    baseURL: process.env.BRAIN_TEST_URL || 'http://127.0.0.1:5173',
    viewport: { width: 1440, height: 1000 },
    launchOptions: { executablePath: await chromium.executablePath(), args: chromium.args,
      env: { ...process.env, LD_LIBRARY_PATH: `${libRoot}/lib:${process.env.LD_LIBRARY_PATH || ''}` } },
    screenshot: 'only-on-failure', trace: 'retain-on-failure',
  },
});
