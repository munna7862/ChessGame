import { test, expect, type Page } from "@playwright/test";
import {
  P1_PGN,
  P2_PGN,
  S1_MOVES,
  clickMove,
  importPgn,
  isInWindow,
  isMoveVisibleInList,
  openSavedEngineGame,
  pageMetrics,
  partsOutsidePanel,
} from "./helpers/layoutFixtures";

/**
 * Phase 13 · Sprint 35: layout guards.
 * They measure the layout instead of comparing pictures, so they need no
 * reference images. Each guards a defect found on 2026-12-20.
 * Reference: docs/testing/test_cases_catalog_P13_S35.md
 */

const DESKTOP_SIZES = [
  { width: 1920, height: 1080 },
  { width: 1440, height: 900 },
  { width: 1366, height: 768 },
  { width: 1200, height: 800 },
] as const;

const STACKED_SIZES = [
  { width: 1024, height: 768 },
  { width: 800, height: 600 },
] as const;

const LAST_PLY = S1_MOVES.length - 1;

/** The page fits the window and has not scrolled. */
async function expectPageFitsWindow(page: Page): Promise<void> {
  const m = await pageMetrics(page);
  expect(m.scrollY).toBe(0);
  expect(m.scrollHeight).toBeLessThanOrEqual(m.innerHeight);
}

async function expectInWindow(page: Page, testIds: string[]): Promise<void> {
  for (const id of testIds) {
    expect(await isInWindow(page, id), `${id} is in the window`).toBe(true);
  }
}

async function plies(page: Page): Promise<number> {
  const text = (await page.getByTestId("move-count-badge").textContent()) ?? "";
  return Number.parseInt(text, 10);
}

