import { test, expect } from "@playwright/test";

/**
 * Phase 13 · Sprint 12: keep imported side lines (BL-1103 follow-up)
 * Reference: docs/testing/test_cases_catalog_P13_S12.md (TC-P13S12-E2E-01)
 */

const ANNOTATED = `[Event "Training"]
[White "Ana"]
[Black "Ben"]
[Result "*"]

{Opening notes} 1. e4 e5 2. Nf3 {main} (2. f4 exf4 (2... d5 $1) 3. Nf3) 2... Nc6
3. Bb5! a6?! *`;

test.describe("ChessForge imported side lines after restart E2E", () => {
  test("TC-P13S12-E2E-01: side lines survive a reload and export keeps them after undo", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto("/");
    await expect(page.getByTestId("chess-board")).toBeVisible();

    await page.getByTestId("btn-import-pgn").click();
    await page.getByTestId("pgn-import-textarea").fill(ANNOTATED);
    await page.getByTestId("btn-confirm-import-pgn").click();
    await expect(page.getByTestId("move-comment-2")).toHaveText("main");

    await page.reload();
    await expect(page.getByTestId("game-recovery-modal")).toBeVisible();
    await page.getByTestId("btn-continue-game").click();
    await expect(page.getByTestId("game-recovery-modal")).not.toBeVisible();

    await expect(page.getByTestId("move-comment-2")).toHaveText("main");
    await expect(page.getByTestId("move-cell-4")).toContainText("Bb5!");
    await page.getByTestId("sideline-move-p2v0.1").click();
    await expect(page.getByTestId("sideline-banner")).toContainText(
      "Side line: 2... exf4"
    );
    await page.getByTestId("btn-exit-sideline").click();

    await page.getByTestId("btn-undo-move").click();
    await expect(page.getByTestId("move-count-badge")).toHaveText("5 plies");

    await page.getByTestId("btn-export-pgn").click();
    await expect(page.getByTestId("pgn-export-textarea")).toHaveValue(
      /2\. Nf3 \{main\} \(2\. f4 exf4 \(2\.\.\. d5 \$1\) 3\. Nf3\) 2\.\.\. Nc6 3\. Bb5 \$1 \*/
    );
  });
});
