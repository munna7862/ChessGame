import { test, expect } from "@playwright/test";

/**
 * Phase 13 · Sprint 11: Book moves (v1.1 backlog BL-1102 part B)
 * Reference: docs/testing/test_cases_catalog_P13_S11.md (TC-P13S11-E2E-01)
 */

test.describe("ChessForge book moves E2E", () => {
  test("TC-P13S11-E2E-01: book moves follow the position and the open list fits the page", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto("/");
    await expect(page.getByTestId("chess-board")).toBeVisible();

    const summary = page.getByTestId("book-moves-summary");
    await expect(summary).toHaveText("Book moves (20)");

    await page.getByTestId("board-square-e2").click();
    await page.getByTestId("board-square-e4").click();
    await expect(page.getByTestId("move-count-badge")).toHaveText("1 ply");

    await summary.click();
    const sicilian = page.getByTestId("book-move-c5");
    await expect(sicilian).toBeVisible();
    await expect(sicilian).toContainText("B20");
    await expect(sicilian).toContainText("Sicilian Defense");

    const metrics = await page.evaluate(() => {
      const book = document.querySelector<HTMLElement>(
        '[data-testid="book-moves"]'
      );
      return {
        bookOverflowX: book ? book.scrollWidth - book.clientWidth : -1,
        docOverflowX:
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
        docOverflowY:
          document.documentElement.scrollHeight -
          document.documentElement.clientHeight,
      };
    });
    expect(metrics.bookOverflowX).toBe(0);
    expect(metrics.docOverflowX).toBeLessThanOrEqual(0);
    expect(metrics.docOverflowY).toBeLessThanOrEqual(0);

    await page.getByTestId("board-square-c7").click();
    await page.getByTestId("board-square-c5").click();
    await expect(page.getByTestId("book-move-c5")).toHaveCount(0);
    await expect(page.getByTestId("book-move-Nf3")).toContainText(
      "Sicilian Defense"
    );
  });
});