test.describe("Layout guards (P13-S35)", () => {
  for (const size of DESKTOP_SIZES) {
    test(`TC-P13S35-E2E-01: a long engine game fits the window at ${size.width}×${size.height}`, async ({
      page,
    }) => {
      test.setTimeout(60_000);
      await page.setViewportSize(size);
      await openSavedEngineGame(page);
      await expect(page.getByTestId("engine-playback-status")).toHaveText(
        "Paused"
      );
      await expect(page.getByTestId("move-count-badge")).toHaveText(
        `${S1_MOVES.length} plies`
      );

      await expectPageFitsWindow(page);
      await expectInWindow(page, [
        "app-header",
        "engine-playback-bar",
        "player-panel-w",
        "player-panel-b",
        "chess-board",
      ]);
      // The list scrolls smoothly to the last move.
      await expect.poll(() => isMoveVisibleInList(page, LAST_PLY)).toBe(true);

      // One engine move, then pause: the page stays where it is.
      await page.getByTestId("btn-engine-speed-fast").click();
      await page.getByTestId("btn-engine-playback-toggle").click();
      await expect
        .poll(() => plies(page), { timeout: 30_000 })
        .toBeGreaterThan(S1_MOVES.length);
      await page.getByTestId("btn-engine-playback-toggle").click();
      await expect(page.getByTestId("engine-playback-status")).toHaveText(
        "Paused"
      );
      const last = (await plies(page)) - 1;
      await expectPageFitsWindow(page);
      await expect.poll(() => isMoveVisibleInList(page, last)).toBe(true);
      await expectInWindow(page, ["app-header", "engine-playback-bar"]);

      // Stepping to the start and back to the end moves only the list.
      await page.getByTestId("history-btn-start").click();
      await expect(page.getByTestId("history-review-banner")).toBeVisible();
      await expectPageFitsWindow(page);
      await page.getByTestId("history-btn-live").click();
      await expect(page.getByTestId("history-review-banner")).toHaveCount(0);
      await expectPageFitsWindow(page);
      await expect.poll(() => isMoveVisibleInList(page, last)).toBe(true);
    });
  }

  for (const size of [
    { width: 1366, height: 768 },
    { width: 1200, height: 800 },
  ]) {
    test(`TC-P13S35-E2E-02: a two-player game with captures fits the window at ${size.width}×${size.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await page.goto("/");
      await importPgn(page, P1_PGN);
      await expect(page.getByTestId("move-count-badge")).toHaveText("31 plies");
      await page.evaluate(() => window.scrollTo(0, 0));

      // Black's reply 16... Nxb8, played with the mouse.
      await clickMove(page, "d7", "b8");
      await expect(page.getByTestId("move-count-badge")).toHaveText("32 plies");
      await expectPageFitsWindow(page);
      await expect.poll(() => isMoveVisibleInList(page, 31)).toBe(true);
      await expectInWindow(page, ["app-header", "player-panel-b"]);
      // A long name, captures, Check and the clock share one line.
      for (const color of ["w", "b"] as const) {
        expect(
          await partsOutsidePanel(page, color),
          `player panel ${color}`
        ).toEqual([]);
      }
      const heights = await Promise.all(
        (["w", "b"] as const).map(
          async (c) =>
            (await page.getByTestId(`player-panel-${c}`).boundingBox())
              ?.height ?? 0
        )
      );
      expect(heights[1]).toBe(heights[0]);

      // A finished game adds View Result and Game Analysis.
      await importPgn(page, P2_PGN);
      const result = page.getByTestId("game-result-modal");
      if (await result.isVisible()) {
        await page.getByTestId("btn-close-result").click();
      }
      await expect(page.getByTestId("btn-view-result")).toBeVisible();
      await expect(page.getByTestId("move-count-badge")).toHaveText("33 plies");
      await expectPageFitsWindow(page);
      await expect.poll(() => isMoveVisibleInList(page, 32)).toBe(true);
    });
  }

  for (const size of STACKED_SIZES) {
    test(`TC-P13S35-E2E-03: moves do not scroll the page at ${size.width}×${size.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await page.goto("/");
      await page.evaluate(() => window.scrollTo(0, 0));
      const boardTop = async () =>
        (await page.getByTestId("chess-board").boundingBox())?.y;
      const before = await boardTop();

      const moves: [string, string][] = [
        ["e2", "e4"],
        ["e7", "e5"],
        ["g1", "f3"],
        ["b8", "c6"],
      ];
      for (const [i, [from, to]] of moves.entries()) {
        await clickMove(page, from, to);
        await expect(page.getByTestId("move-count-badge")).toHaveText(
          `${i + 1} ${i === 0 ? "ply" : "plies"}`
        );
        const m = await pageMetrics(page);
        expect(m.scrollY).toBe(0);
        expect(await boardTop()).toBe(before);
      }
    });
  }

  const DIALOG_SIZES = [
    { width: 1920, height: 1080 },
    { width: 1200, height: 800 },
    { width: 800, height: 600 },
  ] as const;

  /** Opening buttons and the dialogs they open. */
  const DIALOGS = [
    ["btn-reset-game", "new-game-modal"],
    ["btn-open-settings", "settings-modal"],
    ["btn-open-shortcuts", "shortcuts-modal"],
    ["btn-open-about", "about-modal"],
    ["btn-import-pgn", "pgn-import-modal"],
    ["btn-fen-workflow", "fen-modal"],
    ["btn-export-pgn", "pgn-export-modal"],
    ["btn-open-training", "coordinate-trainer-modal"],
    ["btn-open-endgame-training", "endgame-trainer-modal"],
    ["btn-open-puzzles", "puzzles-modal"],
  ] as const;

  for (const size of DIALOG_SIZES) {
    test(`TC-P13S35-E2E-04: dialogs open at their top and fit at ${size.width}×${size.height}`, async ({
      page,
    }) => {
      test.setTimeout(60_000);
      await page.setViewportSize(size);
      await page.goto("/");

      // New Game in each mode: title, mode choice and Start Game in view.
      await page.getByTestId("btn-reset-game").click();
      for (const mode of [
        "mode-human-vs-human",
        "mode-human-vs-engine",
        "mode-engine-vs-engine",
      ]) {
        await page.getByTestId(mode).click();
        await expectInWindow(page, [
          "new-game-modal",
          "btn-close-modal",
          "mode-human-vs-human",
          "mode-engine-vs-engine",
          "btn-cancel-new-game",
          "btn-submit-new-game",
        ]);
      }
      await page.keyboard.press("Escape");
      await expect(page.getByTestId("new-game-modal")).toHaveCount(0);

      // Reopened, it starts at its top with the selected mode focused.
      await page.getByTestId("btn-reset-game").click();
      await expect(page.getByTestId("mode-human-vs-human")).toBeFocused();
      await expectInWindow(page, [
        "mode-human-vs-human",
        "btn-submit-new-game",
      ]);
      await page.keyboard.press("Escape");

      for (const [opener, dialog] of DIALOGS) {
        await page.getByTestId(opener).click();
        await expect(page.getByTestId(dialog)).toBeVisible();
        await expectInWindow(page, [dialog]);
        const unreachable = await page.getByTestId(dialog).evaluate((root) => {
          const out: string[] = [];
          for (const el of Array.from(
            root.querySelectorAll<HTMLElement>(
              "button:not([disabled]), input, select, textarea"
            )
          )) {
            const r = el.getBoundingClientRect();
            if (r.width === 0) continue;
            const inWindow = r.top >= -1 && r.bottom <= window.innerHeight + 1;
            let scroller: HTMLElement | null = el.parentElement;
            let inScrollArea = false;
            while (scroller && scroller !== root.parentElement) {
              const style = getComputedStyle(scroller);
              if (
                scroller.scrollHeight > scroller.clientHeight + 1 &&
                ["auto", "scroll"].includes(style.overflowY)
              ) {
                inScrollArea = true;
                break;
              }
              scroller = scroller.parentElement;
            }
            if (!inWindow && !inScrollArea) {
              out.push(el.getAttribute("data-testid") ?? el.textContent ?? "");
            }
          }
          return out;
        });
        expect(unreachable, `${dialog}: controls out of reach`).toEqual([]);

        if (dialog === "settings-modal") {
          const clipped = await page
            .locator(".settings-tabs-nav")
            .evaluate((nav) => nav.scrollHeight > nav.clientHeight);
          expect(clipped, "the Settings tabs are clipped").toBe(false);
        }
        await page.keyboard.press("Escape");
        await expect(page.getByTestId(dialog)).toHaveCount(0);
      }
    });
  }

  for (const size of [...DESKTOP_SIZES, ...STACKED_SIZES]) {
    test(`TC-P13S35-E2E-05: nothing scrolls sideways at ${size.width}×${size.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await page.goto("/");
      await expect(page.getByTestId("chess-board")).toBeVisible();
      let m = await pageMetrics(page);
      expect(m.scrollWidth).toBeLessThanOrEqual(m.innerWidth);

      await openSavedEngineGame(page);
      m = await pageMetrics(page);
      expect(m.scrollWidth).toBeLessThanOrEqual(m.innerWidth);
    });
  }
});
