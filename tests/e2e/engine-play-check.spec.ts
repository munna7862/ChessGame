import { test, expect, type Page } from "@playwright/test";
import { execSync } from "node:child_process";
import { Chess } from "chess.js";
import { clickMove } from "./helpers/layoutFixtures";

/**
 * Phase 13 · Sprint 37: the owner's check (CHK-05), run in the browser
 * against the app with the real Stockfish 19 worker: a game against an Elo,
 * a Computer vs Computer game between a level and an Elo played to its end,
 * and the browser's memory afterwards.
 * Reference: docs/testing/test_cases_catalog_P13_S37.md (TC-P13S37-E2E-04, -05)
 */

async function plies(page: Page): Promise<number> {
  const text = (await page.getByTestId("move-count-badge").textContent()) ?? "";
  return Number.parseInt(text, 10) || 0;
}

async function currentFen(page: Page): Promise<string> {
  await page.getByTestId("btn-fen-workflow").click();
  const fen = (
    (await page.getByTestId("current-fen-display").textContent()) ?? ""
  ).trim();
  await page.getByTestId("btn-close-fen-modal").click();
  return fen;
}

/** Resident memory of the browser's processes, in MB (Linux runners). */
function browserRssMb(): number | null {
  try {
    const out = execSync("ps -eo rss=,comm=", { encoding: "utf8" });
    let kb = 0;
    for (const line of out.split("\n")) {
      const m = line.trim().match(/^(\d+)\s+(.*)$/);
      if (m && /chrom|headless_shell/i.test(m[2]!)) kb += Number(m[1]);
    }
    return kb > 0 ? Math.round(kb / 1024) : null;
  } catch {
    return null;
  }
}

test.describe("Engine play check (P13-S37, CHK-05 in the browser)", () => {
  test("TC-P13S37-E2E-04: twelve moves against Elo 1600, each answered by a legal reply, unless the game ends first", async ({
    page,
  }) => {
    test.setTimeout(150_000);
    await page.goto("/");
    await expect(page.getByTestId("chess-board")).toBeVisible();
    // Before the engine's worker starts (it starts with the first search).
    const rssBefore = browserRssMb();
    await page.getByTestId("btn-reset-game").click();
    await page.getByTestId("mode-human-vs-engine").click();
    await page.getByTestId("engine-strength-elo").click();
    await page.getByTestId("engine-elo-pick-1600").click();
    await page.getByTestId("btn-submit-new-game").click();
    await expect(page.getByTestId("player-rating-b")).toHaveText("Elo 1600");

    let answered = 0;
    let gameOver = false;
    while (answered < 12 && !gameOver) {
      const fen = await currentFen(page);
      const game = new Chess(fen);
      // A fixed, simple choice: a capture if there is one, else the first
      // move in the list; never a promotion (it would open a dialog).
      const moves = game.moves({ verbose: true }).filter((m) => !m.promotion);
      const pick = moves.find((m) => m.captured) ?? moves[0];
      expect(pick, `a move for White in ${fen}`).toBeDefined();
      const before = await plies(page);
      await clickMove(page, pick!.from, pick!.to);
      if (
        new Chess(fen)
          .move({ from: pick!.from, to: pick!.to })
          .san.endsWith("#")
      ) {
        gameOver = true;
        break;
      }
      // The engine's reply: one more ply, or the game ends on our move.
      await expect
        .poll(
          async () =>
            (await plies(page)) >= before + 2 ||
            (await page.getByTestId("game-result-modal").isVisible()),
          { timeout: 15_000 }
        )
        .toBe(true);
      if ((await plies(page)) >= before + 2) answered += 1;
      gameOver = await page.getByTestId("game-result-modal").isVisible();
    }
    const total = await plies(page);
    expect(
      answered === 12 || gameOver,
      `${answered} replies, game over: ${gameOver}`
    ).toBe(true);
    const rssAfter = browserRssMb();
    const memory =
      rssBefore !== null && rssAfter !== null
        ? `${rssAfter} MB (${rssAfter - rssBefore} MB more than before the engine started)`
        : "not measured";
    test.info().annotations.push(
      {
        type: "replies",
        description: `${answered} replies in ${total} plies`,
      },
      { type: "browser-rss", description: memory }
    );
    console.info(
      `TC-P13S37-E2E-04: ${answered} replies in ${total} plies, game over: ${gameOver}; browser processes ${memory}`
    );
  });

  test("TC-P13S37-E2E-05: Level 1 against Elo 1500 in Computer vs Computer plays to its end", async ({
    page,
  }) => {
    test.setTimeout(240_000);
    await page.goto("/");
    await page.getByTestId("btn-reset-game").click();
    await page.getByTestId("mode-engine-vs-engine").click();
    await page.getByTestId("white-strength-level").click();
    await page.getByTestId("select-white-difficulty").selectOption("1");
    await page.getByTestId("black-strength-elo").click();
    await page.getByTestId("black-elo-number").fill("1500");
    await page.getByTestId("btn-submit-new-game").click();
    await expect(page.getByTestId("player-rating-b")).toHaveText("Elo 1500");
    await page.getByTestId("btn-engine-speed-fast").click();

    // To the end, or 200 plies if neither side can finish it.
    await expect
      .poll(
        async () =>
          (await page.getByTestId("game-result-modal").isVisible()) ||
          (await plies(page)) >= 200,
        { timeout: 220_000, intervals: [1_000] }
      )
      .toBe(true);
    const total = await plies(page);
    const result = (await page.getByTestId("game-result-modal").isVisible())
      ? ((await page.getByTestId("game-result-title").textContent()) ?? "")
      : "no result within 200 plies";
    const rss = browserRssMb();
    test
      .info()
      .annotations.push(
        { type: "result", description: `${result} after ${total} plies` },
        { type: "browser-rss-mb", description: String(rss) }
      );
    console.info(
      `TC-P13S37-E2E-05 Level 1 vs Elo 1500: ${result} after ${total} plies; browser RSS ${rss} MB`
    );
    expect(total).toBeGreaterThanOrEqual(10);
  });
});
