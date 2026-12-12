import { test, expect, type Page } from "@playwright/test";

/**
 * Phase 13 · Sprint 29: export the game review's marks as NAGs
 * Reference: docs/testing/test_cases_catalog_P13_S29.md (TC-P13S29-E2E-01)
 */

const playMove = async (page: Page, from: string, to: string) => {
  await page.getByTestId(`board-square-${from}`).click();
  await page.getByTestId(`board-square-${to}`).click();
};

test.describe("ChessForge export review marks E2E", () => {
  test("TC-P13S29-E2E-01: after a game review, the export can carry its marks", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByTestId("chess-board")).toBeVisible();

    // 1. f3 e5 2. g4?? Qh4#
    await playMove(page, "f2", "f3");
    await playMove(page, "e7", "e5");
    await playMove(page, "g2", "g4");
    await playMove(page, "d8", "h4");
    await expect(page.getByTestId("game-result-modal")).toBeVisible();
    await page.getByTestId("btn-close-result").click();

    const panel = page.getByTestId("game-analysis-panel");
    await page.getByTestId("btn-analyze-game").click();
    await expect(panel).toHaveAttribute("data-status", "done", {
      timeout: 20000,
    });

    await page.getByTestId("btn-export-pgn").click();
    const output = page.getByTestId("pgn-export-textarea");
    await expect(output).not.toHaveValue(/g4 \$4/);
    const marks = page.getByTestId("checkbox-export-review-marks");
    await expect(marks).not.toBeChecked();
    await marks.check();
    await expect(output).toHaveValue(/2\. g4 \$4/);
  });
});
