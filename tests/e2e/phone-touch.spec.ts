import { test, expect, type Page } from "@playwright/test";
import { P1_PGN } from "./helpers/layoutFixtures";
import { finger, squareCentre } from "./helpers/touch";

/**
 * Phase 14 · Sprint 03: touch gestures, dialogs and the size of every
 * control on a phone.
 * Reference: docs/testing/test_cases_catalog_P14_S03.md
 */

const PHONE = { width: 360, height: 640 };
const ON_ITS_SIDE = { width: 640, height: 360 };

test.use({ hasTouch: true, isMobile: true, viewport: PHONE });

async function openFromMenu(page: Page, button: string): Promise<void> {
  await page.getByTestId("btn-open-phone-menu").tap();
  await page.getByTestId(button).tap();
}

/** The dialogs, and how a player opens each. */
const DIALOGS: readonly {
  readonly name: string;
  readonly testId: string;
  readonly open: (page: Page) => Promise<void>;
}[] = [
  {
    name: "New Game",
    testId: "new-game-modal",
    open: async (page) => {
      await page.getByTestId("btn-reset-game").tap();
      await page.getByTestId("mode-human-vs-engine").tap();
    },
  },
  {
    name: "Annotate a move",
    testId: "move-comment-modal",
    open: async (page) => {
      await page.getByTestId("board-square-e7").tap();
      await page.getByTestId("board-square-e5").tap();
      await page.getByTestId("strip-btn-prev").tap();
      await page.getByTestId("btn-edit-comment").tap();
    },
  },
  {
    name: "Result",
    testId: "game-result-modal",
    open: async (page) => {
      await openFromMenu(page, "btn-resign-game");
      await page.getByTestId("btn-confirm-resign").tap();
    },
  },
  ...(
    [
      ["Settings", "settings-modal", "btn-open-settings"],
      ["About", "about-modal", "btn-open-about"],
      ["Export PGN", "pgn-export-modal", "btn-export-pgn"],
      ["Import PGN", "pgn-import-modal", "btn-import-pgn"],
      ["FEN", "fen-modal", "btn-fen-workflow"],
      ["Puzzles", "puzzles-modal", "btn-open-puzzles"],
      ["Library", "library-modal", "btn-open-library"],
      ["Coordinates", "coordinate-trainer-modal", "btn-open-training"],
      ["Endgames", "endgame-trainer-modal", "btn-open-endgame-training"],
      ["Restart", "restart-confirm-modal", "btn-restart-game"],
      ["Resign", "resign-confirm-modal", "btn-resign-game"],
      ["Draw", "draw-offer-confirm-modal", "btn-offer-draw"],
    ] as const
  ).map(([name, testId, button]) => ({
    name,
    testId,
    open: (page: Page) => openFromMenu(page, button),
  })),
];

/**
 * Controls smaller than 48 px. A checkbox counts with its label. The squares
 * of a board and the moves' width in running text are the exceptions that the
 * sprint plan names.
 */
function smallControls(page: Page, scope: string): Promise<string[]> {
  return page.getByTestId(scope).evaluate((root) => {
    const selector =
      'button, select, textarea, input, summary, [role="tab"], [role="radio"], [role="switch"]';
    return Array.from(root.querySelectorAll<HTMLElement>(selector))
      .filter((el) => !el.matches(".chess-square, .coordinate-trainer__square"))
      .map((el) => {
        const target =
          el.matches('input[type="checkbox"], input[type="radio"]') &&
          el.closest("label")
            ? (el.closest("label") as HTMLElement)
            : el;
        return { el, rect: target.getBoundingClientRect() };
      })
      .filter(({ el, rect }) => {
        if (rect.width <= 1 || rect.height <= 1) return false;
        const isInText = el.matches(".move-strip__move");
        return rect.height < 47.5 || (!isInText && rect.width < 47.5);
      })
      .map(
        ({ el, rect }) =>
          `${el.getAttribute("data-testid") ?? el.textContent?.trim() ?? el.tagName} ${Math.round(rect.width)}×${Math.round(rect.height)}`
      );
  });
}

