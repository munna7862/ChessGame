import { test, expect } from "@playwright/test";

/**
 * Phase 13 · Sprint 08: Chess960 in the app (v1.1 backlog BL-1101 part B)
 * Reference: docs/testing/test_cases_catalog_P13_S08.md (TC-P13S08-E2E-01)
 */

// Position 0 is BBQNNRKR. After these moves White can castle kingside by
// moving the king (g1) onto its rook (h1).
const TO_CASTLE = [
  ["f2", "f4"],
  ["a7", "a6"],
  ["f1", "f3"],
  ["a6", "a5"],
] as const;

test.describe("ChessForge Chess960 E2E", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto("/");
    await expect(page.getByTestId("chess-board")).toBeVisible();
  });

  test("TC-P13S08-E2E-01: start position 0, castle king onto rook, and resume after a reload", async ({
    page,
  }) => {
    await page.getByTestId("btn-reset-game").click();
    await expect(page.getByTestId("new-game-modal")).toBeVisible();
    await page.getByTestId("variant-chess960").click();
    await page.getByTestId("input-chess960-id").fill("0");
    await expect(page.getByTestId("chess960-preview")).toHaveText(
      "♗ ♗ ♕ ♘ ♘ ♖ ♔ ♖"
    );
    await page.getByTestId("btn-submit-new-game").click();
    await expect(page.getByTestId("new-game-modal")).not.toBeVisible();

    await expect(
      page.getByTestId("board-square-g1").locator("[data-testid='piece-wk']")
    ).toBeVisible();
    await expect(
      page.getByTestId("board-square-a1").locator("[data-testid='piece-wb']")
    ).toBeVisible();

    for (const [from, to] of TO_CASTLE) {
      await page.getByTestId(`board-square-${from}`).click();
      await page.getByTestId(`board-square-${to}`).click();
    }
    await expect(page.getByTestId("turn-indicator")).toHaveText(
      "White to move"
    );

    // Castle: select the king, then click its own rook.
    await page.getByTestId("board-square-g1").click();
    await page.getByTestId("board-square-h1").click();
    await expect(page.getByTestId("turn-indicator")).toHaveText(
      "Black to move"
    );
    await expect(
      page.getByTestId("board-square-g1").locator("[data-testid='piece-wk']")
    ).toBeVisible();
    await expect(
      page.getByTestId("board-square-f1").locator("[data-testid='piece-wr']")
    ).toBeVisible();
    await expect(page.getByTestId("move-history-panel")).toContainText("O-O");

    await page.reload();
    await expect(page.getByTestId("game-recovery-modal")).toBeVisible();
    await page.getByTestId("btn-continue-game").click();
    await expect(page.getByTestId("game-recovery-modal")).not.toBeVisible();
    await expect(page.getByTestId("turn-indicator")).toHaveText(
      "Black to move"
    );
    await expect(
      page.getByTestId("board-square-f1").locator("[data-testid='piece-wr']")
    ).toBeVisible();
    await expect(
      page.getByTestId("board-square-b1").locator("[data-testid='piece-wb']")
    ).toBeVisible();
    await expect(page.getByTestId("move-history-panel")).toContainText("O-O");
  });
});
