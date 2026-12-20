import { test, expect, type Page } from "@playwright/test";
import { isInWindow } from "./helpers/layoutFixtures";

/**
 * Phase 13 · Sprint 37: Stockfish 19 Lite and Elo opponents.
 * The real engine runs in its worker in these tests.
 * Reference: docs/testing/test_cases_catalog_P13_S37.md
 * (TC-P13S37-E2E-01 to -03)
 */

async function plies(page: Page): Promise<number> {
  const text = (await page.getByTestId("move-count-badge").textContent()) ?? "";
  return Number.parseInt(text, 10);
}

test.describe("Elo opponents (P13-S37)", () => {
  test("TC-P13S37-E2E-01: the engine loads as WebAssembly and two Elo 1500 sides play ten engine moves", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const wasm = page.waitForResponse((r) =>
      r.url().endsWith("/vendor/stockfish/stockfish-19-lite-single.wasm")
    );
    await page.goto("/");

    await page.getByTestId("btn-reset-game").click();
    await page.getByTestId("mode-engine-vs-engine").click();
    for (const side of ["white", "black"] as const) {
      await page.getByTestId(`${side}-strength-elo`).click();
      await page.getByTestId(`${side}-elo-number`).fill("1500");
      await expect(page.getByTestId(`${side}-elo-range`)).toHaveValue("1500");
    }
    await page.getByTestId("btn-submit-new-game").click();

    const response = await wasm;
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/wasm");

    await expect(page.getByTestId("player-rating-w")).toHaveText("Elo 1500");
    await expect(page.getByTestId("player-rating-b")).toHaveText("Elo 1500");
    await expect(page.getByTestId("player-name-w")).toHaveText(
      "Stockfish (White)"
    );

    await page.getByTestId("btn-engine-speed-fast").click();
    await expect
      .poll(() => plies(page), { timeout: 75_000, intervals: [500] })
      .toBeGreaterThanOrEqual(10);
  });

  test("TC-P13S37-E2E-01: an Elo opponent replies and the evaluation bar works in the same game", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.goto("/");

    await page.getByTestId("btn-open-settings").click();
    await page.getByTestId("tab-gameplay").click();
    await page.getByTestId("switch-eval-bar").click();
    await page.getByTestId("btn-done-settings").click();

    await page.getByTestId("btn-reset-game").click();
    await page.getByTestId("mode-human-vs-engine").click();
    await page.getByTestId("engine-strength-elo").click();
    await page.getByTestId("engine-elo-pick-1600").click();
    await page.getByTestId("btn-submit-new-game").click();
    await expect(page.getByTestId("player-rating-b")).toHaveText("Elo 1600");

    const bar = page.getByTestId("evaluation-bar");
    await expect(bar).toHaveAttribute("data-status", "ready", {
      timeout: 15_000,
    });

    await page.getByTestId("board-square-e2").click();
    await page.getByTestId("board-square-e4").click();
    await expect(page.getByTestId("turn-indicator")).toHaveText(
      "White to move",
      { timeout: 15_000 }
    );
    await expect(page.getByTestId("move-count-badge")).toHaveText("2 plies");
    await expect(bar).toHaveAttribute("data-status", "ready", {
      timeout: 15_000,
    });
    await expect(page.getByTestId("evaluation-bar-label")).not.toHaveText("…");
  });

  test("TC-P13S37-E2E-03: New Game fits at 800×600 with Elo on both sides of Computer vs Computer", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await page.goto("/");
    await page.getByTestId("btn-reset-game").click();
    await page.getByTestId("mode-engine-vs-engine").click();
    await page.getByTestId("white-strength-elo").click();
    await page.getByTestId("black-strength-elo").click();

    for (const id of [
      "new-game-modal",
      "btn-close-modal",
      "btn-cancel-new-game",
      "btn-submit-new-game",
    ]) {
      expect(await isInWindow(page, id), `${id} is in the window`).toBe(true);
    }
    // Each side's Elo controls are reachable inside the dialog.
    for (const side of ["white", "black"] as const) {
      const number = page.getByTestId(`${side}-elo-number`);
      await number.scrollIntoViewIfNeeded();
      await expect(number).toBeVisible();
      const box = await number.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x + box!.width).toBeLessThanOrEqual(800);
    }
    expect(await isInWindow(page, "btn-submit-new-game")).toBe(true);
  });
});
