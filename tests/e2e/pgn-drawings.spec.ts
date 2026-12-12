import { test, expect } from "@playwright/test";

/**
 * Phase 13 · Sprint 20: PGN comment commands and drawings
 * Reference: docs/testing/test_cases_catalog_P13_S20.md (TC-P13S20-E2E-01)
 */

const LICHESS = `[Event "Rated blitz game"]
[White "Ana"]
[Black "Ben"]
[Result "*"]

1. e4 { [%clk 0:05:00] } 1... e5 { [%clk 0:05:00] } 2. Nf3 { Develops. [%cal Gg1f3] [%csl Ye5] } 2... Nc6 *`;

test.describe("ChessForge PGN drawings E2E", () => {
  test("TC-P13S20-E2E-01: clock times are hidden and a move's arrows show on the board", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto("/");
    await expect(page.getByTestId("chess-board")).toBeVisible();

    await page.getByTestId("btn-import-pgn").click();
    await page.getByTestId("pgn-import-textarea").fill(LICHESS);
    await page.getByTestId("btn-confirm-import-pgn").click();
    await expect(page.getByTestId("move-cell-3")).toContainText("Nc6");
    await expect(page.getByTestId("move-comment-0")).toHaveCount(0);
    await expect(page.getByTestId("move-comment-2")).toHaveText("Develops.");

    await page.getByTestId("move-cell-2").click();
    await expect(page.getByTestId("annotation-arrow-g1-f3")).toHaveCount(1);
    await expect(page.getByTestId("annotation-highlight-e5")).toHaveCount(1);

    await page.getByTestId("history-btn-live").click();
    await expect(page.getByTestId("annotation-arrow-g1-f3")).toHaveCount(0);
  });
});
