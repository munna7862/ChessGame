import { test, expect } from "@playwright/test";

/**
 * Phase 13 · Sprint 24: game review from a PGN's own evaluations
 * Reference: docs/testing/test_cases_catalog_P13_S24.md (TC-P13S24-E2E-01)
 */

const WITH_EVALS = `[Event "Casual game"]
[White "Ana"]
[Black "Ben"]
[Result "1-0"]

1. e4 { [%eval 0.3] } 1... e5 { [%eval 0.3] } 2. Qh5 { [%eval 0.0] } 2... Nc6 { [%eval 0.1] } 3. Bc4 { [%eval 0.0] } 3... Nf6 { [%eval #1] } 4. Qxf7# 1-0`;

test.describe("ChessForge PGN evaluation review E2E", () => {
  test("TC-P13S24-E2E-01: an imported game with evaluations shows its review at once", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto("/");
    await expect(page.getByTestId("chess-board")).toBeVisible();

    await page.getByTestId("btn-import-pgn").click();
    await page.getByTestId("pgn-import-textarea").fill(WITH_EVALS);
    await page.getByTestId("btn-confirm-import-pgn").click();

    await expect(page.getByTestId("analysis-source-pgn")).toBeVisible();
    await expect(page.getByTestId("analysis-blunders-b")).toHaveText("1");
    await expect(page.getByTestId("analysis-move-5")).toContainText("Nf6??");
    await expect(page.getByTestId("btn-analyze-game")).toHaveText(
      "Analyze with engine"
    );
  });
});
