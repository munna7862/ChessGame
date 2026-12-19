import { test, expect } from "@playwright/test";

/**
 * Phase 13 · Sprint 32: Endgame Trainer
 * Reference: docs/testing/test_cases_catalog_P13_S32.md (TC-P13S32-E2E-01)
 *
 * The real engine (a WebWorker) plays the drills at level 8. The test waits
 * on the page, never on time.
 */

const OPPOSITION_FEN = "8/8/4k3/8/4P3/4K3/8/8 w - - 0 1";

test.describe("Endgame Training", () => {
  test("TC-P13S32-E2E-01: start a drill, the engine moves first, Try again restarts it, and resigning misses the goal", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.goto("/");

    await page.getByTestId("btn-open-endgame-training").click();
    const dialog = page.getByTestId("endgame-trainer-modal");
    await expect(dialog).toBeVisible();
    await expect(dialog.locator("[data-testid^='drill-option-']")).toHaveCount(
      8
    );
    await page.getByTestId("drill-option-kpk-opposition").click();
    await expect(page.getByTestId("endgame-drill-hint")).toContainText(
      "opposition"
    );
    await page.getByTestId("btn-start-drill").click();
    await expect(dialog).toHaveCount(0);

    // The user plays Black: the board faces Black and White, the engine,
    // moves first.
    await expect(page.getByTestId("chess-board")).toHaveAttribute(
      "data-orientation",
      "b"
    );
    await expect(page.getByTestId("drill-goal-name")).toHaveText(
      "King and pawn: the opposition"
    );
    await expect(page.getByTestId("drill-goal-text")).toHaveText(
      "Hold the draw: 0 of 20 moves"
    );
    await expect(page.getByTestId("clock-time-w")).toHaveText("∞");
    await expect(page.getByTestId("move-count-badge")).toHaveText("1 ply", {
      timeout: 30_000,
    });

    // Try again: the move list is empty, and the engine moves first again
    // from the drill's position.
    await page.getByTestId("btn-drill-try-again").click();
    await expect(page.getByTestId("move-count-badge")).toHaveText("0 plies");
    await expect(page.getByTestId("move-count-badge")).toHaveText("1 ply", {
      timeout: 30_000,
    });
    await page.getByTestId("btn-export-pgn").click();
    const pgn = page.getByTestId("pgn-export-textarea");
    await expect(pgn).toHaveValue(new RegExp(`\\[FEN "${OPPOSITION_FEN}"\\]`));
    await expect(pgn).toHaveValue(/\[Black "You"\]/);
    await expect(pgn).toHaveValue(/\[White "Stockfish"\]/);
    await page.getByTestId("btn-close-pgn-export-modal").click();

    // King and queen vs king: resign, and the goal is not achieved.
    await page.getByTestId("btn-open-endgame-training").click();
    await page.getByTestId("drill-option-kqk").click();
    await page.getByTestId("btn-start-drill").click();
    await expect(page.getByTestId("drill-goal-text")).toHaveText(
      "Win: checkmate the lone king"
    );
    await expect(page.getByTestId("chess-board")).toHaveAttribute(
      "data-orientation",
      "w"
    );
    await page.getByTestId("btn-resign-game").click();
    await expect(page.getByTestId("resign-confirm-modal")).toContainText(
      "You (White)"
    );
    await page.getByTestId("btn-confirm-resign").click();

    await expect(page.getByTestId("game-result-modal")).toBeVisible();
    await expect(page.getByTestId("game-result-drill-goal")).toHaveText(
      "Goal not achieved"
    );
    await expect(page.getByTestId("btn-result-try-again")).toBeVisible();
    await expect(page.getByTestId("btn-result-next-drill")).toBeVisible();
    await expect(page.getByTestId("resignation-indicator")).toContainText(
      "You Resigned"
    );
  });
});
