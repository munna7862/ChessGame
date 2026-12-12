import { test, expect } from "@playwright/test";

/**
 * Phase 13 · Sprint 13: opening name follows the side line
 * Reference: docs/testing/test_cases_catalog_P13_S13.md (TC-P13S13-E2E-01)
 */

const ANNOTATED = `[Event "Training"]
[White "Ana"]
[Black "Ben"]
[Result "*"]

{Opening notes} 1. e4 e5 2. Nf3 {main} (2. f4 exf4 (2... d5 $1) 3. Nf3) 2... Nc6
3. Bb5! a6?! *`;

test.describe("ChessForge side-line opening name E2E", () => {
  test("TC-P13S13-E2E-01: viewing a side line names its opening, and Back to game restores the game's", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto("/");
    await expect(page.getByTestId("chess-board")).toBeVisible();

    await page.getByTestId("btn-import-pgn").click();
    await page.getByTestId("pgn-import-textarea").fill(ANNOTATED);
    await page.getByTestId("btn-confirm-import-pgn").click();

    const label = page.getByTestId("opening-label");
    await expect(label).toHaveAttribute("data-eco", "C70");

    await page.getByTestId("sideline-move-p2v0.1v0.0").click();
    await expect(page.getByTestId("sideline-banner")).toContainText(
      "Side line: 2... d5"
    );
    await expect(label).toHaveAttribute("data-eco", "C31");
    await expect(page.getByTestId("opening-name")).toContainText(
      "Falkbeer Countergambit"
    );

    await page.getByTestId("btn-exit-sideline").click();
    await expect(label).toHaveAttribute("data-eco", "C70");
  });
});
