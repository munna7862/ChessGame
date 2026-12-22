import { Chess } from "chess.js";
import type { Page } from "@playwright/test";

/**
 * Fixtures for the layout guards and screenshot tests (P13-S35).
 * Reference: docs/testing/test_cases_catalog_P13_S35.md
 */

/** The app's storage key (`DEFAULT_STORAGE_KEY` in PersistenceService.ts). */
export const STORAGE_KEY = "chessforge_state_v1";

/**
 * Fixture S1: 60 plies with captures by both sides and no check at the end,
 * picked by a fixed pseudo-random walk and checked with chess.js.
 */
export const S1_MOVES: readonly string[] = [
  "f4",
  "a5",
  "e4",
  "a4",
  "Ke2",
  "d6",
  "Qe1",
  "h5",
  "f5",
  "Na6",
  "c3",
  "Ra7",
  "Ke3",
  "Bxf5",
  "Ne2",
  "Bd7",
  "c4",
  "e6",
  "Nd4",
  "Qa8",
  "Nc6",
  "Be7",
  "Nxe7",
  "d5",
  "Qg3",
  "Qc8",
  "Nxg8",
  "b5",
  "Qxc7",
  "dxc4",
  "Qd6",
  "Rxg8",
  "Qxe6+",
  "Bxe6",
  "Bxc4",
  "Ra8",
  "Bb3",
  "Bxb3",
  "d3",
  "Qxc1+",
  "Rxc1",
  "Bxa2",
  "Rc2",
  "Be6",
  "Rxa4",
  "bxa4",
  "Rf2",
  "Kd7",
  "Rxf7+",
  "Bxf7",
  "h4",
  "Ba2",
  "Ke2",
  "Bxb1",
  "b4",
  "Bxd3+",
  "Kxd3",
  "Nxb4+",
  "Kd2",
  "Rgb8",
];

/** A fixed time for the saved game, so screenshots do not change. */
export const S1_SAVED_AT = Date.UTC(2026, 11, 20, 9, 30);

export type SavedGameMode =
  "human_vs_human" | "human_vs_engine" | "engine_vs_engine";

export interface SavedPlayer {
  readonly name: string;
  readonly type: "human" | "engine";
}

export interface SavedGameOptions {
  readonly id: string;
  readonly mode: SavedGameMode;
  readonly moves: readonly string[];
  readonly white: SavedPlayer;
  readonly black: SavedPlayer;
  /** Settings to store with the game; the rest take their defaults. */
  readonly settings?: Readonly<Record<string, unknown>>;
  /** Minutes left for each side of a 90-minute game; no clock when missing. */
  readonly minutesLeft?: number | undefined;
}

/** A game as the app saves it, ready to be continued from the resume dialog. */
export function savedGameState(options: SavedGameOptions): string {
  const chess = new Chess();
  for (const san of options.moves) chess.move(san);
  const player = (color: "w" | "b", p: SavedPlayer) => ({
    id: `${p.type}-${color}`,
    name: p.name,
    color,
    type: p.type,
    ...(p.type === "engine" ? { difficulty: 4 } : {}),
  });
  return JSON.stringify({
    version: 1,
    updatedAt: S1_SAVED_AT,
    settings: options.settings ?? {},
    metadata: {},
    activeGame: {
      id: options.id,
      mode: options.mode,
      fen: chess.fen(),
      moveHistorySan: options.moves,
      players: {
        w: player("w", options.white),
        b: player("b", options.black),
      },
      ...(options.minutesLeft === undefined
        ? {}
        : {
            clock: {
              whiteMs: options.minutesLeft * 60_000,
              blackMs: options.minutesLeft * 60_000,
              timeControl: {
                type: "classical",
                initialMs: 90 * 60_000,
                incrementMs: 30_000,
              },
            },
          }),
      userOrientation: "w",
      startedAt: S1_SAVED_AT,
      updatedAt: S1_SAVED_AT,
    },
  });
}

/** Fixture S1 as the app saves it: a paused Computer vs Computer game. */
export function savedEngineGameState(
  settings?: Readonly<Record<string, unknown>>
): string {
  return savedGameState({
    id: "layout-fixture-s1",
    mode: "engine_vs_engine",
    moves: S1_MOVES,
    white: { name: "Stockfish (White)", type: "engine" },
    black: { name: "Stockfish (Black)", type: "engine" },
    ...(settings ? { settings } : {}),
  });
}

/**
 * Writes a saved game before the app's first load. A later reload keeps what
 * the app itself saved.
 */
export async function seedSavedGame(page: Page, state: string): Promise<void> {
  await page.addInitScript(
    ([key, value]) => {
      if (!window.sessionStorage.getItem("layout-fixture-seeded")) {
        window.sessionStorage.setItem("layout-fixture-seeded", "1");
        window.localStorage.setItem(key, value);
      }
    },
    [STORAGE_KEY, state] as const
  );
}

/**
 * Restores fixture S1: writes it before the app loads, opens the app and
 * continues the saved game, which starts paused.
 */
