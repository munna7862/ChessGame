import { test, expect, type Page } from "@playwright/test";

/**
 * Phase 12 · Sprint 06: UI Studio Refresh acceptance gate
 * Cross-checks the Phase 12 features together across viewports, themes and
 * accessibility modes, and records network and memory budgets.
 * Reference: docs/testing/test_cases_catalog_P12_S06.md (TC-P12S06-E2E-01 to -06)
 */

const UI_THEMES = [
  "midnight-slate",
  "walnut-study",
  "obsidian-dark",
  "daylight-paper",
] as const;

const readOverflow = (page: Page) =>
  page.evaluate(() => ({
    vertical: document.documentElement.scrollHeight > window.innerHeight,
    horizontal: document.documentElement.scrollWidth > window.innerWidth,
  }));

const openSettingsTab = async (page: Page, tab: string) => {
  await page.getByTestId("btn-open-settings").click();
  await page.getByTestId(`tab-${tab}`).click();
};

const enableEvalBar = async (page: Page) => {
  await openSettingsTab(page, "gameplay");
  await page.getByTestId("switch-eval-bar").click();
  await expect(page.getByTestId("switch-eval-bar")).toHaveAttribute(
    "aria-checked",
    "true"
  );
  await page.getByTestId("btn-done-settings").click();
  await expect(page.getByTestId("evaluation-bar")).toBeVisible();
};

