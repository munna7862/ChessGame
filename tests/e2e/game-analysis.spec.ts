import { test, expect, type Page } from "@playwright/test";

/**
 * Phase 13 · Sprint 03: Post-game analysis
 * Reference: docs/testing/test_cases_catalog_P13_S03.md (TC-P13S03-E2E-01 to -02)
 */

test.describe("ChessForge post-game analysis E2E", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("chess-board")).toBeVisible();
  });

  const playMove = async (page: Page, from: string, to: string) => {
    await page.getByTestId(`board-square-${from}`).click();
    await page.getByTestId(`board-square-${to}`).click();
  };

  test("TC-P13S03-E2E-01: real Stockfish marks 2. g4 in Fool's mate as White's blunder", async ({
    page,
  }) => {
    await expect(page.getByTestId("game-analysis-panel")).toHaveCount(0);

    // 1. f3 e5 2. g4 Qh4#
    await playMove(page, "f2", "f3");
    await playMove(page, "e7", "e5");
    await playMove(page, "g2", "g4");
    await playMove(page, "d8", "h4");
    await expect(page.getByTestId("game-result-modal")).toBeVisible();
    await page.getByTestId("btn-close-result").click();

    const panel = page.getByTestId("game-analysis-panel");
    await expect(panel).toHaveAttribute("data-status", "idle");
    await page.getByTestId("btn-analyze-game").click();
    await expect(panel).toHaveAttribute("data-status", "done", {
      timeout: 20000,
    });

    const blunder = page.getByTestId("analysis-move-2");
    await expect(blunder).toHaveAttribute("data-quality", "blunder");
    await expect(blunder).toContainText("2. g4??");
    await expect(page.getByTestId("analysis-best-2")).toContainText("Best:");
    await expect(page.getByTestId("analysis-blunders-w")).not.toHaveText("0");
    // The mating move is the engine's own best move, so it is never marked.
    // Black's 1...e5 is not checked: each position gets an independent
    // 300 ms search, and on a slow runner a shallow search can judge it
    // either way. Exact counts are covered by the moveClassification tests.
    await expect(page.getByTestId("analysis-move-3")).toHaveCount(0);
    await expect(page.getByTestId("analysis-accuracy-w")).toHaveText(/%$/);

    await blunder.click();
    await expect(page.getByTestId("btn-jump-to-live")).toBeVisible();
    await expect(blunder).toHaveAttribute("aria-current", "step");
  });

  test("TC-P13S03-E2E-02: a running analysis can be cancelled and the panel fits at 1200×800", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    for (const [from, to] of [
      ["e2", "e4"],
      ["e7", "e5"],
      ["g1", "f3"],
      ["b8", "c6"],
      ["f1", "b5"],
      ["a7", "a6"],
    ] as const) {
      await playMove(page, from, to);
    }

    await page.getByTestId("btn-analyze-game").click();
    const panel = page.getByTestId("game-analysis-panel");
    await expect(panel).toHaveAttribute("data-status", "running");
    await expect(page.getByTestId("analysis-progress")).toBeVisible();
    await page.getByTestId("btn-cancel-analysis").click();
    await expect(panel).toHaveAttribute("data-status", "idle");

    // The board still takes moves afterwards.
    await playMove(page, "b5", "a4");
    await expect(page.getByTestId("turn-indicator")).toContainText(
      "Black to move"
    );

    await page.getByTestId("btn-analyze-game").click();
    await expect(panel).toHaveAttribute("data-status", "done", {
      timeout: 20000,
    });
    const fits = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="game-analysis-panel"]');
      const doc = document.documentElement;
      return {
        panel: el ? el.scrollWidth <= el.clientWidth + 1 : false,
        page: doc.scrollWidth <= doc.clientWidth,
      };
    });
    expect(fits).toEqual({ panel: true, page: true });
  });
});