export async function openSavedEngineGame(
  page: Page,
  settings?: Readonly<Record<string, unknown>>
): Promise<void> {
  await seedSavedGame(page, savedEngineGameState(settings));
  await page.goto("/");
  await page.getByTestId("btn-continue-game").click();
  await page.getByTestId("engine-playback-bar").waitFor();
}

/** Fixture P1: the first 31 plies of the Opera Game (Paris, 1858). */
export const P1_PGN = `[Event "Opera Game"]
[White "Morphy"]
[Black "Duke Karl and Count Isouard"]
[Result "*"]

1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7
8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7
14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ *`;

/** Fixture P2: the whole Opera Game, ending in checkmate. */
export const P2_PGN = `[Event "Opera Game"]
[White "Morphy"]
[Black "Duke Karl and Count Isouard"]
[Result "1-0"]

1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7
8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7
14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0`;

export async function importPgn(page: Page, pgn: string): Promise<void> {
  await page.getByTestId("btn-import-pgn").click();
  await page.getByTestId("pgn-import-textarea").fill(pgn);
  await page.getByTestId("btn-confirm-import-pgn").click();
}

/**
 * Plays a move by clicking the board with the mouse at the squares' current
 * positions. Playwright's own `click()` scrolls an element into view first,
 * which would hide the page scrolling these tests look for.
 */
export async function clickMove(
  page: Page,
  from: string,
  to: string
): Promise<void> {
  for (const square of [from, to]) {
    const box = await page.getByTestId(`board-square-${square}`).boundingBox();
    if (!box) throw new Error(`square ${square} is not rendered`);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  }
}

export interface PageMetrics {
  readonly scrollY: number;
  readonly scrollHeight: number;
  readonly scrollWidth: number;
  readonly innerHeight: number;
  readonly innerWidth: number;
}

export function pageMetrics(page: Page): Promise<PageMetrics> {
  return page.evaluate(() => ({
    scrollY: window.scrollY,
    scrollHeight: document.documentElement.scrollHeight,
    scrollWidth: document.documentElement.scrollWidth,
    innerHeight: window.innerHeight,
    innerWidth: window.innerWidth,
  }));
}

/** Whether the element is wholly inside the window (1 px tolerance). */
export function isInWindow(page: Page, testId: string): Promise<boolean> {
  return page.getByTestId(testId).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return (
      r.width > 0 &&
      r.top >= -1 &&
      r.left >= -1 &&
      r.bottom <= window.innerHeight + 1 &&
      r.right <= window.innerWidth + 1
    );
  });
}

/** Whether the move cell is wholly inside the move list's visible part. */
export function isMoveVisibleInList(page: Page, ply: number): Promise<boolean> {
  return page.getByTestId(`move-cell-${ply}`).evaluate((cell) => {
    const area = document.querySelector(
      '[data-testid="move-history-scroll-area"]'
    );
    if (!area) return false;
    const a = area.getBoundingClientRect();
    const c = cell.getBoundingClientRect();
    return (
      c.top >= a.top - 1 &&
      c.bottom <= a.bottom + 1 &&
      c.bottom <= window.innerHeight + 1
    );
  });
}

/**
 * The parts of a player panel that are drawn outside it: its avatar, name,
 * badges, material advantage and clock. Empty when everything fits.
 */
export function partsOutsidePanel(
  page: Page,
  color: "w" | "b"
): Promise<string[]> {
  return page.getByTestId(`player-panel-${color}`).evaluate((panel) => {
    const p = panel.getBoundingClientRect();
    const parts = panel.querySelectorAll<HTMLElement>(
      [
        ".player-panel__avatar",
        ".player-panel__name",
        ".player-panel__type-badge",
        ".player-panel__check-indicator",
        ".player-panel__turn-indicator",
        ".player-panel__thinking-indicator",
        ".captured-pieces-tray__advantage",
        ".clock-display",
      ].join(",")
    );
    return Array.from(parts)
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return (
          r.left < p.left ||
          r.right > p.right ||
          r.top < p.top ||
          r.bottom > p.bottom
        );
      })
      .map((el) => el.className.split(" ")[0] ?? el.tagName);
  });
}

/** The Opera Game up to 16... Nxb8 (32 plies); White mates with 17. Rd8#. */
export const OPERA_BEFORE_MATE: readonly string[] = [
  "e4",
  "e5",
  "Nf3",
  "d6",
  "d4",
  "Bg4",
  "dxe5",
  "Bxf3",
  "Qxf3",
  "dxe5",
  "Bc4",
  "Nf6",
  "Qb3",
  "Qe7",
  "Nc3",
  "c6",
  "Bg5",
  "b5",
  "Nxb5",
  "cxb5",
  "Bxb5+",
  "Nbd7",
  "O-O-O",
  "Rd8",
  "Rxd7",
  "Rxd7",
  "Rd1",
  "Qe6",
  "Bxd7+",
  "Nxd7",
  "Qb8+",
  "Nxb8",
];
