import { test, expect, type Page } from "@playwright/test";

/**
 * Phase 13 · Sprint 25: export engine evaluations into the PGN
 * Reference: docs/testing/test_cases_catalog_P13_S25.md (TC-P13S25-E2E-01)
 */

const playMove = async (page: Page, from: string, to: string) => {
  await page.getByTestId(`board-square-${from}`).click();
  await page.getByTestId(`board-square-${to}`).click();
};

test.describe("ChessForge export evaluations E2E", () => {
  test("TC-P13S25-E2E-01: after a game review, the export can carry its evaluations", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByTestId("chess-board")).toBeVisible();

    // 1. f3 e5 2. g4 Qh4#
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
    await expect(output).not.toHaveValue(/\[%eval/);
    await page.getByTestId("checkbox-export-evals").check();
    await expect(output).toHaveValue(/1\. f3 \{\[%eval -?\d+\.\d\d\]\}/);
    await expect(output).toHaveValue(/g4 \{\[%eval #-1\]\}/);
  });
});
