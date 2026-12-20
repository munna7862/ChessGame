import { test, expect, type Page } from "@playwright/test";
import {
  OPERA_BEFORE_MATE,
  clickMove,
  isMoveVisibleInList,
  openSavedEngineGame,
  S1_MOVES,
  savedEngineGameState,
  savedGameState,
  seedSavedGame,
} from "../helpers/layoutFixtures";
import { seedLibrary, seededLibrary } from "../helpers/libraryFixtures";

/**
 * Phase 13 · Sprint 35: screenshot comparison tests (layer B).
 *
 * Each screen is built from a fixed saved game or the start position, with
 * no engine search running, the date fixed and motion reduced. Reference
 * images are taken in the pinned Playwright container and are Linux-only:
 * run them with `npm run test:visual` there (see playwright.visual.config.ts).
 * Reference: docs/testing/test_cases_catalog_P13_S35.md (VIS-01, VIS-02)
 */

/** The fixed "now": the Daily Puzzle and saved-game times depend on it. */
const NOW = new Date("2026-12-20T10:00:00Z");

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW);
});

/** Waits for opening animations, such as a dialog sliding in, to finish. */
async function finishAnimations(page: Page): Promise<void> {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => undefined))
    )
  );
}

/**
 * Lets opening animations finish and moves the mouse off every control, so
 * no hover style is captured.
 */
async function settle(page: Page): Promise<void> {
  await finishAnimations(page);
  await page.mouse.move(0, 0);
}

