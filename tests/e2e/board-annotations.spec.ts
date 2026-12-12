import { test, expect } from "@playwright/test";

/**
 * Phase 12 · Sprint 05A: Board tactical arrows & square highlights
 * Reference: docs/testing/test_cases_catalog_P12_S05A.md (TC-P12S05A-E2E-01 to TC-P12S05A-E2E-02)
 */

test.describe("ChessForge board annotations E2E", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("TC-P12S05A-E2E-01: right-click highlight and right-drag arrow, cleared by left-click", async ({
    page,
  }) => {
    await page.getByTestId("board-square-e4").click({ button: "right" });
    await expect(page.getByTestId("annotation-highlight-e4")).toHaveAttribute(
      "data-color",
      "green"
    );

    const from = await page.getByTestId("board-square-g1").boundingBox();
    const to = await page.getByTestId("board-square-f3").boundingBox();
    if (!from || !to) throw new Error("board squares not laid out");
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down({ button: "right" });
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, {
      steps: 4,
    });
    await page.mouse.up({ button: "right" });
    await expect(page.getByTestId("annotation-arrow-g1-f3")).toBeVisible();

    await page.getByTestId("board-square-a3").click();
    await expect(page.getByTestId("board-annotation-overlay")).toHaveCount(0);
  });

  test("TC-P12S05A-E2E-02: Escape clears annotations and making a move resets them", async ({
    page,
  }) => {
    await page.getByTestId("board-square-d5").click({ button: "right" });
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("board-annotation-overlay")).toHaveCount(0);

    await page.getByTestId("board-square-d5").click({ button: "right" });
    await page.getByTestId("board-square-e2").click();
    await page.getByTestId("board-square-e4").click();
    await expect(page.getByTestId("board-annotation-overlay")).toHaveCount(0);
  });
});
