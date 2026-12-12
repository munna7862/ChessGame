import { test, expect } from "@playwright/test";

/**
 * Phase 13 · Sprint 21: clock times from an imported PGN
 * Reference: docs/testing/test_cases_catalog_P13_S21.md (TC-P13S21-E2E-01)
 */

const LICHESS = `[Event "Rated rapid game"]
[White "Ana"]
[Black "Ben"]
[Result "*"]

1. e4 { [%clk 0:10:00] } 1... e5 { [%clk 0:09:58] } 2. Nf3 *`;

test.describe("ChessForge PGN clock times E2E", () => {
  test("TC-P13S21-E2E-01: an imported game shows the time left beside each move", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto("/");
    await expect(page.getByTestId("chess-board")).toBeVisible();

    await page.getByTestId("btn-import-pgn").click();
    await page.getByTestId("pgn-import-textarea").fill(LICHESS);
    await page.getByTestId("btn-confirm-import-pgn").click();
    await expect(page.getByTestId("move-clock-0")).toHaveText("10:00");
    await expect(page.getByTestId("move-clock-1")).toHaveText("9:58");
    await expect(page.getByTestId("move-clock-2")).toHaveCount(0);
  });
});
