import { test, expect } from "@playwright/test";

/**
 * Phase 14 · Sprint 01: on a phone the header must not make the page wider
 * than the screen, or Settings and About cannot be reached.
 * Reference: docs/testing/test_cases_catalog_P14_S01.md
 */

const PHONES = [
  { width: 360, height: 640 },
  { width: 360, height: 800 },
  { width: 412, height: 915 },
] as const;

const HEADER_BUTTONS = [
  { button: "btn-open-shortcuts", dialog: "shortcuts-modal" },
  { button: "btn-open-settings", dialog: "settings-modal" },
  { button: "btn-open-about", dialog: "about-modal" },
] as const;

test.describe("Header on a phone (P14-S01)", () => {
  for (const size of PHONES) {
    test(`TC-P14S01-E2E-01: every header button works at ${size.width}×${size.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await page.goto("/");
      await expect(page.getByTestId("app-header")).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth)
      ).toBe(size.width);

      for (const { button, dialog } of HEADER_BUTTONS) {
        const box = await page.getByTestId(button).boundingBox();
        expect(box, button).not.toBeNull();
        if (!box) continue;
        expect(box.x, button).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width, button).toBeLessThanOrEqual(size.width);
        await page.getByTestId(button).click();
        await expect(page.getByTestId(dialog)).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(page.getByTestId(dialog)).toBeHidden();
      }
    });
  }

  for (const size of [
    { width: 1200, height: 800 },
    { width: 800, height: 600 },
  ]) {
    test(`TC-P14S01-E2E-02: the header stays one row at ${size.width}×${size.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await page.goto("/");
      const name = await page.getByTestId("app-brand").boundingBox();
      const about = await page.getByTestId("btn-open-about").boundingBox();
      expect(name).not.toBeNull();
      expect(about).not.toBeNull();
      if (!name || !about) return;
      const middle = about.y + about.height / 2;
      expect(middle).toBeGreaterThan(name.y);
      expect(middle).toBeLessThan(name.y + name.height);
    });
  }
});
