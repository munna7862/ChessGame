import { test, expect } from "@playwright/test";

/**
 * Phase 12 · Sprint 04: Move History Replay Scrubbing & Toast Feedback
 * Reference: docs/testing/test_cases_catalog_P12_S04.md (TC-P12S04-E2E-01 to TC-P12S04-E2E-03)
 */

test.describe("ChessForge move review scrubbing & toasts E2E", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    // 1. e4 e5 2. Nf3
    for (const [from, to] of [
      ["e2", "e4"],
      ["e7", "e5"],
      ["g1", "f3"],
    ] as const) {
      await page.getByTestId(`board-square-${from}`).click();
      await page.getByTestId(`board-square-${to}`).click();
    }
    await expect(page.getByTestId("move-count-badge")).toHaveText("3 plies");
  });

  test("TC-P12S04-E2E-01: transport controls scrub the board and Jump to Live returns", async ({
    page,
  }) => {
    await page.getByTestId("history-btn-prev").click();
    await expect(page.getByTestId("history-review-banner")).toContainText(
      "Reviewing ply 2 of 3"
    );
    await expect(
      page.getByTestId("board-square-f3").locator("[data-piece-type]")
    ).toHaveCount(0);
    await expect(page.getByTestId("chess-board")).toHaveAttribute(
      "aria-disabled",
      "true"
    );

    await page.getByTestId("history-btn-start").click();
    await expect(page.getByTestId("history-review-banner")).toContainText(
      "Reviewing start position"
    );
    await expect(
      page.getByTestId("board-square-e2").locator("[data-piece-type]")
    ).toHaveCount(1);

    await page.getByTestId("btn-jump-to-live").click();
    await expect(page.getByTestId("history-review-banner")).toHaveCount(0);
    await expect(
      page.getByTestId("board-square-f3").locator("[data-piece-type]")
    ).toHaveCount(1);
    await expect(page.getByTestId("chess-board")).toHaveAttribute(
      "aria-disabled",
      "false"
    );
  });

  test("TC-P12S04-E2E-02: keyboard scrubbing inside the move list", async ({
    page,
  }) => {
    const list = page.getByTestId("move-history-scroll-area");
    await list.focus();
    await page.keyboard.press("Home");
    await expect(page.getByTestId("history-review-banner")).toContainText(
      "Reviewing start position"
    );
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("history-review-banner")).toContainText(
      "Reviewing ply 1 of 3"
    );
    await page.keyboard.press("End");
    await expect(page.getByTestId("history-review-banner")).toHaveCount(0);
  });

  test("TC-P12S04-E2E-03: flipping the board shows a toast without shifting the layout", async ({
    page,
  }) => {
    const board = page.getByTestId("chess-board");
    const before = await board.boundingBox();
    await page.getByTestId("btn-flip-board").click();
    await expect(page.getByTestId("toast")).toContainText(
      "Board flipped to Black"
    );
    const after = await board.boundingBox();
    expect(after?.y).toBe(before?.y);
    expect(after?.height).toBe(before?.height);
  });
});
