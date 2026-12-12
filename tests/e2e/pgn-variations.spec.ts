import { test, expect } from "@playwright/test";

/**
 * Phase 13 · Sprint 10: side lines from imported PGN (BL-1103 part B)
 * Reference: docs/testing/test_cases_catalog_P13_S10.md (TC-P13S10-E2E-01)
 */

const ANNOTATED = `[Event "Training"]
[White "Ana"]
[Black "Ben"]
[Result "*"]

{Opening notes} 1. e4 e5 2. Nf3 {main} (2. f4 exf4 (2... d5 $1) 3. Nf3) 2... Nc6
3. Bb5! a6?! *`;

test.describe("ChessForge PGN side lines E2E", () => {
  test("TC-P13S10-E2E-01: import, view a side line, go back, and export it again", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto("/");
    await expect(page.getByTestId("chess-board")).toBeVisible();

    await page.getByTestId("btn-import-pgn").click();
    await page.getByTestId("pgn-import-textarea").fill(ANNOTATED);
    await page.getByTestId("btn-confirm-import-pgn").click();
    await expect(page.getByTestId("pgn-import-modal")).toHaveCount(0);

    await expect(page.getByTestId("move-comment-2")).toHaveText("main");
    await expect(page.getByTestId("move-cell-4")).toContainText("Bb5!");

    await page.getByTestId("sideline-move-p2v0.1").click();
    await expect(page.getByTestId("sideline-banner")).toContainText(
      "Side line: 2... exf4"
    );
    await expect(
      page.locator(
        '[data-testid="board-square-f4"] [data-piece-color="b"][data-piece-type="p"]'
      )
    ).toHaveCount(1);

    // The side line and its notes fit the move list without sideways scroll.
    const fits = await page.evaluate(() => {
      const el = document.querySelector(
        '[data-testid="move-history-scroll-area"]'
      );
      return el ? el.scrollWidth <= el.clientWidth + 1 : false;
    });
    expect(fits).toBe(true);

    await page.getByTestId("btn-exit-sideline").click();
    await expect(page.getByTestId("sideline-banner")).toHaveCount(0);
    await expect(
      page.locator('[data-testid="board-square-b5"] [data-piece-type="b"]')
    ).toHaveCount(1);

    await page.getByTestId("btn-export-pgn").click();
    await expect(page.getByTestId("pgn-export-textarea")).toHaveValue(
      /2\. Nf3 \{main\} \(2\. f4 exf4 \(2\.\.\. d5 \$1\) 3\. Nf3\)/
    );
  });
});
