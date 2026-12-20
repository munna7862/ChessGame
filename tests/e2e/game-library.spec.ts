import { test, expect } from "@playwright/test";
import { clickMove, isInWindow, pageMetrics } from "./helpers/layoutFixtures";
import {
  LIBRARY_KEY,
  seedLibrary,
  seededLibrary,
} from "./helpers/libraryFixtures";

/**
 * Phase 13 · Sprint 39: the game library.
 * Reference: docs/testing/test_cases_catalog_P13_S39.md
 * (TC-P13S39-E2E-01 to -03)
 */

const FOOLS_MATE: [string, string][] = [
  ["f2", "f3"],
  ["e7", "e5"],
  ["g2", "g4"],
  ["d8", "h4"],
];

test.describe("Game library (P13-S39)", () => {
  test("TC-P13S39-E2E-01: a finished game is in the library, opens with Ctrl+L and reopens with its moves", async ({
    page,
  }) => {
    await page.goto("/");
    for (const [from, to] of FOOLS_MATE) {
      await clickMove(page, from, to);
    }
    await expect(page.getByTestId("game-result-modal")).toBeVisible();
    await page.getByTestId("btn-close-result").click();

    await page.getByTestId("btn-open-library").click();
    const dialog = page.getByTestId("library-modal");
    await expect(dialog.getByTestId("library-count")).toHaveText("1 game");
    await expect(dialog.locator("tbody tr")).toHaveCount(1);
    await expect(dialog.locator("tbody tr")).toContainText("Checkmate");
    await page.getByTestId("btn-close-library").click();

    await page.keyboard.press("Control+l");
    await expect(page.getByTestId("library-modal")).toBeVisible();
    await page.locator("[data-testid^='library-open-']").click();
    await expect(page.getByTestId("library-banner")).toContainText(
      "From your library: White vs Black"
    );
    await expect(page.getByTestId("move-count-badge")).toHaveText("4 plies");
    await expect(page.getByTestId("move-history-panel")).toContainText("Qh4#");
  });

  test("TC-P13S39-E2E-02: 500 games render quickly, filter, and a new game removes the oldest", async ({
    page,
  }) => {
    await seedLibrary(page, seededLibrary(500));
    await page.goto("/");
    await expect(page.getByTestId("chess-board")).toBeVisible();

    // Time from the click to the list's first page (25 rows) in the page.
    // React may commit the update in a microtask after the event, so check
    // after each microtask and then each frame, for up to two seconds.
    const renderMs = await page.evaluate(async () => {
      const button = document.querySelector<HTMLButtonElement>(
        "[data-testid='btn-open-library']"
      );
      const rowCount = (): number =>
        document.querySelectorAll("[data-testid='library-table'] tbody tr")
          .length;
      const t0 = performance.now();
      button?.click();
      for (let i = 0; i < 20 && rowCount() !== 25; i += 1) {
        await Promise.resolve();
      }
      while (rowCount() !== 25 && performance.now() - t0 < 2000) {
        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => resolve());
        });
      }
      const rows = rowCount();
      const ms = performance.now() - t0;
      return rows === 25 ? Math.max(ms, 0.01) : -rows;
    });
    test.info().annotations.push({
      type: "library-render-ms",
      description: renderMs.toFixed(1),
    });
    console.info(`TC-P13S39-E2E-02 library render: ${renderMs.toFixed(1)} ms`);
    expect(renderMs).toBeGreaterThan(0);
    expect(renderMs).toBeLessThan(100);

    const dialog = page.getByTestId("library-modal");
    await expect(dialog.getByTestId("library-count")).toHaveText("500 games");
    // Every game can be reached: five more pages draw all 500 rows.
    for (let more = 1; more <= 5; more += 1) {
      await dialog.getByTestId("btn-library-show-more").click();
    }
    await expect(dialog.locator("tbody tr")).toHaveCount(500);
    await expect(dialog.getByTestId("btn-library-show-more")).toHaveCount(0);
    await dialog.getByTestId("library-filter-opening").fill("sicil");
    await expect(dialog.getByTestId("library-count")).toHaveText(
      "500 games, 250 shown"
    );
    await dialog.getByTestId("library-filter-opening").fill("");
    await page.getByTestId("btn-close-library").click();

    for (const [from, to] of FOOLS_MATE) {
      await clickMove(page, from, to);
    }
    await expect(
      page.getByText(
        "Game saved to your library. To make room, the oldest unstarred game was removed."
      )
    ).toBeVisible();
    const stored = await page.evaluate(
      (key) => JSON.parse(window.localStorage.getItem(key) ?? "{}"),
      LIBRARY_KEY
    );
    expect(stored.entries).toHaveLength(500);
    expect(stored.entries.some((e: { id: string }) => e.id === "seed-0")).toBe(
      false
    );
  });

  for (const size of [
    { width: 800, height: 600 },
    { width: 1200, height: 800 },
    { width: 1920, height: 1080 },
  ]) {
    test(`TC-P13S39-E2E-03: the dialog and the dock fit at ${size.width}×${size.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await seedLibrary(page, seededLibrary(40));
      await page.goto("/");

      // No label in the three-column block is clipped.
      const clipped = await page.evaluate(() => {
        const out: string[] = [];
        document
          .querySelectorAll(
            ".game-action-dock__util-pair .game-action-dock__util-btn"
          )
          .forEach((button) => {
            const label = button.querySelector("span:last-child");
            if (!(label instanceof HTMLElement)) return;
            if (
              label.scrollWidth > label.clientWidth + 1 ||
              button.scrollWidth > button.clientWidth + 1
            ) {
              out.push(label.textContent ?? "");
            }
          });
        return out;
      });
      expect(clipped).toEqual([]);
      const pairRows = await page.evaluate(() => {
        const tops = new Set<number>();
        document
          .querySelectorAll(".game-action-dock__util-pair > button")
          .forEach((b) => tops.add(Math.round(b.getBoundingClientRect().top)));
        return tops.size;
      });
      expect(pairRows).toBe(size.width <= 520 ? 3 : 2);

      await page.getByTestId("btn-open-library").click();
      await expect(page.getByTestId("library-modal")).toBeVisible();
      for (const id of [
        "library-modal",
        "btn-close-library",
        "btn-library-export-shown",
      ]) {
        expect(await isInWindow(page, id), `${id} is in the window`).toBe(true);
      }
      const m = await pageMetrics(page);
      expect(m.scrollWidth).toBeLessThanOrEqual(m.innerWidth);
      // A row's Open, PGN and Delete stay in view inside the table, even
      // where the other columns scroll sideways.
      const actionsVisible = await page.evaluate(() => {
        const wrap = document.querySelector(".library-modal__table-wrap");
        const row = document.querySelector(
          ".library-modal__table tbody .library-modal__actions-row"
        );
        if (!(wrap instanceof HTMLElement) || !(row instanceof HTMLElement)) {
          return false;
        }
        const w = wrap.getBoundingClientRect();
        const r = row.getBoundingClientRect();
        return r.left >= w.left - 1 && r.right <= w.right + 1;
      });
      expect(actionsVisible).toBe(true);
      if (size.width >= 1200) {
        const dialogWidth = await page
          .getByTestId("library-modal")
          .evaluate((el) => el.getBoundingClientRect().width);
        expect(dialogWidth).toBeGreaterThan(900);
      }
      await page.getByTestId("btn-close-library").click();

      if (size.width === 800) {
        await page.getByTestId("btn-open-settings").click();
        await page.getByTestId("tab-gameplay").click();
        await page.getByTestId("switch-library-cvc").scrollIntoViewIfNeeded();
        await expect(page.getByTestId("switch-library-cvc")).toBeVisible();
        expect(await isInWindow(page, "btn-done-settings")).toBe(true);
      }
    });
  }
});
