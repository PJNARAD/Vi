import { defineConfig } from '@playwright/test';
import brain from './playwright.brain.config';

export default defineConfig({ ...brain, testMatch: 'usability.spec.mjs', timeout: 240_000 });
