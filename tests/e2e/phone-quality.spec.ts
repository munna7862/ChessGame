import { test, expect, type Locator, type Page } from "@playwright/test";
import {
  P1_PGN,
  S1_MOVES,
  pageMetrics,
  isInWindow,
  savedGameState,
  seedSavedGame,
} from "./helpers/layoutFixtures";
import { DIALOGS, openFromMenu } from "./helpers/phoneDialogs";
import { seedLibrary, seededLibrary } from "./helpers/libraryFixtures";
import { squareCentre } from "./helpers/touch";

/**
 * Phase 14 · Sprint 05: a whole game by touch, windows that change their size,
 * larger text, and what a screen reader finds.
 * Reference: docs/testing/test_cases_catalog_P14_S05.md
 */

test.use({ hasTouch: true, isMobile: true });

const PLAY_SCREEN = [
  "chess-board-wrapper",
  "player-panel-w",
  "player-panel-b",
  "btn-reset-game",
  "btn-undo-move",
  "btn-open-phone-menu",
];

/** A finger where the square is drawn, whatever element is there. */
async function touchSquare(page: Page, square: string): Promise<void> {
  await page.getByTestId(`board-square-${square}`).scrollIntoViewIfNeeded();
  const at = await squareCentre(page, square);
  const hit = await page.evaluate(
    ({ x, y }) =>
      document
        .elementFromPoint(x, y)
        ?.closest("[data-square]")
        ?.getAttribute("data-square"),
    at
  );
  expect(hit, `what is drawn at ${square}`).toBe(square);
  await page.touchscreen.tap(at.x, at.y);
}

async function play(page: Page, from: string, to: string): Promise<void> {
  await touchSquare(page, from);
  await touchSquare(page, to);
}

function pieceOn(page: Page, square: string, piece: string) {
  return page
    .getByTestId(`board-square-${square}`)
    .getByTestId(`piece-${piece}`);
}

test("TC-P14S05-E2E-01: a whole game by touch, from New Game to the library", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByTestId("btn-reset-game").tap();
  await page.getByTestId("mode-human-vs-human").tap();
  await page.getByTestId("btn-submit-new-game").tap();
  await play(page, "f2", "f3");
  await play(page, "e7", "e5");
  await play(page, "g2", "g4");
  await play(page, "d8", "h4");
  const result = page.getByRole("dialog");
  await expect(result).toBeVisible();
  // The dialog's name is the result, and the focus is inside it.
  await expect(result).toHaveAccessibleName(/wins|checkmate/i);
  await expect(result).toHaveAccessibleDescription(/checkmate/i);
  await expect(result.locator(":focus")).toHaveCount(1);
  await page.getByTestId("btn-review-board").tap();
  await openFromMenu(page, "btn-open-library");
  await expect(page.getByTestId("library-count")).toHaveText("1 game");
});

test("TC-P14S05-E2E-02: turning, folding and splitting keep the game, the selection and the touch in place", async ({
  page,
}) => {
  const steps = [
    ["a phone", 412, 839, "e2", "e4", "wp"],
    ["on its side", 839, 412, "e7", "e5", "bp"],
    ["the upper half of a split screen", 412, 400, "g1", "f3", "wn"],
    ["one side of a split screen", 422, 390, "b8", "c6", "bn"],
    ["an unfolded phone", 673, 841, "f1", "b5", "wb"],
    ["the same on its side", 841, 673, "a7", "a6", "bp"],
    ["folded again", 360, 840, "b5", "a4", "wb"],
    ["a phone again", 412, 839, "g8", "f6", "bn"],
  ] as const;
  await page.setViewportSize({ width: 412, height: 839 });
  await page.goto("/");
  await page.getByTestId("btn-reset-game").tap();
  await page.getByTestId("mode-human-vs-human").tap();
  await page.getByTestId("btn-submit-new-game").tap();
  for (const [name, width, height, from, to, piece] of steps) {
    await test.step(name, async () => {
      // The piece is chosen before the window changes, the square after.
      await touchSquare(page, from);
      await page.setViewportSize({ width, height });
      await expect(page.getByTestId(`board-square-${from}`)).toHaveAttribute(
        "data-is-selected",
        "true"
      );
      for (const corner of ["a1", "h1", "a8", "h8"]) {
        await page
          .getByTestId(`board-square-${corner}`)
          .scrollIntoViewIfNeeded();
      }
      await touchSquare(page, to);
      await expect(pieceOn(page, to, piece)).toBeVisible();
      const { scrollWidth, innerWidth } = await pageMetrics(page);
      expect(scrollWidth).toBe(innerWidth);
    });
  }
});

