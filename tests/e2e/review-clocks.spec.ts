import { test, expect } from "@playwright/test";

/**
 * Phase 13 · Sprint 26: clock times while stepping through an imported game
 * Reference: docs/testing/test_cases_catalog_P13_S26.md (TC-P13S26-E2E-01)
 */

const LICHESS = `[Event "Rated rapid game"]
[White "Ana"]
[Black "Ben"]
[Result "*"]

1. e4 { [%clk 0:10:00] } 1... e5 { [%clk 0:09:58] } 2. Nf3 { [%clk 0:09:55] } 2... Nc6 { [%clk 0:09:50] } *`;

test.describe("ChessForge review clocks E2E", () => {
  test("TC-P13S26-E2E-01: stepping back shows the time each side had", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto("/");
    await expect(page.getByTestId("chess-board")).toBeVisible();

    await page.getByTestId("btn-import-pgn").click();
    await page.getByTestId("pgn-import-textarea").fill(LICHESS);
    await page.getByTestId("btn-confirm-import-pgn").click();

    await page.getByTestId("move-cell-2").click();
    await expect(page.getByTestId("clock-display-w")).toContainText("9:55");
    await expect(page.getByTestId("clock-display-b")).toContainText("9:58");
    await page.getByTestId("move-cell-1").click();
    await expect(page.getByTestId("clock-display-w")).toContainText("10:00");
  });
});
