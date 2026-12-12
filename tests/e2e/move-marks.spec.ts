import { test, expect } from "@playwright/test";

/**
 * Phase 13 · Sprint 17: move marks
 * Reference: docs/testing/test_cases_catalog_P13_S17.md (TC-P13S17-E2E-01)
 */

test.describe("ChessForge move marks E2E", () => {
  test("TC-P13S17-E2E-01: a mark set on a reviewed move is shown and exported as a NAG", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto("/");
    await expect(page.getByTestId("chess-board")).toBeVisible();

    await page.getByTestId("btn-import-pgn").click();
    await page.getByTestId("pgn-import-textarea").fill("1. e4 e5 2. Nf3 Nc6 *");
    await page.getByTestId("btn-confirm-import-pgn").click();
    await expect(page.getByTestId("move-cell-3")).toContainText("Nc6");

    await page.getByTestId("move-cell-2").click();
    await page.getByTestId("btn-edit-comment").click();
    await page.getByTestId("move-mark-option-5").check();
    await page.getByTestId("btn-save-comment").click();
    await expect(page.getByTestId("move-nags-2")).toContainText("!?");

    await page.getByTestId("btn-export-pgn").click();
    await expect(page.getByTestId("pgn-export-textarea")).toHaveValue(
      /1\. e4 e5 2\. Nf3 \$5 Nc6 \*/
    );
  });
});
