import { test, expect, type Page } from "@playwright/test";

/**
 * Phase 13 · Sprint 02: Multi-line engine analysis
 * Reference: docs/testing/test_cases_catalog_P13_S02.md (TC-P13S02-E2E-01 to -02)
 */

test.describe("ChessForge engine lines E2E", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  const chooseLines = async (page: Page, count: 0 | 1 | 3 | 5) => {
    await page.getByTestId("btn-open-settings").click();
    await page.getByTestId("tab-gameplay").click();
    const option = page.getByTestId(`engine-lines-${count}`);
    await option.click();
    await expect(option).toHaveAttribute("aria-checked", "true");
    await page.getByTestId("btn-done-settings").click();
  };

  test("TC-P13S02-E2E-01: three lines from real Stockfish, kept after a reload", async ({
    page,
  }) => {
    await expect(page.getByTestId("engine-lines-panel")).toHaveCount(0);

    await chooseLines(page, 3);
    const panel = page.getByTestId("engine-lines-panel");
    await expect(panel).toBeVisible();
    await expect(panel).toHaveAttribute("data-status", "ready", {
      timeout: 15000,
    });
    for (const rank of [1, 2, 3]) {
      await expect(page.getByTestId(`engine-line-moves-${rank}`)).toHaveText(
        /^1\. \S+/
      );
    }
    await expect(page.getByTestId("engine-line-4")).toHaveCount(0);
    await expect(page.getByTestId("engine-lines-status")).toHaveText(
      /^Depth \d+$/
    );

    await page.reload();
    await expect(page.getByTestId("engine-lines-panel")).toBeVisible();
  });

  test("TC-P13S02-E2E-02: five lines fit the sidebar and the engine opponent still moves", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await chooseLines(page, 5);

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

    const panel = page.getByTestId("engine-lines-panel");
    await expect(panel).toHaveAttribute("data-status", "ready", {
      timeout: 15000,
    });
    await expect(page.getByTestId("engine-line-1")).toBeVisible();

    const fits = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="engine-lines-panel"]');
      const doc = document.documentElement;
      return {
        panel: el ? el.scrollWidth <= el.clientWidth + 1 : false,
        page: doc.scrollWidth <= doc.clientWidth,
      };
    });
    expect(fits).toEqual({ panel: true, page: true });
  });
});
