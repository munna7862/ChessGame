import { test, expect, type Page } from "@playwright/test";
import { clickMove, isInWindow, pageMetrics } from "./helpers/layoutFixtures";

/**
 * Phase 13 · Sprint 39: the game library.
 * Reference: docs/testing/test_cases_catalog_P13_S39.md
 * (TC-P13S39-E2E-01 to -03)
 */

const LIBRARY_KEY = "chessforge_library_v1";
const DAY = 24 * 60 * 60 * 1000;
const T0 = Date.UTC(2026, 0, 1, 12, 0);

const FOOLS_MATE: [string, string][] = [
  ["f2", "f3"],
  ["e7", "e5"],
  ["g2", "g4"],
  ["d8", "h4"],
];

/** A library of `count` short games with fixed dates; game 0 is the oldest. */
function seededLibrary(count: number): string {
  const entries = [];
  for (let i = count - 1; i >= 0; i--) {
    const time = T0 + i * DAY;
    entries.push({
      id: `seed-${i}`,
      savedAt: time,
      startedAt: time - 600_000,
      endedAt: time,
      mode: i % 3 === 0 ? "human_vs_human" : "human_vs_engine",
      variant: "standard",
      players:
        i % 3 === 0
          ? {
              w: { name: `Friend ${i}`, type: "human" },
              b: { name: "You", type: "human" },
            }
          : {
              w: { name: "You", type: "human" },
              b: {
                name: "Stockfish",
                type: "engine",
                elo: 1400 + (i % 10) * 100,
              },
            },
      result: i % 4 === 0 ? "1/2-1/2" : i % 2 === 0 ? "1-0" : "0-1",
      termination: i % 4 === 0 ? "draw_agreement" : "resigned",
      plies: 20 + (i % 40),
      eco: i % 2 === 0 ? "C20" : "B20",
      opening: i % 2 === 0 ? "King's Pawn Game" : "Sicilian Defense",
      hintsUsed: { w: 0, b: 0 },
      starred: false,
      pgn: `[Event "Seed ${i}"]\n[Result "*"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3 Nb8 10. d4 Nbd7 *`,
    });
  }
  return JSON.stringify({ version: 1, entries });
}

async function seed(page: Page, library: string): Promise<void> {
  await page.addInitScript(
    ([key, value]) => {
      if (!window.sessionStorage.getItem("seeded")) {
        window.localStorage.setItem(key, value);
        window.sessionStorage.setItem("seeded", "1");
      }
    },
    [LIBRARY_KEY, library] as const
  );
}

