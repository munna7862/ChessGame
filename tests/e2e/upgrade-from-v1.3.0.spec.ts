import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { clickMove } from "./helpers/layoutFixtures";

/**
 * Phase 13 · Sprint 40, CHK-40-01 in the browser: the local storage that
 * v1.3.0's own code wrote (a game against Level 5 after 1. e4 e5 2. Nf3 Nc6)
 * opens in this build: the game is offered and resumes, the computer at
 * Level 5 answers the next move, and Settings › Engine shows Level 5.
 */
const v130Storage = JSON.parse(
  fs.readFileSync(
    path.join(process.cwd(), "tests/e2e/fixtures/v1.3.0-storage.json"),
    "utf-8"
  )
) as Record<string, string>;

test.describe("Upgrade from v1.3.0 (P13-S40, CHK-40-01)", () => {
  test("TC-P13S40-E2E-01: a v1.3.0 game and level carry over, and the computer plays on", async ({
    page,
  }) => {
    await page.addInitScript((entries) => {
      if (!window.sessionStorage.getItem("v130-seeded")) {
        window.sessionStorage.setItem("v130-seeded", "1");
        for (const [key, value] of entries) {
          window.localStorage.setItem(key, value);
        }
      }
    }, Object.entries(v130Storage));
    await page.goto("/");

    await expect(page.getByTestId("game-recovery-modal")).toBeVisible();
    await expect(page.getByTestId("recovery-move-count")).toContainText("4");
    await page.getByTestId("btn-continue-game").click();

    const history = page.getByTestId("move-history-panel");
    for (const san of ["e4", "e5", "Nf3", "Nc6"]) {
      await expect(history.getByText(san, { exact: true })).toBeVisible();
    }

    // White plays on; Stockfish 19 at Level 5 answers with a legal move.
    await clickMove(page, "f1", "c4");
    await expect(history.getByText("Bc4", { exact: true })).toBeVisible();
    // Black's reply hands the move back to White.
    await expect(page.getByTestId("turn-indicator")).toContainText(
      "White to move",
      { timeout: 20_000 }
    );

    await page.getByTestId("btn-open-settings").click();
    await page.getByTestId("tab-engine").click();
    await expect(
      page.getByTestId("engine-difficulty-level-label")
    ).toContainText("Level 5");
  });
});
