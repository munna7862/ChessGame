import { defineConfig, devices } from "@playwright/test";
import base from "./playwright.config";

/**
 * Screenshot comparison tests (P13-S35, layer B).
 *
 * The app uses the system's fonts, so reference images are only comparable
 * on the machine image they were taken on. They are taken and compared in
 * the official Playwright container pinned to the installed version:
 *   mcr.microsoft.com/playwright:v1.62.1-noble
 * CI runs `npm run test:visual` there; the "Update Visual Baselines"
 * workflow retakes them. A separate config keeps `npm run test:e2e` and
 * `npx playwright test` as they were.
 */
export default defineConfig({
  ...base,
  testDir: "./tests/e2e/visual",
  testMatch: "**/*.visual.ts",
  outputDir: "test-results/visual",
  reporter: [
    ["html", { open: "never", outputFolder: "playwright-report/visual" }],
    ["list"],
  ],
  snapshotPathTemplate: "{testDir}/__screenshots__/{arg}-{platform}{ext}",
  expect: {
    ...base.expect,
    toHaveScreenshot: {
      animations: "disabled",
      caret: "hide",
      scale: "css",
      // The container renders the same pixels on every run; these allow
      // for a little anti-aliasing noise and still fail on a 1 px shift or
      // a changed border colour.
      threshold: 0.1,
      maxDiffPixels: 100,
      stylePath: "./tests/e2e/visual/screenshot.css",
    },
  },
  use: {
    ...base.use,
    trace: "retain-on-failure",
    video: "off",
    locale: "en-US",
    timezoneId: "UTC",
    colorScheme: "dark",
    contextOptions: { reducedMotion: "reduce" },
  },
  projects: [
    {
      name: "visual",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1200, height: 800 },
        deviceScaleFactor: 1,
      },
    },
  ],
});