test.describe("Dialogs on a phone (P14-S03)", () => {
  for (const { name, testId, open } of DIALOGS) {
    test(`TC-P14S03-E2E-01: ${name} fits and every control is finger-sized`, async ({
      page,
    }) => {
      await page.goto("/");
      const board = page.getByTestId("chess-board");
      await expect(board).toBeVisible();
      // A move, so that Restart, Resign and Export have a game.
      await page.getByTestId("board-square-e2").tap();
      await page.getByTestId("board-square-e4").tap();
      await open(page);
      const dialog = page.getByTestId(testId);
      await expect(dialog).toBeVisible();

      for (const size of [PHONE, ON_ITS_SIDE]) {
        await page.setViewportSize(size);
        await expect
          .poll(() =>
            dialog.evaluate((el) => {
              const r = el.getBoundingClientRect();
              return (
                r.left >= -0.5 &&
                r.top >= -0.5 &&
                r.right <= window.innerWidth + 0.5 &&
                r.bottom <= window.innerHeight + 0.5 &&
                document.documentElement.scrollWidth <= window.innerWidth
              );
            })
          )
          .toBe(true);
        expect(await smallControls(page, testId)).toEqual([]);
        // Nothing inside needs scrolling sideways, tabs aside.
        const wide = await dialog.evaluate((root) =>
          Array.from(root.querySelectorAll<HTMLElement>("*"))
            .filter(
              (el) =>
                !el.matches(
                  ".settings-tabs-nav, input, select, textarea, pre"
                ) &&
                ["auto", "scroll"].includes(getComputedStyle(el).overflowX) &&
                el.scrollWidth > el.clientWidth + 1
            )
            .map((el) => el.className)
        );
        expect(wide).toEqual([]);
        // Names on tabs and buttons do not run into the next one.
        const cut = await dialog.evaluate((root) =>
          Array.from(root.querySelectorAll<HTMLElement>("button"))
            .filter((el) => el.scrollWidth > el.clientWidth + 1)
            .map((el) => el.textContent)
        );
        expect(cut).toEqual([]);
        // The dialog's last button can be reached.
        const last = dialog.locator("button").last();
        await last.scrollIntoViewIfNeeded();
        await expect(last).toBeInViewport({ ratio: 0.9 });
        // By the player too: whatever is taller than its box can be swiped.
        const stuck = await dialog.evaluate((root) =>
          [root, ...Array.from(root.querySelectorAll<HTMLElement>("*"))]
            .filter((el) => {
              const { overflowY } = getComputedStyle(el);
              return (
                ["hidden", "clip"].includes(overflowY) &&
                el.clientHeight > 40 &&
                el.scrollHeight > el.clientHeight + 1
              );
            })
            .map((el) => el.className)
        );
        expect(stuck).toEqual([]);
      }
    });
  }

  test("TC-P14S03-E2E-02: every Settings tab has finger-sized controls", async ({
    page,
  }) => {
    await page.goto("/");
    await openFromMenu(page, "btn-open-settings");
    const tabs = page.getByTestId("settings-modal").getByRole("tab");
    const count = await tabs.count();
    expect(count).toBe(4);
    for (let i = 0; i < count; i += 1) {
      await tabs.nth(i).tap();
      expect(await smallControls(page, "settings-modal")).toEqual([]);
    }
  });

  test("TC-P14S03-E2E-03: the play screen, the menu and the move list have finger-sized controls", async ({
    page,
  }) => {
    await page.goto("/");
    await openFromMenu(page, "btn-import-pgn");
    await page.getByTestId("pgn-import-textarea").fill(P1_PGN);
    await page.getByTestId("btn-confirm-import-pgn").tap();
    await expect(page.getByTestId("strip-move-30")).toBeVisible();
    await page.getByTestId("strip-btn-prev").tap();
    await expect(page.getByTestId("history-review-banner")).toBeVisible();
    expect(await smallControls(page, "chessforge-app")).toEqual([]);
    await page.getByTestId("btn-open-phone-menu").tap();
    expect(await smallControls(page, "phone-menu")).toEqual([]);
  });

  test("TC-P14S03-E2E-09: the marks on the advantage graph stay dots on their points", async ({
    page,
  }) => {
    await page.goto("/");
    await openFromMenu(page, "btn-import-pgn");
    await page
      .getByTestId("pgn-import-textarea")
      .fill('[Result "0-1"]\n\n1. f3 e5 2. g4 Qh4# 0-1');
    await page.getByTestId("btn-confirm-import-pgn").tap();
    await page.getByTestId("btn-close-result").tap();
    await page.getByTestId("btn-analyze-game").tap();
    await expect(page.getByTestId("game-analysis-panel")).toHaveAttribute(
      "data-status",
      "done",
      { timeout: 20_000 }
    );
    const dot = await page.getByTestId("advantage-marker-2").boundingBox();
    expect(dot).not.toBeNull();
    expect(dot?.width).toBeLessThanOrEqual(12);
    expect(dot?.height).toBeLessThanOrEqual(12);
  });

  for (const [file, fen] of [
    ["a", "8/P6k/8/8/8/8/8/K7 w - - 0 1"],
    ["d", "8/3P3k/8/8/8/8/8/K7 w - - 0 1"],
    ["e", "8/4P2k/8/8/8/8/8/K7 w - - 0 1"],
  ] as const) {
    test(`TC-P14S03-E2E-04: promotion by touch on the ${file} file, with every piece in reach`, async ({
      page,
    }) => {
      await page.goto("/");
      await openFromMenu(page, "btn-fen-workflow");
      await page.getByTestId("fen-input-textarea").fill(fen);
      await page.getByTestId("btn-load-fen").tap();
      await page.getByTestId(`board-square-${file}7`).tap();
      await page.getByTestId(`board-square-${file}8`).tap();
      // Fully visible: the board cuts off whatever sticks out of it.
      for (const piece of ["q", "r", "b", "n"]) {
        await expect(
          page.getByTestId(`promotion-choice-${piece}`)
        ).toBeInViewport({ ratio: 1 });
      }
      await page.getByTestId("promotion-choice-n").tap();
      await expect(page.getByTestId("strip-move-0")).toHaveText(`${file}8=N`);
    });
  }
});