for (const [width, height] of [
  [412, 400],
  [422, 390],
  [360, 330],
] as const) {
  test(`TC-P14S05-E2E-03: half of a split screen shows the board and the buttons at ${width}×${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page.getByTestId("btn-reset-game").tap();
    await page.getByTestId("mode-human-vs-human").tap();
    await page.getByTestId("preset-10---0--rapid-").tap();
    await page.getByTestId("btn-submit-new-game").tap();
    await play(page, "e2", "e4");
    await expect(page.getByTestId("clock-display-b")).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    const metrics = await pageMetrics(page);
    expect(metrics.scrollWidth).toBe(metrics.innerWidth);
    for (const id of [...PLAY_SCREEN, "clock-display-w", "clock-display-b"]) {
      expect(await isInWindow(page, id), id).toBe(true);
    }
    const board = await page.getByTestId("chess-board-wrapper").boundingBox();
    expect(board).not.toBeNull();
    if (!board) return;
    expect(Math.abs(board.width - board.height)).toBeLessThanOrEqual(1);
    expect(board.width).toBeGreaterThanOrEqual(
      Math.min(width - 10, height - 118)
    );
    // Nothing lies over the board.
    const buttons = await page.getByTestId("phone-action-bar").boundingBox();
    const players = await page.getByTestId("player-panel-w").boundingBox();
    expect(buttons?.y ?? 0).toBeGreaterThanOrEqual(board.y + board.height - 1);
    expect((players?.y ?? 999) + (players?.height ?? 0)).toBeLessThanOrEqual(
      board.y + 1
    );
    // Two steps back at the same place: the review's bar moves nothing.
    await play(page, "e7", "e5");
    const back = page.getByTestId("strip-btn-prev");
    await back.scrollIntoViewIfNeeded();
    const at = await back.boundingBox();
    if (!at) throw new Error("the strip is not rendered");
    for (let i = 0; i < 2; i += 1) {
      await page.touchscreen.tap(at.x + at.width / 2, at.y + at.height / 2);
      await expect(page.getByTestId("history-review-banner")).toContainText(
        i === 0 ? "ply 1 of 2" : /start/i
      );
    }
    expect(await back.boundingBox()).toEqual(at);
  });

  test(`TC-P14S05-E2E-09: in half of a split screen an engine error leaves the buttons free at ${width}×${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.route("**/vendor/stockfish/**", (route) => route.abort());
    await seedSavedGame(
      page,
      savedGameState({
        id: "phone-half-error",
        mode: "human_vs_engine",
        moves: ["e4"],
        white: { name: "Player", type: "human" },
        black: { name: "Stockfish", type: "engine" },
      })
    );
    await page.goto("/");
    await page.getByTestId("btn-continue-game").tap();
    const banner = page.getByTestId("engine-error-banner");
    await expect(banner).toBeVisible({ timeout: 20_000 });
    await page.evaluate(() => window.scrollTo(0, 0));
    const box = await banner.boundingBox();
    const buttons = await page.getByTestId("phone-action-bar").boundingBox();
    expect((box?.y ?? 0) + (box?.height ?? 999)).toBeLessThanOrEqual(
      buttons?.y ?? 0
    );
    const answer = page.getByTestId("btn-engine-fallback-2p");
    await answer.scrollIntoViewIfNeeded();
    await answer.tap();
    await expect(banner).toHaveCount(0);
  });

  test(`TC-P14S05-E2E-04: the menu fits with text at 130% at ${width}×${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page.getByTestId("btn-open-phone-menu").tap();
    await expect(page.getByTestId("phone-menu")).toBeVisible();
    expect(await cutWords(page)).toEqual([]);
    await enlargeText(page);
    expect(await cutWords(page)).toEqual([]);
  });
}

/**
 * Text at 130%, as Android's setting makes it in a WebView: every font grows,
 * whatever its unit, and nothing else does.
 */
async function enlargeText(page: Page): Promise<void> {
  await page.evaluate(() => {
    const elements = Array.from(
      document.querySelectorAll<HTMLElement>("body *:not(svg *)")
    ).filter((el) => el.dataset["enlarged"] === undefined);
    const sizes = elements.map((el) =>
      parseFloat(getComputedStyle(el).fontSize)
    );
    elements.forEach((el, i) => {
      el.dataset["enlarged"] = "true";
      el.style.fontSize = `${(sizes[i] ?? 16) * 1.3}px`;
    });
  });
}

/** Words that stick out of their button, tab or panel. */
function cutWords(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const boxes =
      'button, select, [role="tab"], [role="radio"], .player-panel, .clock-display';
    return Array.from(document.querySelectorAll<HTMLElement>(boxes)).flatMap(
      (box) => {
        const outer = box.getBoundingClientRect();
        if (outer.width <= 1 || outer.height <= 1) return [];
        const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
        const cut: string[] = [];
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          const parent = n.parentElement;
          if (!parent || !n.textContent?.trim()) continue;
          const own = parent.getBoundingClientRect();
          const style = getComputedStyle(parent);
          // Not drawn, for a screen reader only, or shortened on purpose.
          if (own.width <= 1 || own.height <= 1) continue;
          if (style.visibility === "hidden" || style.fontSize === "0px")
            continue;
          if (parent.closest(".player-panel__name")) continue;
          const range = document.createRange();
          range.selectNodeContents(n);
          const words = range.getBoundingClientRect();
          if (words.width === 0) continue;
          if (
            words.left < outer.left - 1 ||
            words.right > outer.right + 1 ||
            words.top < outer.top - 2 ||
            words.bottom > outer.bottom + 2
          ) {
            cut.push(
              `"${n.textContent.trim()}" in ${box.dataset["testid"] ?? box.className}`
            );
          }
        }
        return cut;
      }
    );
  });
}

for (const [width, height] of [
  [360, 640],
  [412, 915],
  [844, 390],
] as const) {
  test(`TC-P14S05-E2E-04: the play screen fits with text at 130% at ${width}×${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await seedSavedGame(
      page,
      savedGameState({
        id: "phone-large-text",
        mode: "human_vs_human",
        moves: S1_MOVES,
        white: { name: "White", type: "human" },
        black: { name: "Black", type: "human" },
        minutesLeft: 85,
      })
    );
    await page.goto("/");
    await enlargeText(page);
    expect(await cutWords(page)).toEqual([]);
    await page.getByTestId("btn-continue-game").tap();
    await expect(page.getByTestId("strip-move-59")).toBeVisible();
    await enlargeText(page);
    const metrics = await pageMetrics(page);
    expect(metrics.scrollWidth).toBe(metrics.innerWidth);
    for (const id of [...PLAY_SCREEN, "move-strip"]) {
      expect(await isInWindow(page, id), id).toBe(true);
    }
    expect(await cutWords(page)).toEqual([]);

    await page.getByTestId("btn-open-phone-menu").tap();
    await expect(page.getByTestId("phone-menu")).toBeVisible();
    await enlargeText(page);
    expect(await cutWords(page)).toEqual([]);
  });
}

