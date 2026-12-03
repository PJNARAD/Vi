import { defineConfig } from "@playwright/test";
import brain from "./playwright.brain.config";
export default defineConfig({
  ...brain,
  testMatch: "telecom.spec.mjs",
  timeout: 180_000,
});