const squareCenter = async (page: Page, square: string) => {
  const box = await page.getByTestId(`board-square-${square}`).boundingBox();
  if (!box) throw new Error(`square ${square} is not laid out`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

test.describe("ChessForge Phase 12 UI acceptance gate", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("TC-P12S06-E2E-01: no overflow at 1200x800 and 1440x900 with and without the evaluation bar", async ({
    page,
  }) => {
    for (const evalBar of [false, true]) {
      if (evalBar) {
        await enableEvalBar(page);
      }
      for (const size of [
        { width: 1200, height: 800 },
        { width: 1440, height: 900 },
      ]) {
        await page.setViewportSize(size);
        await expect(page.getByTestId("chess-board")).toBeVisible();
        await expect(page.getByTestId("game-action-dock")).toBeVisible();
        await expect(page.getByTestId("move-history-panel")).toBeVisible();
        expect(await readOverflow(page)).toEqual({
          vertical: false,
          horizontal: false,
        });
      }
    }

    // The bar sits beside the board and matches its height.
    const layout = await page.evaluate(() => {
      const bar = document
        .querySelector('[data-testid="evaluation-bar"]')
        ?.getBoundingClientRect();
      const board = document
        .querySelector('[data-testid="chess-board-wrapper"]')
        ?.getBoundingClientRect();
      return {
        barRight: bar?.right ?? 0,
        boardLeft: board?.left ?? 0,
        heightDelta: Math.abs((bar?.height ?? 0) - (board?.height ?? -100)),
      };
    });
    expect(layout.barRight).toBeLessThanOrEqual(layout.boardLeft);
    expect(layout.heightDelta).toBeLessThanOrEqual(2);
  });

  test("TC-P12S06-E2E-02: 800x600 stays usable with the evaluation bar on", async ({
    page,
  }) => {
    await enableEvalBar(page);
    await page.setViewportSize({ width: 800, height: 600 });
    await expect(page.getByTestId("chess-board")).toBeVisible();
    await expect(page.getByTestId("evaluation-bar")).toBeVisible();
    expect((await readOverflow(page)).horizontal).toBe(false);

    await page.getByTestId("board-square-e2").click();
    await page.getByTestId("board-square-e4").click();
    await expect(page.getByTestId("turn-indicator")).toContainText(
      "Black to move"
    );
  });

  test("TC-P12S06-E2E-03: all four UI themes apply at 1200x800 without overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    const app = page.getByTestId("chessforge-app");

    for (const theme of UI_THEMES) {
      await openSettingsTab(page, "appearance");
      await page.getByTestId(`ui-theme-option-${theme}`).click();
      await page.getByTestId("btn-done-settings").click();
      await expect(app).toHaveAttribute("data-ui-theme", theme);
      await expect(page.getByTestId("chess-board")).toBeVisible();
      expect(await readOverflow(page)).toEqual({
        vertical: false,
        horizontal: false,
      });
    }

    await page.reload();
    await expect(app).toHaveAttribute("data-ui-theme", "daylight-paper");
  });

  test("TC-P12S06-E2E-04: drag-and-drop, right-click arrow, history scrubbing and evaluation bar work together", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await enableEvalBar(page);

    // 1. e4 by pointer drag.
    const e2 = await squareCenter(page, "e2");
    const e4 = await squareCenter(page, "e4");
    await page.mouse.move(e2.x, e2.y);
    await page.mouse.down();
    await page.mouse.move(e4.x, e4.y, { steps: 8 });
    await page.mouse.up();
    await expect(page.getByTestId("turn-indicator")).toContainText(
      "Black to move"
    );

    // 1... e5 and 2. Nf3 by click.
    await page.getByTestId("board-square-e7").click();
    await page.getByTestId("board-square-e5").click();
    await page.getByTestId("board-square-g1").click();
    await page.getByTestId("board-square-f3").click();
    await expect(page.getByTestId("turn-indicator")).toContainText(
      "Black to move"
    );

    // Right-drag arrow on the live position.
    const b8 = await squareCenter(page, "b8");
    const c6 = await squareCenter(page, "c6");
    await page.mouse.move(b8.x, b8.y);
    await page.mouse.down({ button: "right" });
    await page.mouse.move(c6.x, c6.y, { steps: 4 });
    await page.mouse.up({ button: "right" });
    await expect(page.getByTestId("annotation-arrow-b8-c6")).toBeVisible();

    // The bar evaluates the live position.
    const bar = page.getByTestId("evaluation-bar");
    await expect(bar).toHaveAttribute("data-status", "ready", {
      timeout: 15000,
    });

    // Scrub back to the start: board read-only, bar re-evaluates that position.
    await page.getByTestId("history-btn-start").click();
    await expect(page.getByTestId("history-review-banner")).toBeVisible();
    await expect(
      page.getByTestId("board-square-e2").locator('[data-testid="piece-wp"]')
    ).toBeVisible();
    await expect(page.getByTestId("board-annotation-overlay")).toHaveCount(0);
    await expect(bar).toHaveAttribute("data-status", "ready", {
      timeout: 15000,
    });

    // Back to live.
    await page.getByTestId("btn-jump-to-live").click();
    await expect(page.getByTestId("history-review-banner")).toHaveCount(0);
    await expect(
      page.getByTestId("board-square-f3").locator('[data-testid="piece-wn"]')
    ).toBeVisible();
    expect(await readOverflow(page)).toEqual({
      vertical: false,
      horizontal: false,
    });
  });

  test("TC-P12S06-E2E-05: reduced motion and forced colors render the Phase 12 surfaces", async ({
    page,
  }) => {
    await page.emulateMedia({
      reducedMotion: "reduce",
      forcedColors: "active",
    });
    await page.setViewportSize({ width: 1200, height: 800 });
    await enableEvalBar(page);

    const fillTransition = await page
      .getByTestId("evaluation-bar-white")
      .evaluate((el) => getComputedStyle(el).transitionDuration);
    expect(["0s", "0.001ms", "1e-06s"]).toContain(fillTransition);

    await page.getByTestId("board-square-d4").click({ button: "right" });
    await expect(page.getByTestId("annotation-highlight-d4")).toBeVisible();
    await page.keyboard.press("Escape");

    await page.getByTestId("board-square-e2").click();
    await page.getByTestId("board-square-e4").click();
    await page.getByTestId("btn-flip-board").click();
    await expect(page.getByTestId("toast")).toBeVisible();
    await expect(page.getByTestId("evaluation-bar")).toHaveAttribute(
      "data-orientation",
      "b"
    );
    expect(await readOverflow(page)).toEqual({
      vertical: false,
      horizontal: false,
    });
  });

  test("TC-P12S06-E2E-06: stays same-origin and inside the 150 MB JS heap budget through a full session", async ({
    page,
  }) => {
    const appOrigin = new URL(page.url()).origin;
    const foreign: string[] = [];
    page.on("request", (request) => {
      const url = request.url();
      if (url.startsWith("data:") || url.startsWith("blob:")) return;
      if (new URL(url).origin !== appOrigin) foreign.push(url);
    });

    await enableEvalBar(page);
    await page.getByTestId("btn-reset-game").click();
    await page.getByTestId("mode-human-vs-engine").click();
    await page.getByTestId("btn-submit-new-game").click();
    await page.getByTestId("board-square-e2").click();
    await page.getByTestId("board-square-e4").click();
    await expect(page.getByTestId("turn-indicator")).toHaveText(
      "White to move",
      { timeout: 15000 }
    );
    await expect(page.getByTestId("evaluation-bar")).toHaveAttribute(
      "data-status",
      "ready",
      { timeout: 15000 }
    );

    expect(foreign).toEqual([]);

    const heapBytes = await page.evaluate(() => {
      const perf = performance as Performance & {
        memory?: { usedJSHeapSize: number };
      };
      return perf.memory?.usedJSHeapSize ?? null;
    });
    expect(heapBytes).not.toBeNull();
    expect(heapBytes ?? Number.POSITIVE_INFINITY).toBeLessThan(
      150 * 1024 * 1024
    );
  });
});
