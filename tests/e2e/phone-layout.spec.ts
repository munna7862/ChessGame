import { test, expect, type Page } from "@playwright/test";
import { seedLibrary, seededLibrary } from "./helpers/libraryFixtures";
import {
  P1_PGN,
  S1_MOVES,
  S1_SAVED_AT,
  openSavedEngineGame,
  pageMetrics,
  isInWindow,
  savedGameState,
  seedSavedGame,
} from "./helpers/layoutFixtures";

/**
 * Phase 14 · Sprint 02: the phone's play screen. Like the Windows layout
 * guards, these measure the page instead of comparing pictures.
 * Reference: docs/testing/test_cases_catalog_P14_S02.md
 */

const PORTRAIT = [
  // 360×640 less a status bar and navigation buttons.
  { width: 360, height: 568 },
  { width: 360, height: 640 },
  { width: 360, height: 800 },
  { width: 412, height: 915 },
  // An unfolded folding phone.
  { width: 673, height: 841 },
] as const;

const LANDSCAPE = [
  { width: 640, height: 360 },
  { width: 844, height: 390 },
] as const;

const SIZES = [...PORTRAIT, ...LANDSCAPE];

/** On the first screen in every game. */
const PLAY_SCREEN = [
  "chess-board-wrapper",
  "player-panel-w",
  "player-panel-b",
  "move-strip",
  "btn-reset-game",
  "btn-undo-move",
  "btn-hint",
  "btn-open-phone-menu",
];

test.use({ hasTouch: true, isMobile: true });

async function boardWidth(page: Page): Promise<number> {
  const box = await page.getByTestId("chess-board-wrapper").boundingBox();
  if (!box) throw new Error("the board is not rendered");
  expect(Math.abs(box.width - box.height)).toBeLessThanOrEqual(1);
  return box.width;
}

/** A square itself, without the board's border. */
async function squareWidth(page: Page): Promise<number> {
  await boardWidth(page);
  const box = await page.getByTestId("board-square-d4").boundingBox();
  if (!box) throw new Error("the board is not rendered");
  return box.width;
}

async function expectOnFirstScreen(page: Page, ids: string[]): Promise<void> {
  const m = await pageMetrics(page);
  expect(m.scrollY).toBe(0);
  expect(m.scrollWidth).toBe(m.innerWidth);
  for (const id of ids) {
    expect(await isInWindow(page, id), `${id} is on the first screen`).toBe(
      true
    );
  }
  // Nothing on the first screen lies over anything else.
  const overlaps = await page.getByTestId("board-section").evaluate((el) => {
    const boxes = Array.from(el.children)
      .map((child) => ({
        name: child.getAttribute("data-testid") ?? child.className,
        rect: child.getBoundingClientRect(),
      }))
      .filter(({ rect }) => rect.width > 1 && rect.height > 1);
    return boxes.flatMap((a, i) =>
      boxes
        .slice(i + 1)
        .filter(
          (b) =>
            a.rect.left < b.rect.right - 1 &&
            b.rect.left < a.rect.right - 1 &&
            a.rect.top < b.rect.bottom - 1 &&
            b.rect.top < a.rect.bottom - 1
        )
        .map((b) => `${a.name} and ${b.name}`)
    );
  });
  expect(overlaps).toEqual([]);
}

function isLatestMoveShown(page: Page): Promise<boolean> {
  return page.getByTestId("strip-move-59").evaluate((el) => {
    const move = el.getBoundingClientRect();
    const list = el.closest(".move-strip__moves")?.getBoundingClientRect();
    return (
      list !== undefined &&
      move.top >= list.top - 1 &&
      move.bottom <= list.bottom + 1
    );
  });
}

