import { test, expect } from "@playwright/test";

/**
 * Phase 13 · Sprint 16: comments on moves
 * Reference: docs/testing/test_cases_catalog_P13_S16.md (TC-P13S16-E2E-01)
 */

test.describe("ChessForge move comments E2E", () => {
  test("TC-P13S16-E2E-01: a comment added to a reviewed move is shown, kept after a reload and exported", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto("/");
    await expect(page.getByTestId("chess-board")).toBeVisible();

    await page.getByTestId("btn-import-pgn").click();
    await page.getByTestId("pgn-import-textarea").fill("1. e4 e5 2. Nf3 Nc6 *");
    await page.getByTestId("btn-confirm-import-pgn").click();
    await expect(page.getByTestId("move-cell-3")).toContainText("Nc6");

    await page.getByTestId("move-cell-0").click();
    await page.getByTestId("btn-edit-comment").click();
    await page.getByTestId("move-comment-input").fill("Best by test");
    await page.getByTestId("btn-save-comment").click();
    await expect(page.getByTestId("move-comment-0")).toContainText(
      "Best by test"
    );

    await page.reload();
    await expect(page.getByTestId("game-recovery-modal")).toBeVisible();
    await page.getByTestId("btn-continue-game").click();
    await expect(page.getByTestId("move-comment-0")).toContainText(
      "Best by test"
    );

    await page.getByTestId("btn-export-pgn").click();
    await expect(page.getByTestId("pgn-export-textarea")).toHaveValue(
      /1\. e4 \{Best by test\} 1\.\.\. e5 2\. Nf3 Nc6 \*/
    );
  });
});
