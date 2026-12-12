import { test, expect, type Page } from "@playwright/test";

/**
 * Phase 13 · Sprint 06: advantage graph and move-list marks (BL-1106 part B)
 * Reference: docs/testing/test_cases_catalog_P13_S06.md (TC-P13S06-E2E-01 to -02)
 */

const playMove = async (page: Page, from: string, to: string) => {
  await page.getByTestId(`board-square-${from}`).click();
  await page.getByTestId(`board-square-${to}`).click();
};

async function analyseFoolsMate(page: Page): Promise<void> {
  await playMove(page, "f2", "f3");
  await playMove(page, "e7", "e5");
  await playMove(page, "g2", "g4");
  await playMove(page, "d8", "h4");
  await expect(page.getByTestId("game-result-modal")).toBeVisible();
  await page.getByTestId("btn-close-result").click();
  await page.getByTestId("btn-analyze-game").click();
  await expect(page.getByTestId("game-analysis-panel")).toHaveAttribute(
    "data-status",
    "done",
    { timeout: 20000 }
  );
}

test.describe("Analysis graph and move marks", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("chess-board")).toBeVisible();
  });

  test("TC-P13S06-E2E-01: real Stockfish marks g4?? in the move list and on the graph, and the marker opens review", async ({
    page,
  }) => {
    await analyseFoolsMate(page);

    await expect(page.getByTestId("move-cell-2")).toContainText("g4??");
    await expect(page.getByTestId("move-mark-2")).toHaveAttribute(
      "data-quality",
      "blunder"
    );
    await expect(page.getByTestId("advantage-graph-plot")).toHaveAttribute(
      "data-points",
      "5"
    );

    const marker = page.getByTestId("advantage-marker-2");
    await expect(marker).toBeVisible();
    await expect(marker).toHaveAttribute("data-quality", "blunder");
    await marker.click();
    await expect(page.getByTestId("btn-jump-to-live")).toBeVisible();
    await expect(page.getByTestId("move-cell-2")).toHaveAttribute(
      "aria-current",
      "step"
    );
    await expect(page.getByTestId("advantage-cursor")).toHaveAttribute(
      "data-ply",
      "2"
    );
  });

  test("TC-P13S06-E2E-02: the graph fits the sidebar at 1200×800 and a click on it opens the start", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await analyseFoolsMate(page);

    const plot = page.getByTestId("advantage-graph-plot");
    await plot.scrollIntoViewIfNeeded();
    const plotBox = await plot.boundingBox();
    const panelBox = await page
      .getByTestId("game-analysis-panel")
      .boundingBox();
    expect(plotBox).not.toBeNull();
    expect(panelBox).not.toBeNull();
    if (plotBox && panelBox) {
      expect(plotBox.x).toBeGreaterThanOrEqual(panelBox.x);
      expect(plotBox.x + plotBox.width).toBeLessThanOrEqual(
        panelBox.x + panelBox.width + 1
      );
      // Click the left edge: the starting position.
      await page.mouse.click(plotBox.x + 2, plotBox.y + plotBox.height / 2);
    }
    await expect(page.getByTestId("advantage-cursor")).toHaveAttribute(
      "data-ply",
      "-1"
    );
    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflows).toBe(false);
  });
});