test.describe("Game library (P13-S39)", () => {
  test("TC-P13S39-E2E-01: a finished game is in the library, opens with Ctrl+L and reopens with its moves", async ({
    page,
  }) => {
    await page.goto("/");
    for (const [from, to] of FOOLS_MATE) {
      await clickMove(page, from, to);
    }
    await expect(page.getByTestId("game-result-modal")).toBeVisible();
    await page.getByTestId("btn-close-result").click();

    await page.getByTestId("btn-open-library").click();
    const dialog = page.getByTestId("library-modal");
    await expect(dialog.getByTestId("library-count")).toHaveText("1 game");
    await expect(dialog.locator("tbody tr")).toHaveCount(1);
    await expect(dialog.locator("tbody tr")).toContainText("Checkmate");
    await page.getByTestId("btn-close-library").click();

    await page.keyboard.press("Control+l");
    await expect(page.getByTestId("library-modal")).toBeVisible();
    await page.locator("[data-testid^='library-open-']").click();
    await expect(page.getByTestId("library-banner")).toContainText(
      "From your library: White vs Black"
    );
    await expect(page.getByTestId("move-count-badge")).toHaveText("4 plies");
    await expect(page.getByTestId("move-history-panel")).toContainText("Qh4#");
  });

  test("TC-P13S39-E2E-02: 500 games render quickly, filter, and a new game removes the oldest", async ({
    page,
  }) => {
    await seed(page, seededLibrary(500));
    await page.goto("/");
    await expect(page.getByTestId("chess-board")).toBeVisible();

    // The click handler renders the dialog synchronously (a discrete event).
    const renderMs = await page.evaluate(() => {
      const button = document.querySelector<HTMLButtonElement>(
        "[data-testid='btn-open-library']"
      );
      const t0 = performance.now();
      button?.click();
      const rows = document.querySelectorAll(
        "[data-testid='library-table'] tbody tr"
      ).length;
      const ms = performance.now() - t0;
      return rows === 500 ? ms : -rows;
    });
    test.info().annotations.push({
      type: "library-render-ms",
      description: renderMs.toFixed(1),
    });
    console.info(`TC-P13S39-E2E-02 library render: ${renderMs.toFixed(1)} ms`);
    expect(renderMs).toBeGreaterThan(0);
    expect(renderMs).toBeLessThan(100);

    const dialog = page.getByTestId("library-modal");
    await expect(dialog.getByTestId("library-count")).toHaveText("500 games");
    await dialog.getByTestId("library-filter-opening").fill("sicil");
    await expect(dialog.getByTestId("library-count")).toHaveText(
      "500 games, 250 shown"
    );
    await dialog.getByTestId("library-filter-opening").fill("");
    await page.getByTestId("btn-close-library").click();

    for (const [from, to] of FOOLS_MATE) {
      await clickMove(page, from, to);
    }
    await expect(
      page.getByText(
        "Game saved to your library. To make room, the 1 oldest unstarred game was removed."
      )
    ).toBeVisible();
    const stored = await page.evaluate(
      (key) => JSON.parse(window.localStorage.getItem(key) ?? "{}"),
      LIBRARY_KEY
    );
    expect(stored.entries).toHaveLength(500);
    expect(stored.entries.some((e: { id: string }) => e.id === "seed-0")).toBe(
      false
    );
  });

  for (const size of [
    { width: 800, height: 600 },
    { width: 1200, height: 800 },
    { width: 1920, height: 1080 },
  ]) {
    test(`TC-P13S39-E2E-03: the dialog and the dock fit at ${size.width}×${size.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await seed(page, seededLibrary(40));
      await page.goto("/");

      // No label in the three-column block is clipped.
      const clipped = await page.evaluate(() => {
        const out: string[] = [];
        document
          .querySelectorAll(
            ".game-action-dock__util-pair .game-action-dock__util-btn"
          )
          .forEach((button) => {
            const label = button.querySelector("span:last-child");
            if (!(label instanceof HTMLElement)) return;
            if (
              label.scrollWidth > label.clientWidth + 1 ||
              button.scrollWidth > button.clientWidth + 1
            ) {
              out.push(label.textContent ?? "");
            }
          });
        return out;
      });
      expect(clipped).toEqual([]);
      const pairRows = await page.evaluate(() => {
        const tops = new Set<number>();
        document
          .querySelectorAll(".game-action-dock__util-pair > button")
          .forEach((b) => tops.add(Math.round(b.getBoundingClientRect().top)));
        return tops.size;
      });
      expect(pairRows).toBe(size.width <= 520 ? 3 : 2);

      await page.getByTestId("btn-open-library").click();
      await expect(page.getByTestId("library-modal")).toBeVisible();
      for (const id of [
        "library-modal",
        "btn-close-library",
        "btn-library-export-shown",
      ]) {
        expect(await isInWindow(page, id), `${id} is in the window`).toBe(true);
      }
      const m = await pageMetrics(page);
      expect(m.scrollWidth).toBeLessThanOrEqual(m.innerWidth);
      await page.getByTestId("btn-close-library").click();

      if (size.width === 800) {
        await page.getByTestId("btn-open-settings").click();
        await page.getByTestId("tab-gameplay").click();
        await page.getByTestId("switch-library-cvc").scrollIntoViewIfNeeded();
        await expect(page.getByTestId("switch-library-cvc")).toBeVisible();
        expect(await isInWindow(page, "btn-done-settings")).toBe(true);
      }
    });
  }
});
