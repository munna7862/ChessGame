import { test, expect } from "@playwright/test";

/**
 * Phase 13 · Sprint 14: "Try a move" adds the user's own side lines
 * Reference: docs/testing/test_cases_catalog_P13_S14.md (TC-P13S14-E2E-01)
 */

test.describe("ChessForge try-a-move side lines E2E", () => {
  test("TC-P13S14-E2E-01: moves tried from a reviewed position become a side line that is exported and kept after a reload", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto("/");
    await expect(page.getByTestId("chess-board")).toBeVisible();

    await page.getByTestId("btn-import-pgn").click();
    await page.getByTestId("pgn-import-textarea").fill("1. e4 e5 2. Nf3 Nc6 *");
    await page.getByTestId("btn-confirm-import-pgn").click();
    await expect(page.getByTestId("move-cell-3")).toContainText("Nc6");

    await page.getByTestId("move-cell-1").click();
    await page.getByTestId("btn-explore-side-line").click();
    await page.getByTestId("board-square-f2").click();
    await page.getByTestId("board-square-f4").click();
    await expect(page.getByTestId("sideline-banner")).toContainText(
      "Side line: 2. f4"
    );
    await expect(page.getByTestId("sideline-move-p2v0.0")).toBeVisible();

    await page.reload();
    await expect(page.getByTestId("game-recovery-modal")).toBeVisible();
    await page.getByTestId("btn-continue-game").click();
    await expect(page.getByTestId("sideline-move-p2v0.0")).toBeVisible();

    await page.getByTestId("btn-export-pgn").click();
    await expect(page.getByTestId("pgn-export-textarea")).toHaveValue(
      /1\. e4 e5 2\. Nf3 \(2\. f4\) 2\.\.\. Nc6 \*/
    );
  });
});
