import { test, expect, type Page } from "@playwright/test";

/**
 * Phase 13 Sprint 04: coordinate training (BL-1109 part A).
 * Reference: docs/testing/test_cases_catalog_P13_S04.md (E2E-P13S04-01, E2E-P13S04-02)
 */

async function currentTarget(page: Page): Promise<string> {
  const text = (await page.getByTestId("trainer-target").textContent()) ?? "";
  const match = /^Find ([a-h][1-8])$/.exec(text.trim());
  if (!match?.[1]) throw new Error(`No target square in "${text}"`);
  return match[1];
}

test.describe("Coordinate training", () => {
  test("E2E-P13S04-01: a timed round scores clicks and reports the result", async ({
    page,
  }) => {
    await page.clock.install();
    await page.goto("/");
    await page.getByTestId("btn-open-training").click();

    const modal = page.getByTestId("coordinate-trainer-modal");
    await expect(modal).toBeVisible();
    await expect(modal).toHaveAttribute("data-phase", "ready");
    await expect(page.getByTestId("trainer-clock")).toHaveText("0:30");

    await page.getByTestId("btn-trainer-start").click();
    await expect(modal).toHaveAttribute("data-phase", "running");

    for (let i = 0; i < 3; i += 1) {
      const square = await currentTarget(page);
      await page.getByTestId(`trainer-square-${square}`).click();
      await expect(page.getByTestId("trainer-score")).toHaveText(
        `${i + 1} correct`
      );
    }

    const target = await currentTarget(page);
    const wrong = target === "a1" ? "h8" : "a1";
    await page.getByTestId(`trainer-square-${wrong}`).click();
    await expect(page.getByTestId("trainer-misses")).toHaveText("1 missed");

    await page.clock.fastForward(31_000);
    await expect(modal).toHaveAttribute("data-phase", "finished");
    await expect(page.getByTestId("trainer-result")).toHaveText(
      "3 correct, 1 missed (75% right). Best so far: 3."
    );
    await expect(page.getByTestId("btn-trainer-start")).toHaveText(
      "Play again"
    );

    await page.keyboard.press("Escape");
    await expect(modal).toBeHidden();
    await expect(page.getByTestId("chess-board-wrapper")).toBeVisible();
  });

  test("E2E-P13S04-02: Black side and coordinates fit a 1200×800 window", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto("/");
    await page.getByTestId("btn-open-training").click();

    await page.getByTestId("trainer-side-b").click();
    const board = page.getByTestId("trainer-board");
    await expect(board).toHaveAttribute("data-orientation", "b");
    await page.getByTestId("trainer-show-coordinates").check();
    await expect(board).toContainText("hgfedcba");

    const box = await page
      .getByTestId("coordinate-trainer-modal")
      .boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(800);
      expect(box.x + box.width).toBeLessThanOrEqual(1200);
    }
    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflows).toBe(false);

    // The bottom-left square is h8 from Black's side.
    const squares = board.locator(".coordinate-trainer__square");
    await expect(squares.last()).toHaveAttribute("aria-label", "a8");
    await expect(squares.nth(56)).toHaveAttribute("aria-label", "h8");

    await page.getByTestId("btn-close-trainer").click();
    await expect(page.getByTestId("coordinate-trainer-modal")).toBeHidden();
  });
});
