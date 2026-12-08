import { test, expect } from "@playwright/test";

/**
 * Phase 04 · Sprint 01: Board Layout and Coordinate System E2E Suite
 * Reference: docs/testing/test_cases_catalog_P04_S01.md (TC-BOARD-25)
 */

test.describe("ChessForge Board Layout & Coordinate System (Phase 04 · Sprint 01)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("TC-BOARD-25: renders chess board with all 64 squares and stable test IDs", async ({
    page,
  }) => {
    const board = page.getByTestId("chess-board");
    await expect(board).toBeVisible();
    await expect(board).toHaveAttribute("data-orientation", "w");

    // Verify key corner squares
    await expect(page.getByTestId("board-square-a1")).toBeVisible();
    await expect(page.getByTestId("board-square-h1")).toBeVisible();
    await expect(page.getByTestId("board-square-a8")).toBeVisible();
    await expect(page.getByTestId("board-square-h8")).toBeVisible();
    await expect(page.getByTestId("board-square-e4")).toBeVisible();

    // Verify coordinates
    await expect(page.getByTestId("board-coordinates-ranks")).toBeVisible();
    await expect(page.getByTestId("board-coordinates-files")).toBeVisible();
    await expect(page.getByTestId("coordinate-rank-8")).toBeVisible();
    await expect(page.getByTestId("coordinate-file-a")).toBeVisible();
  });

  test("should flip board orientation between White and Black perspectives", async ({
    page,
  }) => {
    const flipButton = page.getByTestId("btn-flip-board");
    await expect(flipButton).toBeVisible();
    await expect(flipButton).toContainText("White");

    const board = page.getByTestId("chess-board");
    await expect(board).toHaveAttribute("data-orientation", "w");

    // Click flip button to switch to Black perspective
    await flipButton.click();
    await expect(flipButton).toContainText("Black");
    await expect(board).toHaveAttribute("data-orientation", "b");

    // Click flip button again to return to White perspective
    await flipButton.click();
    await expect(flipButton).toContainText("White");
    await expect(board).toHaveAttribute("data-orientation", "w");
  });

  test("should handle square interaction and update selection indicator", async ({
    page,
  }) => {
    const squareE2 = page.getByTestId("board-square-e2");
    await expect(squareE2).toBeVisible();

    await squareE2.click();

    const indicator = page.getByTestId("selected-square-indicator");
    await expect(indicator).toBeVisible();
    await expect(indicator).toContainText("Selected: e2");
  });

  test("TC-P12S01-07: fits 1200x800 studio layout with zero vertical page scroll", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 800 });

    await expect(page.getByTestId("app-header")).toBeVisible();
    await expect(page.getByTestId("player-panel-b")).toBeVisible();
    await expect(page.getByTestId("chess-board")).toBeVisible();
    await expect(page.getByTestId("player-panel-w")).toBeVisible();
    await expect(page.getByTestId("game-action-dock")).toBeVisible();
    await expect(page.getByTestId("move-history-panel")).toBeVisible();

    const layoutMetrics = await page.evaluate(() => {
      const boardRect = document
        .querySelector('[data-testid="chess-board"]')
        ?.getBoundingClientRect();
      const sidebarRect = document
        .querySelector('[data-testid="sidebar-section"]')
        ?.getBoundingClientRect();
      return {
        scrollHeight: document.documentElement.scrollHeight,
        innerHeight: window.innerHeight,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        boardRight: boardRect?.right ?? 0,
        sidebarLeft: sidebarRect?.left ?? 0,
      };
    });

    expect(layoutMetrics.scrollHeight).toBeLessThanOrEqual(
      layoutMetrics.innerHeight
    );
    expect(layoutMetrics.scrollWidth).toBeLessThanOrEqual(
      layoutMetrics.innerWidth
    );
    // Sidebar renders in right rail beside the board at 1200x800
    expect(layoutMetrics.sidebarLeft).toBeGreaterThanOrEqual(
      layoutMetrics.boardRight
    );
  });

  test("TC-P12S01-08: collapses sidebar below board cleanly at 800x600 without horizontal overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 800, height: 600 });

    await expect(page.getByTestId("chess-board")).toBeVisible();
    await expect(page.getByTestId("game-action-dock")).toBeVisible();

    const stackedMetrics = await page.evaluate(() => {
      const boardSection = document
        .querySelector('[data-testid="board-section"]')
        ?.getBoundingClientRect();
      const sidebarSection = document
        .querySelector('[data-testid="sidebar-section"]')
        ?.getBoundingClientRect();
      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        boardBottom: boardSection?.bottom ?? 0,
        sidebarTop: sidebarSection?.top ?? 0,
      };
    });

    expect(stackedMetrics.scrollWidth).toBeLessThanOrEqual(
      stackedMetrics.innerWidth
    );
    expect(stackedMetrics.sidebarTop).toBeGreaterThanOrEqual(
      stackedMetrics.boardBottom - 1
    );
  });

  test("TC-P12S03-08: supports pointer drag-and-drop move and framed coordinate bezel at 1200x800", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 800 });

    // Drag White pawn from e2 to e4 using mouse pointer
    const e2Box = await page.getByTestId("board-square-e2").boundingBox();
    const e4Box = await page.getByTestId("board-square-e4").boundingBox();
    expect(e2Box).not.toBeNull();
    expect(e4Box).not.toBeNull();

    if (e2Box && e4Box) {
      await page.mouse.move(
        e2Box.x + e2Box.width / 2,
        e2Box.y + e2Box.height / 2
      );
      await page.mouse.down();
      await page.mouse.move(
        e4Box.x + e4Box.width / 2,
        e4Box.y + e4Box.height / 2,
        { steps: 8 }
      );
      await expect(page.getByTestId("board-drag-ghost")).toBeVisible();
      await page.mouse.up();
    }

    await expect(
      page.getByTestId("board-square-e4").locator('[data-testid="piece-wp"]')
    ).toBeVisible();
    await expect(page.getByTestId("turn-indicator")).toContainText(
      "Black to move"
    );

    // Enable framed coordinate bezel and verify zero vertical overflow at 1200x800
    await page.getByTestId("btn-open-settings").click();
    await page.getByTestId("tab-gameplay").click();
    await page.getByTestId("coordinate-style-framed").click();
    await page.getByTestId("btn-done-settings").click();

    await expect(page.getByTestId("chess-board-framed-bezel")).toBeVisible();
    await expect(page.getByTestId("chess-board")).toHaveAttribute(
      "data-coordinate-style",
      "framed"
    );

    const overflow = await page.evaluate(() => ({
      vertical: document.documentElement.scrollHeight > window.innerHeight,
      horizontal: document.documentElement.scrollWidth > window.innerWidth,
    }));
    expect(overflow.vertical).toBe(false);
    expect(overflow.horizontal).toBe(false);
  });
});