/** Parts of a player's panel that stick out of it or lie over each other. */
function troubleInPanel(page: Page, color: "w" | "b"): Promise<string[]> {
  return page.getByTestId(`player-panel-${color}`).evaluate((panel) => {
    const p = panel.getBoundingClientRect();
    const parts = Array.from(
      panel.querySelectorAll<HTMLElement>(
        [
          ".player-panel__avatar",
          ".player-panel__name",
          ".player-panel__rating",
          ".captured-pieces-tray__list",
          ".captured-pieces-tray__advantage",
          ".player-panel__check-indicator",
          ".player-panel__thinking-indicator",
          ".clock-display",
        ].join(",")
      )
    )
      .map((el) => ({
        name: el.className.split(" ")[0] ?? el.tagName,
        rect: el.getBoundingClientRect(),
      }))
      .filter(({ rect }) => rect.width > 0);
    const outside = parts
      .filter(
        ({ rect }) =>
          rect.left < p.left ||
          rect.right > p.right ||
          rect.top < p.top ||
          rect.bottom > p.bottom
      )
      .map(({ name }) => `${name} is outside`);
    const over = parts.flatMap((a, i) =>
      parts
        .slice(i + 1)
        .filter(
          (b) =>
            a.rect.left < b.rect.right - 1 && b.rect.left < a.rect.right - 1
        )
        .map((b) => `${a.name} is over ${b.name}`)
    );
    return [...outside, ...over];
  });
}

/** A two-player game of 60 plies, continued from storage. */
async function openLongGame(
  page: Page,
  settings: Readonly<Record<string, unknown>> = {}
): Promise<void> {
  await seedSavedGame(
    page,
    savedGameState({
      id: "phone-long-game",
      mode: "human_vs_human",
      moves: S1_MOVES,
      white: { name: "White", type: "human" },
      black: { name: "Black", type: "human" },
      settings,
    })
  );
  await page.goto("/");
  await page.getByTestId("btn-continue-game").tap();
  await expect(page.getByTestId("strip-move-59")).toBeVisible();
}

/** The app's settings, with no saved game. */
async function seedSettings(
  page: Page,
  settings: Readonly<Record<string, unknown>>
): Promise<void> {
  await seedSavedGame(
    page,
    JSON.stringify({
      version: 1,
      updatedAt: S1_SAVED_AT,
      settings,
      metadata: {},
    })
  );
}

/** 59 plies against the computer, continued on the computer's move. */
async function openSavedGameAgainstComputer(
  page: Page,
  minutesLeft?: number
): Promise<void> {
  await seedSavedGame(
    page,
    savedGameState({
      id: "phone-engine-game",
      mode: "human_vs_engine",
      moves: S1_MOVES.slice(0, 59),
      white: { name: "Player", type: "human" },
      black: { name: "Stockfish", type: "engine" },
      minutesLeft,
    })
  );
  await page.goto("/");
  await page.getByTestId("btn-continue-game").tap();
}

