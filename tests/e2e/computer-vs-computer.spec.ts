import { test, expect } from "@playwright/test";

/**
 * Phase 13 · Sprint 31: Computer vs Computer
 * Reference: docs/testing/test_cases_catalog_P13_S31.md (TC-P13S31-E2E-01)
 *
 * The page clock holds the move delay, so the pause is checked without
 * waiting in real time. The engine itself (a WebWorker) runs normally.
 */

// White to move and mate at once with Re8#.
const MATE_IN_ONE = "6k1/5ppp/4R3/8/8/8/8/6K1 w - - 0 1";

test.describe("Computer vs Computer", () => {
  test("TC-P13S31-E2E-01: start, pause, resume, play to the end and export", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.clock.install();
    await page.goto("/");

    await page.getByTestId("btn-reset-game").click();
    await page.getByTestId("mode-engine-vs-engine").click();
    await page.getByTestId("select-white-difficulty").selectOption("8");
    await page.getByTestId("select-black-difficulty").selectOption("1");
    await page.getByTestId("input-player1-name").fill("Alpha Engine");
    await page.getByTestId("input-player2-name").fill("Beta Engine");
    await page.getByTestId("toggle-custom-fen").click();
    await page.getByTestId("input-custom-fen").fill(MATE_IN_ONE);

    // Hold time before the game starts: the first move waits for the delay.
    await page.clock.pauseAt(Date.now() + 60_000);
    await page.getByTestId("btn-submit-new-game").click();
    await expect(page.getByTestId("engine-playback-bar")).toBeVisible();

    await page.getByTestId("btn-engine-playback-toggle").click();
    await expect(page.getByTestId("engine-playback-status")).toHaveText(
      "Paused"
    );

    // Far past the move delay: no move while paused.
    await page.clock.runFor(10_000);
    await expect(page.getByTestId("turn-indicator")).toHaveText(
      "Paused · White to move"
    );
    await expect(page.getByTestId("last-move-indicator")).toHaveCount(0);

    await page.getByTestId("btn-engine-playback-toggle").click();
    await page.clock.resume();

    await expect(page.getByTestId("game-result-modal")).toBeVisible({
      timeout: 30_000,
    });
    await page.getByTestId("btn-close-result").click();

    await page.getByTestId("btn-export-pgn").click();
    const pgn = page.getByTestId("pgn-export-textarea");
    await expect(pgn).toHaveValue(/\[White "Alpha Engine"\]/);
    await expect(pgn).toHaveValue(/\[Black "Beta Engine"\]/);
    await expect(pgn).toHaveValue(/1\. Re8# 1-0/);
  });
});
