import { test, expect, type Locator } from "@playwright/test";

/**
 * Phase 13 Sprint 05: blindfold mode (BL-1109 part B).
 * Reference: docs/testing/test_cases_catalog_P13_S05.md (E2E-P13S05-01, E2E-P13S05-02)
 */

async function visibility(locator: Locator): Promise<string> {
  return locator.evaluate((el) => getComputedStyle(el).visibility);
}

test.describe("Blindfold mode", () => {
  test("E2E-P13S05-01: pieces hide, moves still work, and peek shows them while held", async ({
    page,
  }) => {
    await page.goto("/");
    const e2Piece = page.getByTestId("board-square-e2").locator(".chess-piece");
    await expect(e2Piece).toBeVisible();

    await page.getByTestId("btn-toggle-blindfold").click();
    await expect(page.getByTestId("btn-toggle-blindfold")).toHaveText(
      "Blindfold: On"
    );
    await expect(page.getByTestId("blindfold-bar")).toBeVisible();
    await expect(page.getByTestId("chess-board-wrapper")).toHaveClass(
      /board--blindfold/
    );
    expect(await visibility(e2Piece)).toBe("hidden");

    await page.getByTestId("board-square-e2").click();
    await page.getByTestId("board-square-e4").click();
    const e4Piece = page.getByTestId("board-square-e4").locator(".chess-piece");
    await expect(e4Piece).toHaveCount(1);
    expect(await visibility(e4Piece)).toBe("hidden");
    await expect(page.getByTestId("board-square-e4")).toHaveAttribute(
      "aria-label",
      /pawn/i
    );

    const peek = page.getByTestId("btn-blindfold-peek");
    await peek.hover();
    await page.mouse.down();
    await expect(page.getByTestId("blindfold-status")).toHaveText("Peeking");
    expect(await visibility(e4Piece)).toBe("visible");
    await page.mouse.up();
    await expect(page.getByTestId("blindfold-status")).toHaveText(
      "Blindfold: pieces hidden"
    );
    expect(await visibility(e4Piece)).toBe("hidden");

    await page.getByTestId("btn-blindfold-off").click();
    await expect(page.getByTestId("blindfold-bar")).toBeHidden();
    expect(await visibility(e4Piece)).toBe("visible");
  });

  test("E2E-P13S05-02: the bar sits above the board without overflow at 1200×800", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto("/");
    await page.getByTestId("btn-toggle-blindfold").click();
    await expect(page.getByTestId("blindfold-bar")).toBeVisible();

    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflows).toBe(false);

    const bar = await page.getByTestId("blindfold-bar").boundingBox();
    const board = await page.getByTestId("chess-board-wrapper").boundingBox();
    expect(bar).not.toBeNull();
    expect(board).not.toBeNull();
    if (bar && board) {
      expect(bar.y + bar.height).toBeLessThanOrEqual(board.y + 1);
    }
  });
});
