import { test, expect } from "@playwright/test";

/**
 * Phase 13 · Sprint 19: keep the move tree when the game takes another move
 * Reference: docs/testing/test_cases_catalog_P13_S19.md (TC-P13S19-E2E-01)
 */

const ANNOTATED = `[Event "Training"]
[White "Ana"]
[Black "Ben"]
[Result "*"]

1. e4 e5 2. Nf3 {main} (2. f4 exf4 3. Nf3) 2... Nc6 3. Bb5! a6?! *`;

test.describe("ChessForge keep move tree on another move E2E", () => {
  test("TC-P13S19-E2E-01: after Undo and another move, the old moves stay as a side line and are exported", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto("/");
    await expect(page.getByTestId("chess-board")).toBeVisible();

    await page.getByTestId("btn-import-pgn").click();
    await page.getByTestId("pgn-import-textarea").fill(ANNOTATED);
    await page.getByTestId("btn-confirm-import-pgn").click();
    await expect(page.getByTestId("move-cell-5")).toContainText("a6");

    await page.getByTestId("btn-undo-move").click();
    await page.getByTestId("board-square-g8").click();
    await page.getByTestId("board-square-f6").click();
    await expect(page.getByTestId("move-cell-5")).toContainText("Nf6");
    await expect(page.getByTestId("sideline-move-p5v0.0")).toContainText("a6");
    await expect(page.getByTestId("move-comment-2")).toContainText("main");

    await page.getByTestId("btn-export-pgn").click();
    await expect(page.getByTestId("pgn-export-textarea")).toHaveValue(
      /3\. Bb5 \$1 Nf6 \(3\.\.\. a6 \$6\) \*/
    );
  });
});
