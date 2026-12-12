import { test, expect } from "@playwright/test";

/**
 * Phase 13 · Sprint 23: Chess960 positions by FEN
 * Reference: docs/testing/test_cases_catalog_P13_S23.md (TC-P13S23-E2E-01)
 */

const CASTLE_READY = "1r2k1r1/pppppppp/8/8/8/8/PPPPPPPP/1R2K1R1 w GBgb - 0 1";

test.describe("ChessForge Chess960 FEN E2E", () => {
  test("TC-P13S23-E2E-01: a Chess960 FEN loads and castles under Chess960 rules", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto("/");
    await expect(page.getByTestId("chess-board")).toBeVisible();

    await page.getByTestId("btn-fen-workflow").click();
    await page.getByTestId("fen-input-textarea").fill(CASTLE_READY);
    await expect(page.getByTestId("fen-validation-card")).toContainText(
      "Valid Chess960 Position"
    );
    await page.getByTestId("btn-load-fen").click();

    await page.getByTestId("board-square-e1").click();
    await page.getByTestId("board-square-g1").click();
    await expect(page.getByTestId("move-cell-0")).toContainText("O-O");
  });
});
