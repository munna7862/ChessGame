import { test, expect, type Page } from "@playwright/test";
import {
  S1_MOVES,
  openSavedEngineGame,
  savedGameState,
  seedSavedGame,
} from "../helpers/layoutFixtures";
import { seedLibrary, seededLibrary } from "../helpers/libraryFixtures";

/**
 * Phase 14 · Sprint 02: the phone's play screen, compared as in
 * app.visual.ts. No engine search runs in any of these.
 * Reference: docs/testing/test_cases_catalog_P14_S02.md (TC-P14S02-VIS)
 */

const NOW = new Date("2026-12-20T10:00:00Z");

test.use({ hasTouch: true, isMobile: true });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW);
});

async function openLongGame(page: Page): Promise<void> {
  await seedSavedGame(
    page,
    savedGameState({
      id: "phone-visual",
      mode: "human_vs_human",
      moves: S1_MOVES,
      white: { name: "White", type: "human" },
      black: { name: "Black", type: "human" },
    })
  );
  await page.goto("/");
  await page.getByTestId("btn-continue-game").tap();
  await expect(page.getByTestId("strip-move-59")).toBeVisible();
}

async function expectScreen(page: Page, name: string): Promise<void> {
  const size = page.viewportSize();
  await expect(page).toHaveScreenshot(
    `phone-${name}-${size?.width}x${size?.height}.png`
  );
}

test("TC-P14S02-VIS: a new game and the More menu", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/");
  await expect(page.getByTestId("move-strip")).toBeVisible();
  await expectScreen(page, "start");
  await page.getByTestId("btn-open-phone-menu").tap();
  await expect(page.getByTestId("phone-menu")).toBeVisible();
  await expectScreen(page, "menu");
});

test("TC-P14S02-VIS: a long game, upright and on its side", async ({
  page,
}) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await openLongGame(page);
  await expectScreen(page, "game");
  await page.setViewportSize({ width: 844, height: 390 });
  await expectScreen(page, "game");
  await page.setViewportSize({ width: 360, height: 640 });
  await page.getByTestId("strip-btn-prev").tap();
  await expect(page.getByTestId("history-review-banner")).toBeVisible();
  await expectScreen(page, "review");
});

test("TC-P14S02-VIS: Computer vs Computer, paused", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await openSavedEngineGame(page);
  await expectScreen(page, "cvc-paused");
});

test("TC-P14S02-VIS: a puzzle on a short screen", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 568 });
  await page.goto("/");
  await page.getByTestId("btn-open-phone-menu").tap();
  await page.getByTestId("btn-open-puzzles").tap();
  await page.getByTestId("btn-start-daily-puzzle").tap();
  await expect(page.getByTestId("puzzle-bar")).toBeVisible();
  await expect(page.getByTestId("puzzle-bar")).toHaveAttribute(
    "data-phase",
    "user"
  );
  await expectScreen(page, "puzzle");
});

/** Opens a dialog from the More menu and waits until it has slid in. */
async function openDialog(
  page: Page,
  button: string,
  dialog: string
): Promise<void> {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/");
  if (button === "btn-reset-game") {
    await page.getByTestId(button).tap();
  } else {
    await page.getByTestId("btn-open-phone-menu").tap();
    await page.getByTestId(button).tap();
  }
  await expect(page.getByTestId(dialog)).toBeVisible();
}

for (const [name, button, dialog] of [
  ["new-game", "btn-reset-game", "new-game-modal"],
  ["settings", "btn-open-settings", "settings-modal"],
  ["puzzles", "btn-open-puzzles", "puzzles-modal"],
  ["endgames", "btn-open-endgame-training", "endgame-trainer-modal"],
  ["coordinates", "btn-open-training", "coordinate-trainer-modal"],
  ["export", "btn-export-pgn", "pgn-export-modal"],
  ["import", "btn-import-pgn", "pgn-import-modal"],
  ["fen", "btn-fen-workflow", "fen-modal"],
  ["resign", "btn-resign-game", "resign-confirm-modal"],
] as const) {
  test(`TC-P14S03-VIS: ${name} dialog`, async ({ page }) => {
    await openDialog(page, button, dialog);
    await expectScreen(page, name);
  });
}

test("TC-P14S03-VIS: Settings, Gameplay", async ({ page }) => {
  await openDialog(page, "btn-open-settings", "settings-modal");
  await page.getByTestId("tab-gameplay").tap();
  await expectScreen(page, "settings-gameplay");
});

test("TC-P14S03-VIS: library with games", async ({ page }) => {
  await seedLibrary(page, seededLibrary(24));
  await openDialog(page, "btn-open-library", "library-modal");
  await expect(page.getByTestId("library-count")).toHaveText("24 games");
  await expectScreen(page, "library");
});

test("TC-P14S03-VIS: a game to resume", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await seedSavedGame(
    page,
    savedGameState({
      id: "phone-resume",
      mode: "human_vs_human",
      moves: S1_MOVES,
      white: { name: "White", type: "human" },
      black: { name: "Black", type: "human" },
    })
  );
  await page.goto("/");
  await expect(page.getByTestId("game-recovery-modal")).toBeVisible();
  await expectScreen(page, "resume");
});