test("TC-P14S03-E2E-08: the coordinate trainer shows the whole board", async ({
  page,
}) => {
  await page.goto("/");
  await openFromMenu(page, "btn-open-training");
  for (const size of [PHONE, ON_ITS_SIDE]) {
    await page.setViewportSize(size);
    const grid = page.locator(".coordinate-trainer__grid");
    const board = await grid.boundingBox();
    const corner = await page.getByTestId("trainer-square-h1").boundingBox();
    await expect(page.getByTestId("trainer-square-a1")).toBeInViewport({
      ratio: 1,
    });
    await expect(page.getByTestId("trainer-target")).toBeInViewport();
    expect(board).not.toBeNull();
    expect(corner).not.toBeNull();
    if (!board || !corner) continue;
    expect(corner.x + corner.width).toBeLessThanOrEqual(
      board.x + board.width + 1
    );
    expect(corner.y + corner.height).toBeLessThanOrEqual(
      board.y + board.height + 1
    );
    expect(Math.abs(corner.width - corner.height)).toBeLessThanOrEqual(1);
    expect(corner.width).toBeGreaterThanOrEqual(size === PHONE ? 40 : 33);
  }
});

test.describe("Touch on the board (P14-S03)", () => {
  test("TC-P14S03-E2E-05: long press marks a square and draws an arrow; a tap clears them", async ({
    page,
  }) => {
    await page.goto("/");
    const touch = await finger(page);
    const e4 = await squareCentre(page, "e4");
    await touch.down(e4);
    await expect(page.getByTestId("annotation-highlight-e4")).toBeVisible();
    await touch.up();
    await expect(page.getByTestId("annotation-highlight-e4")).toBeVisible();

    const g1 = await squareCentre(page, "g1");
    const f3 = await squareCentre(page, "f3");
    await touch.down(g1);
    await expect(page.getByTestId("annotation-highlight-g1")).toBeVisible();
    await touch.move(g1, f3);
    await touch.up();
    await expect(page.getByTestId("annotation-arrow-g1-f3")).toBeVisible();
    await expect(page.getByTestId("annotation-highlight-e4")).toBeVisible();
    // The knight has not moved, and the page has not scrolled.
    await expect(page.getByTestId("move-strip")).toContainText("No moves yet");
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    await page.getByTestId("board-square-a5").tap();
    await expect(page.getByTestId("board-annotation-overlay")).toHaveCount(0);
  });

  test("TC-P14S03-E2E-06: a piece dragged at once moves, as before", async ({
    page,
  }) => {
    await page.goto("/");
    const touch = await finger(page);
    const e2 = await squareCentre(page, "e2");
    const e4 = await squareCentre(page, "e4");
    await touch.down(e2);
    await touch.move(e2, e4);
    await touch.up();
    await expect(page.getByTestId("strip-move-0")).toHaveText("e4");
    await expect(page.getByTestId("board-annotation-overlay")).toHaveCount(0);
  });

  test("TC-P14S03-E2E-07: a tap on the hint explains it", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("btn-hint").tap();
    await expect(page.getByTestId("hint-card")).toBeVisible({
      timeout: 15_000,
    });
    await page.getByTestId("hint-card-body").tap();
    const tooltip = page.getByTestId("hint-card-tooltip");
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toBeInViewport({ ratio: 1 });
  });
});
