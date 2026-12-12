import { test, expect } from "@playwright/test";

/**
 * Phase 13 · Sprint 22: make a side line the main line
 * Reference: docs/testing/test_cases_catalog_P13_S22.md (TC-P13S22-E2E-01)
 */

const ANNOTATED = `[Event "Training"]
[White "Ana"]
[Black "Ben"]
[Result "*"]

1. e4 e5 2. Nf3 {main} (2. f4 exf4 3. Nf3) 2... Nc6 3. Bb5! a6?! *`;

test.describe("ChessForge make main line E2E", () => {
  test("TC-P13S22-E2E-01: Make main line plays the side line and keeps the old moves as a side line", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto("/");
    await expect(page.getByTestId("chess-board")).toBeVisible();

    await page.getByTestId("btn-import-pgn").click();
    await page.getByTestId("pgn-import-textarea").fill(ANNOTATED);
    await page.getByTestId("btn-confirm-import-pgn").click();
    await expect(page.getByTestId("move-cell-5")).toContainText("a6");

    await page.getByTestId("sideline-move-p2v0.1").click();
    await page.getByTestId("btn-promote-side-line").click();
    await expect(page.getByTestId("history-review-banner")).toContainText(
      "Reviewing ply 4 of 5"
    );
    await expect(page.getByTestId("move-cell-3")).toContainText("exf4");
    await expect(page.getByTestId("sideline-move-p2v0.0")).toContainText("Nf3");

    await page.getByTestId("btn-export-pgn").click();
    await expect(page.getByTestId("pgn-export-textarea")).toHaveValue(
      /2\. f4 \(2\. Nf3 \{main\} 2\.\.\. Nc6 3\. Bb5 \$1 a6 \$6\) 2\.\.\. exf4 3\. Nf3 \*/
    );
  });
});
