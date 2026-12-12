import { test, expect } from "@playwright/test";

/**
 * Phase 13 · Sprint 01: Opening name and ECO code (v1.1 backlog BL-1102)
 * Reference: docs/testing/test_cases_catalog_P13_S01.md (TC-P13S01-E2E-01 to -02)
 */

const RUY_LOPEZ_MORPHY = [
  ["e2", "e4"],
  ["e7", "e5"],
  ["g1", "f3"],
  ["b8", "c6"],
  ["f1", "b5"],
  ["a7", "a6"],
] as const;

test.describe("ChessForge opening name E2E", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto("/");
    await expect(page.getByTestId("chess-board")).toBeVisible();
  });

  test("TC-P13S01-E2E-01: the opening is named as moves are played and follows review", async ({
    page,
  }) => {
    const label = page.getByTestId("opening-label");
    await expect(label).toHaveCount(0);

    for (const [from, to] of RUY_LOPEZ_MORPHY) {
      await page.getByTestId(`board-square-${from}`).click();
      await page.getByTestId(`board-square-${to}`).click();
    }
    await expect(page.getByTestId("move-count-badge")).toHaveText("6 plies");
    await expect(label).toHaveAttribute("data-eco", "C70");
    await expect(page.getByTestId("opening-name")).toContainText(
      "Ruy Lopez: Morphy Defense"
    );

    await page.getByTestId("history-btn-prev").click();
    await expect(label).toHaveAttribute("data-eco", "C60");

    await page.getByTestId("history-btn-start").click();
    await expect(label).toHaveCount(0);

    await page.getByTestId("btn-jump-to-live").click();
    await expect(label).toHaveAttribute("data-eco", "C70");
  });

  test("TC-P13S01-E2E-02: the opening name stays on one line and truncates instead of overflowing", async ({
    page,
  }) => {
    // 1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6: Sicilian Dragon.
    for (const [from, to] of [
      ["e2", "e4"],
      ["c7", "c5"],
      ["g1", "f3"],
      ["d7", "d6"],
      ["d2", "d4"],
      ["c5", "d4"],
      ["f3", "d4"],
      ["g8", "f6"],
      ["b1", "c3"],
      ["g7", "g6"],
    ] as const) {
      await page.getByTestId(`board-square-${from}`).click();
      await page.getByTestId(`board-square-${to}`).click();
    }
    const label = page.getByTestId("opening-label");
    await expect(label).toHaveAttribute("data-eco", "B70");

    const metrics = await page.evaluate(() => {
      const name = document.querySelector<HTMLElement>(
        '[data-testid="opening-name"]'
      );
      const label = document.querySelector<HTMLElement>(
        '[data-testid="opening-label"]'
      );
      return {
        nameHeight: name?.getBoundingClientRect().height ?? 0,
        lineHeight: name ? parseFloat(getComputedStyle(name).lineHeight) : 0,
        labelOverflow: label ? label.scrollWidth - label.clientWidth : -1,
        textOverflow: name ? getComputedStyle(name).textOverflow : "",
        docOverflowX:
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
        docOverflowY:
          document.documentElement.scrollHeight -
          document.documentElement.clientHeight,
      };
    });
    expect(metrics.nameHeight).toBeLessThanOrEqual(metrics.lineHeight + 1);
    expect(metrics.labelOverflow).toBe(0);
    expect(metrics.textOverflow).toBe("ellipsis");
    expect(metrics.docOverflowX).toBeLessThanOrEqual(0);
    expect(metrics.docOverflowY).toBeLessThanOrEqual(0);
  });
});
