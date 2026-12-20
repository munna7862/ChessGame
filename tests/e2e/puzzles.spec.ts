import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

/**
 * Phase 13 · Sprint 34: Puzzle Mode
 * Reference: docs/testing/test_cases_catalog_P13_S34.md (TC-P13S34-E2E-01)
 *
 * The page's date is fixed, so the daily puzzle is known. Its line comes from
 * the bundled puzzle file; the test waits on the page, never on time.
 */

interface BundledPuzzle {
  readonly id: string;
  readonly moves: readonly string[];
}

interface BundledPuzzleFile {
  readonly puzzles: readonly BundledPuzzle[];
}

function bundledPuzzles(): readonly BundledPuzzle[] {
  const file = JSON.parse(
    readFileSync("src/domain/puzzles/puzzles.json", "utf8")
  ) as BundledPuzzleFile;
  return file.puzzles;
}

function plies(count: number): string {
  return count === 1 ? "1 ply" : `${count} plies`;
}

async function playUci(page: Page, uci: string): Promise<void> {
  await page.getByTestId(`board-square-${uci.slice(0, 2)}`).click();
  await page.getByTestId(`board-square-${uci.slice(2, 4)}`).click();
  const promotion = uci.slice(4, 5);
  if (promotion !== "") {
    await page.getByTestId(`promotion-choice-${promotion}`).click();
  }
}

test.describe("Puzzles", () => {
  test("TC-P13S34-E2E-01: solve the daily puzzle, and the stats keep it after a reload", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.clock.setFixedTime(new Date(2026, 11, 19, 12, 0));
    await page.goto("/");

    await page.getByTestId("btn-open-puzzles").click();
    await expect(page.getByTestId("puzzles-modal")).toBeVisible();
    await expect(page.getByTestId("puzzle-stat-solved")).toHaveText("0");
    const label =
      (await page.getByTestId("puzzle-daily-id").textContent()) ?? "";
    const id = label.replace("Puzzle ", "").trim();
    const puzzle = bundledPuzzles().find((p) => p.id === id);
    if (puzzle === undefined) throw new Error(`daily puzzle ${id} not found`);

    await page.getByTestId("btn-start-daily-puzzle").click();
    await expect(page.getByTestId("puzzles-modal")).toHaveCount(0);
    await expect(page.getByTestId("puzzle-bar-title")).toHaveText(
      `Daily puzzle · ${id}`
    );
    const badge = page.getByTestId("move-count-badge");
    const message = page.getByTestId("puzzle-bar-message");

    // The app plays the first move of the line, then each reply.
    for (let ply = 1; ply < puzzle.moves.length; ply += 2) {
      await expect(badge).toHaveText(plies(ply));
      await expect(message).toHaveText(/^Find the best move|^Correct/);
      const move = puzzle.moves[ply];
      if (move === undefined) throw new Error("line ended early");
      await playUci(page, move);
      await expect(badge).toHaveText(plies(ply + 1));
    }

    await expect(message).toHaveText("Solved!");
    await expect(page.getByTestId("game-result-modal")).toHaveCount(0);

    await page.getByTestId("btn-open-puzzles").click();
    await expect(page.getByTestId("puzzle-stat-solved")).toHaveText("1");
    await expect(page.getByTestId("puzzle-stat-streak")).toHaveText("1");
    await expect(page.getByTestId("puzzle-daily-mark")).toHaveText("✓ Solved");

    // The finished puzzle comes back as an ordinary game.
    await page.reload();
    await page.getByTestId("btn-continue-game").click();
    await expect(page.getByTestId("puzzle-bar")).toHaveCount(0);
    await expect(badge).toHaveText(plies(puzzle.moves.length));
    await page.getByTestId("btn-open-puzzles").click();
    await expect(page.getByTestId("puzzle-stat-solved")).toHaveText("1");
    await expect(page.getByTestId("puzzle-stat-tried")).toHaveText("1");
    await expect(page.getByTestId("puzzle-daily-mark")).toHaveText("✓ Solved");
  });
});
