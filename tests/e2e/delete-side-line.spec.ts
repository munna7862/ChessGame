import { test, expect } from "@playwright/test";

/**
 * Phase 13 · Sprint 15: delete a side line from the shown move
 * Reference: docs/testing/test_cases_catalog_P13_S15.md (TC-P13S15-E2E-01)
 */

const ANNOTATED = `[Event "Training"]
[White "Ana"]
[Black "Ben"]
[Result "*"]

{Opening notes} 1. e4 e5 2. Nf3 {main} (2. f4 exf4 (2... d5 $1) 3. Nf3) 2... Nc6
3. Bb5! a6?! *`;

test.describe("ChessForge delete side line E2E", () => {
  test("TC-P13S15-E2E-01: deleting from a side-line move cuts the line, and the export leaves it out", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto("/");
    await expect(page.getByTestId("chess-board")).toBeVisible();

    await page.getByTestId("btn-import-pgn").click();
    await page.getByTestId("pgn-import-textarea").fill(ANNOTATED);
    await page.getByTestId("btn-confirm-import-pgn").click();

    await page.getByTestId("sideline-move-p2v0.1").click();
    await page.getByTestId("btn-delete-side-line").click();
    await expect(page.getByTestId("delete-side-line-modal")).toBeVisible();
    await page.getByTestId("btn-confirm-delete-side-line").click();

    await expect(page.getByTestId("sideline-banner")).toContainText(
      "Side line: 2. f4"
    );
    await expect(page.getByTestId("sideline-move-p2v0.1")).toHaveCount(0);

    await page.getByTestId("btn-exit-sideline").click();
    await page.getByTestId("btn-export-pgn").click();
    await expect(page.getByTestId("pgn-export-textarea")).toHaveValue(
      /2\. Nf3 \{main\} \(2\. f4\) 2\.\.\. Nc6/
    );
  });
});
