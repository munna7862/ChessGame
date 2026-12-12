import { test, expect, type Page } from "@playwright/test";

/**
 * Phase 12 · Sprint 05 (Part B): Optional evaluation bar
 * Reference: docs/testing/test_cases_catalog_P12_S05B.md (TC-P12S05B-E2E-01 to -02)
 */

test.describe("ChessForge evaluation bar E2E", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  const enableEvalBar = async (page: Page) => {
    await page.getByTestId("btn-open-settings").click();
    await page.getByTestId("tab-gameplay").click();
    const toggle = page.getByTestId("switch-eval-bar");
    await expect(toggle).toHaveAttribute("aria-checked", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", "true");
    await page.getByTestId("btn-done-settings").click();
  };

  test("TC-P12S05B-E2E-01: the bar is off by default, turns on in Settings, evaluates and persists", async ({
    page,
  }) => {
    await expect(page.getByTestId("evaluation-bar")).toHaveCount(0);

    await enableEvalBar(page);
    const bar = page.getByTestId("evaluation-bar");
    await expect(bar).toBeVisible();
    await expect(bar).toHaveAttribute("data-status", "ready", {
      timeout: 15000,
    });
    await expect(page.getByTestId("evaluation-bar-label")).not.toHaveText("…");

    await page.reload();
    await expect(page.getByTestId("evaluation-bar")).toBeVisible();
  });

  test("TC-P12S05B-E2E-02: the engine opponent still plays its move with the bar on", async ({
    page,
  }) => {
    await enableEvalBar(page);

    await page.getByTestId("btn-reset-game").click();
    await page.getByTestId("mode-human-vs-engine").click();
    await page.getByTestId("btn-submit-new-game").click();

    await page.getByTestId("board-square-e2").click();
    await page.getByTestId("board-square-e4").click();

    await expect(page.getByTestId("turn-indicator")).toHaveText(
      "White to move",
      { timeout: 15000 }
    );
    await expect(page.getByTestId("engine-error-banner")).toHaveCount(0);
    await expect(page.getByTestId("evaluation-bar")).toHaveAttribute(
      "data-status",
      "ready",
      { timeout: 15000 }
    );
  });
});