/** Clicks the middle of an element without Playwright scrolling it first. */
async function clickCenter(page: Page, testId: string): Promise<void> {
  const box = await page.getByTestId(testId).boundingBox();
  if (!box) throw new Error(`${testId} is not rendered`);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

async function openStart(page: Page): Promise<void> {
  await page.goto("/");
  await expect(page.getByTestId("chess-board")).toBeVisible();
  await settle(page);
}

async function openPausedEngineGame(
  page: Page,
  settings?: Readonly<Record<string, unknown>>
): Promise<void> {
  await openSavedEngineGame(page, settings);
  await expect(page.getByTestId("engine-playback-status")).toHaveText("Paused");
  await expect
    .poll(() => isMoveVisibleInList(page, S1_MOVES.length - 1))
    .toBe(true);
  await settle(page);
}

async function openNewGame(page: Page, modeTestId: string): Promise<void> {
  await page.getByTestId("btn-reset-game").click();
  const dialog = page.getByTestId("new-game-modal");
  await expect(dialog).toBeVisible();
  await finishAnimations(page);
  await clickCenter(page, modeTestId);
  await settle(page);
  // Choosing a mode leaves the dialog at its top (defect 2).
  expect(
    await dialog.locator(".modal-body").evaluate((el) => el.scrollTop)
  ).toBe(0);
}

test.describe("Screenshots at the main window size (TC-P13S35-VIS-01)", () => {
  test.use({ viewport: { width: 1200, height: 800 } });

  test("start position", async ({ page }) => {
    await openStart(page);
    await expect(page).toHaveScreenshot("start-1200x800.png");
  });

  test("resume dialog for a saved game", async ({ page }) => {
    await seedSavedGame(page, savedEngineGameState());
    await page.goto("/");
    await expect(page.getByTestId("game-recovery-modal")).toBeVisible();
    await settle(page);
    await expect(page).toHaveScreenshot("resume-dialog-1200x800.png");
  });

  test("paused Computer vs Computer game", async ({ page }) => {
    await openPausedEngineGame(page);
    await expect(page).toHaveScreenshot("cvc-paused-1200x800.png");
  });

  test("result dialog after checkmate", async ({ page }) => {
    await seedSavedGame(
      page,
      savedGameState({
        id: "visual-opera",
        mode: "human_vs_human",
        moves: OPERA_BEFORE_MATE,
        white: { name: "Morphy", type: "human" },
        black: { name: "Duke Karl and Count Isouard", type: "human" },
      })
    );
    await page.goto("/");
    await page.getByTestId("btn-continue-game").click();
    await clickMove(page, "d1", "d8");
    await expect(page.getByTestId("game-result-modal")).toBeVisible();
    await settle(page);
    await expect(page).toHaveScreenshot("result-dialog-1200x800.png");
  });

  for (const [mode, name] of [
    ["mode-human-vs-human", "hvh"],
    ["mode-human-vs-engine", "hve"],
    ["mode-engine-vs-engine", "cvc"],
  ] as const) {
    test(`New Game dialog, ${name}`, async ({ page }) => {
      await openStart(page);
      await openNewGame(page, mode);
      await expect(page).toHaveScreenshot(`new-game-${name}-1200x800.png`);
    });
  }

  // P13-S37: Strength set to Elo, for one computer and for both sides.
  test("New Game dialog, hve with Elo", async ({ page }) => {
    await openStart(page);
    await openNewGame(page, "mode-human-vs-engine");
    await page.getByTestId("engine-strength-elo").click();
    await page.getByTestId("engine-elo-pick-1800").click();
    await settle(page);
    await expect(page).toHaveScreenshot("new-game-hve-elo-1200x800.png");
  });

  test("New Game dialog, cvc with Elo", async ({ page }) => {
    await openStart(page);
    await openNewGame(page, "mode-engine-vs-engine");
    await page.getByTestId("white-strength-elo").click();
    await page.getByTestId("black-strength-elo").click();
    await settle(page);
    await expect(page).toHaveScreenshot("new-game-cvc-elo-1200x800.png");
  });

  test("Settings › Engine", async ({ page }) => {
    await openStart(page);
    await page.getByTestId("btn-open-settings").click();
    await page.getByTestId("tab-engine").click();
    await expect(page.getByTestId("settings-section-engine")).toBeVisible();
    await settle(page);
    await expect(page).toHaveScreenshot("settings-engine-1200x800.png");
  });

  test("Settings dialog", async ({ page }) => {
    await openStart(page);
    await page.getByTestId("btn-open-settings").click();
    await expect(page.getByTestId("settings-modal")).toBeVisible();
    await settle(page);
    await expect(page).toHaveScreenshot("settings-1200x800.png");
  });

  test("Settings › Gameplay", async ({ page }) => {
    await openStart(page);
    await page.getByTestId("btn-open-settings").click();
    await page.getByTestId("tab-gameplay").click();
    await expect(page.getByTestId("switch-hints")).toBeVisible();
    await settle(page);
    await expect(page).toHaveScreenshot("settings-gameplay-1200x800.png");
  });

  test("hint card with its explanation (P13-S38)", async ({ page }) => {
    // One move before mate: the engine's best move is the only mate, so the
    // hint is the same on every run.
    await seedSavedGame(
      page,
      savedGameState({
        id: "visual-hint",
        mode: "human_vs_human",
        moves: OPERA_BEFORE_MATE,
        white: { name: "Morphy", type: "human" },
        black: { name: "Duke Karl and Count Isouard", type: "human" },
      })
    );
    await page.goto("/");
    await page.getByTestId("btn-continue-game").click();
    await page.keyboard.press("h");
    await expect(page.getByTestId("hint-card-move")).toHaveText("Hint: Rd8#", {
      timeout: 15_000,
    });
    await page.getByTestId("hint-card-body").focus();
    await expect(page.getByTestId("hint-card-tooltip")).toBeVisible();
    await finishAnimations(page);
    await page.mouse.move(0, 0);
    await expect(page).toHaveScreenshot("hint-card-1200x800.png");
  });

  test("Library dialog, empty (P13-S39)", async ({ page }) => {
    await openStart(page);
    await page.getByTestId("btn-open-library").click();
    await expect(page.getByTestId("library-empty")).toBeVisible();
    await settle(page);
    await expect(page).toHaveScreenshot("library-empty-1200x800.png");
  });

  test("Library dialog with games (P13-S39)", async ({ page }) => {
    await seedLibrary(page, seededLibrary(24));
    await openStart(page);
    await page.getByTestId("btn-open-library").click();
    await expect(page.getByTestId("library-count")).toHaveText("24 games");
    await settle(page);
    await expect(page).toHaveScreenshot("library-games-1200x800.png");
  });

  test("Puzzles dialog", async ({ page }) => {
    await openStart(page);
    await page.getByTestId("btn-open-puzzles").click();
    await expect(page.getByTestId("puzzle-daily-id")).toBeVisible();
    await settle(page);
    await expect(page).toHaveScreenshot("puzzles-1200x800.png");
  });

  test("Endgame Training dialog", async ({ page }) => {
    await openStart(page);
    await page.getByTestId("btn-open-endgame-training").click();
    await expect(page.getByTestId("endgame-trainer-modal")).toBeVisible();
    await settle(page);
    await expect(page).toHaveScreenshot("endgame-training-1200x800.png");
  });

  test("Daylight Paper theme", async ({ page }) => {
    await openPausedEngineGame(page, { uiTheme: "daylight-paper" });
    await expect(page).toHaveScreenshot("daylight-cvc-paused-1200x800.png");
  });
});

test.describe("Screenshots at the smallest and a large window (TC-P13S35-VIS-02)", () => {
  test("start position at 800×600, whole page", async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await openStart(page);
    await expect(page).toHaveScreenshot("start-800x600.png", {
      fullPage: true,
    });
  });

  test("New Game dialog at 800×600", async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await openStart(page);
    await openNewGame(page, "mode-human-vs-human");
    await expect(page).toHaveScreenshot("new-game-hvh-800x600.png");
  });

  test("start position at 1920×1080", async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await openStart(page);
    await expect(page).toHaveScreenshot("start-1920x1080.png");
  });

  test("paused Computer vs Computer game at 1920×1080", async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await openPausedEngineGame(page);
    await expect(page).toHaveScreenshot("cvc-paused-1920x1080.png");
  });
});