/** A move, so that every dialog has a game. */
async function startGame(page: Page): Promise<void> {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/");
  await play(page, "e2", "e4");
}

/** Boxes whose content runs out of them sideways. */
function sidewaysIn(dialog: Locator): Promise<string[]> {
  return dialog.evaluate((root) =>
    [root, ...Array.from(root.querySelectorAll<HTMLElement>("*"))]
      .filter(
        (el) =>
          !el.matches(".settings-tabs-nav, input, select, textarea, pre") &&
          getComputedStyle(el).overflowX !== "visible" &&
          getComputedStyle(el).textOverflow !== "ellipsis" &&
          el.clientWidth > 1 &&
          el.scrollWidth > el.clientWidth + 1
      )
      .map((el) => el.className)
  );
}

for (const { name, testId, open } of DIALOGS) {
  test(`TC-P14S05-E2E-05: ${name} fits with text at 130%`, async ({ page }) => {
    await startGame(page);
    await open(page);
    const dialog = page.getByTestId(testId);
    await expect(dialog).toBeVisible();
    await enlargeText(page);
    for (const size of [
      { width: 360, height: 640 },
      { width: 422, height: 390 },
    ]) {
      await page.setViewportSize(size);
      await expect.poll(() => cutWords(page)).toEqual([]);
      expect(await sidewaysIn(dialog)).toEqual([]);
      const last = dialog.locator("button").last();
      await last.scrollIntoViewIfNeeded();
      await expect(last).toBeInViewport({ ratio: 0.9 });
    }
  });
}
/** Keys that a phone does not have, and words about a computer. */
const NOT_FOR_A_PHONE =
  /\b(ctrl|escape|esc|keyboard|click|mouse|desktop|tauri)\b|\(([qrbn?]|home|end|(left|right|up|down) arrow)\)/i;

