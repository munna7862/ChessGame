import { test, expect } from "@playwright/test";

/**
 * Phase 13 · Sprint 18: stepping through side lines
 * Reference: docs/testing/test_cases_catalog_P13_S18.md (TC-P13S18-E2E-01)
 */

const ANNOTATED = `[Event "Training"]
[White "Ana"]
[Black "Ben"]
[Result "*"]

1. e4 e5 2. Nf3 (2. f4 exf4 3. Nf3) 2... Nc6 3. Bb5 a6 *`;

test.describe("ChessForge side-line stepping E2E", () => {
  test("TC-P13S18-E2E-01: Next and Previous step through the shown side line and back to the game", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto("/");
    await expect(page.getByTestId("chess-board")).toBeVisible();

    await page.getByTestId("btn-import-pgn").click();
    await page.getByTestId("pgn-import-textarea").fill(ANNOTATED);
    await page.getByTestId("btn-confirm-import-pgn").click();

    await page.getByTestId("sideline-move-p2v0.0").click();
    await page.getByTestId("history-btn-next").click();
    await expect(page.getByTestId("sideline-banner")).toContainText(
      "Side line: 2... exf4"
    );
    await page.getByTestId("history-btn-next").click();
    await expect(page.getByTestId("sideline-banner")).toContainText(
      "Side line: 3. Nf3"
    );
    await expect(page.getByTestId("history-btn-next")).toBeDisabled();

    for (let i = 0; i < 3; i += 1) {
      await page.getByTestId("history-btn-prev").click();
    }
    await expect(page.getByTestId("sideline-banner")).toHaveCount(0);
    await expect(page.getByTestId("history-review-banner")).toContainText(
      "Reviewing ply 2 of 6"
    );
  });
});
