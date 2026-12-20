import { test, expect, type Page } from "@playwright/test";
import { Chess } from "chess.js";
import { clickMove, isInWindow, pageMetrics } from "./helpers/layoutFixtures";

/**
 * Phase 13 · Sprint 38: move hints, with the real engine.
 * Reference: docs/testing/test_cases_catalog_P13_S38.md
 * (TC-P13S38-E2E-01 to -02)
 */

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

/** The hint arrow's squares, read from its test id (hint-arrow-g1-f3). */
async function hintSquares(page: Page): Promise<[string, string]> {
  const id =
    (await page
      .locator("[data-testid^='hint-arrow-']")
      .getAttribute("data-testid")) ?? "";
  const [, , from = "", to = ""] = id.split("-");
  return [from, to];
}

/** Labels in the dock's main row that do not fit their button. */
function clippedPrimaryLabels(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const row = document.querySelector(
      "[data-testid='game-action-dock-primary']"
    );
    if (!row) return ["no row"];
    const clipped: string[] = [];
    row.querySelectorAll("button").forEach((button) => {
      const label = button.querySelector("span:last-child");
      if (!(label instanceof HTMLElement)) return;
      const b = button.getBoundingClientRect();
      const l = label.getBoundingClientRect();
      // An icon squeezed narrower than it is drawn counts as clipped too.
      const squeezed = Array.from(button.querySelectorAll("svg")).some(
        (svg) => {
          const w = svg.getBoundingClientRect().width;
          return w > 0 && w < Number(svg.getAttribute("width") ?? 0) - 0.5;
        }
      );
      if (
        squeezed ||
        button.scrollWidth > button.clientWidth + 1 ||
        l.left < b.left - 0.5 ||
        l.right > b.right + 0.5
      ) {
        clipped.push(label.textContent ?? "");
      }
    });
    return clipped;
  });
}

/** The dock's height once no dialog is open or closing. */
async function dockHeight(page: Page): Promise<number> {
  await expect(page.getByTestId("settings-modal")).toHaveCount(0);
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => undefined))
    )
  );
  return (
    (await page.getByTestId("game-action-dock").boundingBox())?.height ?? 0
  );
}

async function setHints(page: Page, on: boolean): Promise<void> {
  await page.getByTestId("btn-open-settings").click();
  await page.getByTestId("tab-gameplay").click();
  const toggle = page.getByTestId("switch-hints");
  if ((await toggle.getAttribute("aria-checked")) !== String(on)) {
    await toggle.click();
  }
  await expect(toggle).toHaveAttribute("aria-checked", String(on));
  await page.getByTestId("btn-done-settings").click();
}

test.describe("Move hints (P13-S38)", () => {
  test("TC-P13S38-E2E-01: against Elo 1500, H shows a legal best move; playing it clears the hint", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.goto("/");
    await page.getByTestId("btn-reset-game").click();
    await page.getByTestId("mode-human-vs-engine").click();
    await page.getByTestId("engine-strength-elo").click();
    await page.getByTestId("engine-elo-number").fill("1500");
    await page.getByTestId("btn-submit-new-game").click();
    await expect(page.getByTestId("player-rating-b")).toHaveText("Elo 1500");

    // The engine loads with the first search; the hint itself takes at
    // most about a second once it has.
    await page.keyboard.press("h");
    await expect(page.getByTestId("hint-card")).toBeVisible({
      timeout: 15_000,
    });
    const [from, to] = await hintSquares(page);
    const legal = new Chess(START)
      .moves({ verbose: true })
      .some((m) => m.from === from && m.to === to);
    expect(legal, `${from}-${to} is legal`).toBe(true);
    await expect(page.getByTestId("hint-card-move")).toContainText("Hint: ");
    await expect(page.getByTestId("btn-hint")).toHaveAttribute(
      "aria-pressed",
      "true"
    );

    // A second hint on a later turn arrives within about 1.5 s.
    await clickMove(page, from, to);
    await expect(page.getByTestId("hint-card")).toHaveCount(0);
    await expect(page.getByTestId("move-count-badge")).toHaveText("2 plies", {
      timeout: 15_000,
    });
    await expect(page.getByTestId("btn-hint")).toBeEnabled();
    const asked = Date.now();
    await page.getByTestId("btn-hint").click();
    await expect(page.getByTestId("hint-card")).toBeVisible({
      timeout: 5_000,
    });
    expect(Date.now() - asked).toBeLessThan(2_500);

    // The tooltip opens on focus and closes on Escape.
    await page.getByTestId("hint-card-body").focus();
    await expect(page.getByTestId("hint-card-tooltip")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("hint-card")).toHaveCount(0);
  });

  for (const size of [
    { width: 800, height: 600 },
    { width: 1025, height: 700 },
    { width: 1200, height: 800 },
    { width: 1920, height: 1080 },
  ]) {
    test(`TC-P13S38-E2E-02: with the hint card shown the page fits and no dock label is clipped at ${size.width}×${size.height}`, async ({
      page,
    }) => {
      test.setTimeout(45_000);
      await page.setViewportSize(size);
      await page.goto("/");

      await setHints(page, false);
      const before = await dockHeight(page);
      await setHints(page, true);
      expect(await clippedPrimaryLabels(page)).toEqual([]);
      expect(await dockHeight(page)).toBeLessThanOrEqual(before + 1);

      await page.getByTestId("btn-hint").click();
      await expect(page.getByTestId("hint-card")).toBeVisible({
        timeout: 15_000,
      });
      await page.evaluate(() => window.scrollTo(0, 0));
      expect(await clippedPrimaryLabels(page)).toEqual([]);
      const m = await pageMetrics(page);
      expect(m.scrollWidth).toBeLessThanOrEqual(m.innerWidth);
      if (size.width > 1024) {
        // Side by side: the whole page, hint card included, fits the window.
        expect(m.scrollHeight).toBeLessThanOrEqual(m.innerHeight);
        expect(await isInWindow(page, "btn-hint")).toBe(true);
        expect(await isInWindow(page, "hint-card")).toBe(true);
      }
    });
  }
});