test("TC-P14S05-E2E-06: the check knows the names that a phone must not have", () => {
  for (const name of [
    "Start (Home)",
    "Previous (Left arrow)",
    "Live (End)",
    "Promote to Queen (Q)",
    "Your finished games (Ctrl+L)",
    "Hide the hint (Escape)",
    "Click Start, then click each square named here",
    "ChessForge Desktop",
  ]) {
    expect(name).toMatch(NOT_FOR_A_PHONE);
  }
  expect("Go to starting position").not.toMatch(NOT_FOR_A_PHONE);
});

/** Everything a screen reader is told, a control without a name included. */
async function troubleForScreenReaders(page: Page): Promise<string[]> {
  const spoken = (await page.locator("body").ariaSnapshot()).split("\n");
  const titles = await page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLElement>("[title]")).map(
      (el) => el.title
    )
  );
  return [
    ...[...spoken, ...titles].filter((line) => NOT_FOR_A_PHONE.test(line)),
    ...spoken.filter((line) =>
      /^\s*- (button|link|checkbox|radio|switch|slider|combobox|textbox|tab|dialog)( \[[^\]]*\])*(:.*)?$/.test(
        line
      )
    ),
  ];
}

for (const { name, testId, open } of DIALOGS) {
  test(`TC-P14S05-E2E-06: ${name} has a name for every control, and none about keys`, async ({
    page,
  }) => {
    if (name === "Library") await seedLibrary(page, seededLibrary(3));
    await startGame(page);
    await open(page);
    await expect(page.getByTestId(testId)).toBeVisible();
    expect(await troubleForScreenReaders(page)).toEqual([]);
    if (name === "Settings") {
      const tabs = page.getByTestId(testId).getByRole("tab");
      for (let i = 0; i < (await tabs.count()); i += 1) {
        await tabs.nth(i).tap();
        expect(await troubleForScreenReaders(page)).toEqual([]);
      }
    }
  });
}

test("TC-P14S05-E2E-07: the play screen, a review, the menu and a promotion have names for a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/");
  await openFromMenu(page, "btn-import-pgn");
  await page.getByTestId("pgn-import-textarea").fill(P1_PGN);
  await page.getByTestId("btn-confirm-import-pgn").tap();
  await expect(page.getByTestId("strip-move-30")).toBeVisible();
  expect(await troubleForScreenReaders(page)).toEqual([]);
  await page.getByTestId("strip-btn-prev").tap();
  expect(await troubleForScreenReaders(page)).toEqual([]);
  await page.getByTestId("btn-open-phone-menu").tap();
  expect(await troubleForScreenReaders(page)).toEqual([]);
  await page.getByTestId("btn-fen-workflow").tap();
  await page
    .getByTestId("fen-modal")
    .getByRole("textbox")
    .last()
    .fill("8/3P3k/8/8/8/8/8/K7 w - - 0 1");
  await page.getByTestId("btn-load-fen").tap();
  await play(page, "d7", "d8");
  await expect(page.getByTestId("promotion-dialog")).toBeVisible();
  expect(await troubleForScreenReaders(page)).toEqual([]);
});

test("TC-P14S05-E2E-08: with a screen reader's own taps the player hears both sides' moves", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByTestId("btn-reset-game").tap();
  await page.getByTestId("mode-human-vs-engine").tap();
  await page.getByTestId("btn-submit-new-game").tap();
  await page.evaluate(() => {
    const heard: string[] = [];
    (window as unknown as { heard: string[] }).heard = heard;
    const region = document.querySelector(
      '[data-testid="board-live-announcer"]'
    );
    if (!region) throw new Error("no live region");
    new MutationObserver(() => heard.push(region.textContent ?? "")).observe(
      region,
      { childList: true, characterData: true, subtree: true }
    );
  });
  // TalkBack's double tap arrives as a click alone, with no finger down.
  await page.getByTestId("board-square-e2").dispatchEvent("click");
  await page.getByTestId("board-square-e4").dispatchEvent("click");
  await expect(page.getByTestId("strip-move-1")).toBeVisible({
    timeout: 15_000,
  });
  const heard = () =>
    page.evaluate(() => (window as unknown as { heard: string[] }).heard);
  await expect
    .poll(async () => (await heard()).join("\n"))
    .toMatch(
      /Selected White Pawn on e2[^]*White Pawn moved from e2 to e4\.[^]*Black \w+ moved from/
    );
  // The strip says each move with its number and side.
  await expect(page.getByTestId("strip-move-0")).toHaveAccessibleName(
    /Move 1, White/
  );
});