test.describe("Phone play screen (P14-S02)", () => {
  for (const size of SIZES) {
    const at = `${size.width}×${size.height}`;
    const isPortrait = size.height > size.width;

    test(`TC-P14S02-E2E-01: a new game fits one screen at ${at}`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await page.goto("/");
      await expect(page.getByTestId("app-header")).toHaveCount(0);
      await expectOnFirstScreen(page, PLAY_SCREEN);
      const width = await boardWidth(page);
      if (isPortrait) {
        // The board takes the width, so the squares are finger-sized.
        const most = Math.min(size.width - 8, size.height - 212);
        expect(width).toBeGreaterThanOrEqual(most - 4);
        expect(await squareWidth(page)).toBeGreaterThanOrEqual(42);
      } else {
        expect(width).toBeGreaterThanOrEqual(size.height - 12);
      }
    });

    test(`TC-P14S02-E2E-02: a 60-ply game and its review fit one screen at ${at}`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await openLongGame(page);
      await expectOnFirstScreen(page, PLAY_SCREEN);
      // The latest move is in the strip's visible part.
      await expect.poll(() => isLatestMoveShown(page)).toBe(true);
      for (const color of ["w", "b"] as const) {
        expect(await troubleInPanel(page, color)).toEqual([]);
      }

      await page.getByTestId("strip-btn-prev").tap();
      await expect(page.getByTestId("history-review-banner")).toContainText(
        "Reviewing ply 59 of 60"
      );
      await expectOnFirstScreen(page, [...PLAY_SCREEN, "board-status-bar"]);
      expect(await squareWidth(page)).toBeGreaterThanOrEqual(34);
      await page.getByTestId("strip-btn-next").tap();
      await expect(page.getByTestId("history-review-banner")).toHaveCount(0);
    });

    test(`TC-P14S02-E2E-03: Computer vs Computer with the evaluation bar fits at ${at}`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await openSavedEngineGame(page, { showEvalBar: true });
      await expect(page.getByTestId("evaluation-bar")).toBeVisible();
      await expectOnFirstScreen(page, [
        "engine-playback-bar",
        "evaluation-bar",
        "chess-board-wrapper",
        "player-panel-w",
        "player-panel-b",
        "move-strip",
        "btn-open-phone-menu",
      ]);
      expect(await squareWidth(page)).toBeGreaterThanOrEqual(35);
    });

    test(`TC-P14S02-E2E-04: a puzzle and a drill fit at ${at}`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await page.goto("/");
      await page.getByTestId("btn-open-phone-menu").tap();
      await page.getByTestId("btn-open-puzzles").tap();
      await page.getByTestId("btn-start-daily-puzzle").tap();
      await expectOnFirstScreen(page, [
        "puzzle-bar",
        "chess-board-wrapper",
        "move-strip",
        "btn-open-phone-menu",
      ]);
      expect(await squareWidth(page)).toBeGreaterThanOrEqual(39);

      await page.getByTestId("btn-puzzle-exit").tap();
      await page.getByTestId("btn-open-phone-menu").tap();
      await page.getByTestId("btn-open-endgame-training").tap();
      await page.getByTestId("drill-option-kqk").tap();
      await page.getByTestId("btn-start-drill").tap();
      await expect(page.getByTestId("drill-goal-text")).toBeVisible();
      await expectOnFirstScreen(page, [
        "chess-board-wrapper",
        "move-strip",
        "btn-open-phone-menu",
      ]);
      expect(await squareWidth(page)).toBeGreaterThanOrEqual(39);
    });
  }

  test("TC-P14S02-E2E-05: play, ask for a hint and take a move back by touch", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto("/");
    await page.getByTestId("btn-reset-game").tap();
    await page.getByTestId("mode-human-vs-engine").tap();
    await page.getByTestId("btn-submit-new-game").tap();
    await page.getByTestId("board-square-e2").tap();
    await page.getByTestId("board-square-e4").tap();
    await expect(page.getByTestId("strip-move-1")).toBeVisible({
      timeout: 15_000,
    });

    const before = await boardWidth(page);
    await page.getByTestId("btn-hint").tap();
    await expect(page.getByTestId("hint-card")).toBeVisible({
      timeout: 15_000,
    });
    expect(await isInWindow(page, "hint-card")).toBe(true);
    expect(await boardWidth(page)).toBe(before);

    await page.getByTestId("btn-undo-move").tap();
    await expect(page.getByTestId("strip-move-1")).toHaveCount(0);
  });

  test("TC-P14S02-E2E-09: a running clock fits its panel at 360×568", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 568 });
    await page.goto("/");
    await page.getByTestId("btn-reset-game").tap();
    await page.getByTestId("preset-10---0--rapid-").tap();
    await page.getByTestId("btn-submit-new-game").tap();
    await page.getByTestId("board-square-e2").tap();
    await page.getByTestId("board-square-e4").tap();
    await expect(page.getByTestId("clock-display-b")).toBeVisible();
    await expect(page.getByTestId("clock-display-w")).toBeVisible();
    for (const color of ["w", "b"] as const) {
      expect(await troubleInPanel(page, color)).toEqual([]);
    }
    await expectOnFirstScreen(page, PLAY_SCREEN);
  });

  test("TC-P14S02-E2E-06: the full move list is below, and choosing a move shows the board", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await openLongGame(page);
    await page.getByTestId("strip-btn-all").tap();
    await expect.poll(() => isInWindow(page, "move-history-panel")).toBe(true);
    expect((await pageMetrics(page)).scrollY).toBeGreaterThan(0);
    await page.getByTestId("move-cell-59").tap();
    await expect.poll(async () => (await pageMetrics(page)).scrollY).toBe(0);
  });

  test("TC-P14S02-E2E-07: turning the phone keeps the game, and a wide window has the Windows layout", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 412, height: 915 });
    await openLongGame(page);
    await page.setViewportSize({ width: 915, height: 412 });
    await expectOnFirstScreen(page, PLAY_SCREEN);
    await expect.poll(() => isLatestMoveShown(page)).toBe(true);
    await page.setViewportSize({ width: 1200, height: 800 });
    await expect(page.getByTestId("app-header")).toBeVisible();
    await expect(page.getByTestId("move-strip")).toHaveCount(0);
    await expect(page.getByTestId("move-cell-59")).toBeVisible();
  });

  test("TC-P14S02-E2E-08: an imported game played blindfold fits at 360×800", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/");
    await page.getByTestId("btn-open-phone-menu").tap();
    await page.getByTestId("btn-import-pgn").tap();
    await page.getByTestId("pgn-import-textarea").fill(P1_PGN);
    await page.getByTestId("btn-confirm-import-pgn").tap();
    await expect(page.getByTestId("strip-move-30")).toBeVisible();
    await page.getByTestId("btn-open-phone-menu").tap();
    await page.getByTestId("btn-toggle-blindfold").tap();
    await expect(page.getByTestId("blindfold-bar")).toBeVisible();
    await expectOnFirstScreen(page, [...PLAY_SCREEN, "blindfold-bar"]);
  });

  for (const size of [
    { width: 360, height: 568 },
    { width: 412, height: 915 },
    { width: 640, height: 360 },
  ]) {
    const at = `${size.width}×${size.height}`;

    test(`TC-P14S02-E2E-10: a library game studied with engine lines fits at ${at}`, async ({
      page,
    }) => {
      // The library itself is made for a phone on its side in Sprint 3.
      await page.setViewportSize({ width: 360, height: 640 });
      await seedLibrary(page, seededLibrary(1));
      await seedSettings(page, { engineLines: 3, showEvalBar: true });
      await page.goto("/");
      await page.getByTestId("btn-open-phone-menu").tap();
      await page.getByTestId("btn-open-library").tap();
      await page.getByTestId("library-open-seed-0").tap();
      await expect(page.getByTestId("library-banner")).toBeVisible();
      await page.setViewportSize(size);
      await page.getByTestId("strip-btn-prev").tap();
      await expect(page.getByTestId("history-review-banner")).toBeVisible();
      await expect(page.locator(".engine-lines__row").first()).toBeVisible({
        timeout: 15_000,
      });
      await expectOnFirstScreen(page, [
        "library-banner",
        "board-status-bar",
        "chess-board-wrapper",
        "engine-lines-panel",
        "move-strip",
        "btn-open-phone-menu",
      ]);
      expect(await squareWidth(page)).toBeGreaterThanOrEqual(30);
    });

    test(`TC-P14S02-E2E-11: an engine error can be answered at ${at}`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await page.route("**/vendor/stockfish/**", (route) => route.abort());
      await openSavedGameAgainstComputer(page);
      await expect(page.getByTestId("engine-error-banner")).toBeVisible({
        timeout: 20_000,
      });
      for (const id of [
        "btn-engine-restart",
        "btn-engine-fallback-2p",
        "btn-engine-dismiss-error",
        "btn-open-phone-menu",
      ]) {
        expect(await isInWindow(page, id), id).toBe(true);
      }
      // A plain touch where the button is: tap() may scroll the page first,
      // and this is about what the page does by itself.
      const answer = await page
        .getByTestId("btn-engine-fallback-2p")
        .boundingBox();
      if (!answer) throw new Error("the answer is not rendered");
      await page.touchscreen.tap(
        answer.x + answer.width / 2,
        answer.y + answer.height / 2
      );
      await expect(page.getByTestId("engine-error-banner")).toHaveCount(0);
      await expectOnFirstScreen(page, PLAY_SCREEN);
    });
  }

  test("TC-P14S02-E2E-12: the panel holds many captures, a clock and a computer that thinks at 360×568", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 568 });
    // The engine never answers, so it is thinking for as long as this looks.
    await page.route("**/vendor/stockfish/*.wasm", () => undefined);
    await openSavedGameAgainstComputer(page, 85);
    await expect(page.getByTestId("player-thinking-b")).toBeVisible();
    await expect(page.getByTestId("clock-display-b")).toBeVisible();
    for (const color of ["w", "b"] as const) {
      expect(await troubleInPanel(page, color)).toEqual([]);
    }
  });

  test("TC-P14S02-E2E-13: a check does not move the board", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 568 });
    await page.goto("/");
    const play = async (from: string, to: string) => {
      await page.getByTestId(`board-square-${from}`).tap();
      await page.getByTestId(`board-square-${to}`).tap();
    };
    await play("e2", "e4");
    await play("f7", "f6");
    const board = page.getByTestId("chess-board-wrapper");
    const before = await board.boundingBox();
    await play("d1", "h5");
    await expect(page.getByTestId("player-check-b")).toBeVisible();
    expect(await board.boundingBox()).toEqual(before);
    expect(await troubleInPanel(page, "b")).toEqual([]);
  });

  for (const size of [
    { width: 360, height: 640 },
    { width: 412, height: 915 },
    { width: 640, height: 360 },
  ]) {
    test(`TC-P14S02-E2E-14: nothing moves while turns are played at ${size.width}×${size.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await page.goto("/");
      await page.getByTestId("btn-reset-game").tap();
      await page.getByTestId("mode-human-vs-engine").tap();
      await page.getByTestId("preset-10---0--rapid-").tap();
      await page.getByTestId("btn-submit-new-game").tap();
      await expect(page.getByTestId("new-game-modal")).toHaveCount(0);

      // Every frame's place of the page and of the parts of the first screen.
      await page.evaluate(() => {
        const places = new Set<string>();
        (window as unknown as { places: Set<string> }).places = places;
        const look = () => {
          const parts = [
            "chess-board-wrapper",
            "player-panel-w",
            "player-panel-b",
            "move-strip",
            "phone-action-bar",
          ].map((id) => {
            const r = document
              .querySelector(`[data-testid="${id}"]`)
              ?.getBoundingClientRect();
            return r
              ? `${id} ${[r.left, r.top, r.width, r.height].map(Math.round).join(",")}`
              : `${id} missing`;
          });
          places.add([`page ${window.scrollY}`, ...parts].join("; "));
          requestAnimationFrame(look);
        };
        look();
      });
      let ply = 0;
      for (const [from, to] of [
        ["a2", "a3"],
        ["h2", "h3"],
        ["a3", "a4"],
        ["h3", "h4"],
      ] as const) {
        await page.getByTestId(`board-square-${from}`).tap();
        await page.getByTestId(`board-square-${to}`).tap();
        ply += 2;
        await expect(page.getByTestId(`strip-move-${ply - 1}`)).toBeVisible({
          timeout: 15_000,
        });
      }
      const places = await page.evaluate(() =>
        Array.from((window as unknown as { places: Set<string> }).places)
      );
      expect(places).toHaveLength(1);
    });
  }
});
