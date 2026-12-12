import { test, expect } from "@playwright/test";

/**
 * Phase 13 · Sprint 27: export a PGN without comment commands
 * Reference: docs/testing/test_cases_catalog_P13_S27.md (TC-P13S27-E2E-01)
 */

const LICHESS = `[Event "Rated rapid game"]
[White "Ana"]
[Black "Ben"]
[Result "*"]

1. e4 { Good start [%clk 0:10:00] [%eval 0.3] } 1... e5 { [%clk 0:09:58] [%cal Gg8f6] } 2. Nf3 { [%clk 0:09:55] } *`;

test.describe("ChessForge plain PGN export E2E", () => {
  test("TC-P13S27-E2E-01: the export can leave out the commands in comments", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto("/");
    await expect(page.getByTestId("chess-board")).toBeVisible();

    await page.getByTestId("btn-import-pgn").click();
    await page.getByTestId("pgn-import-textarea").fill(LICHESS);
    await page.getByTestId("btn-confirm-import-pgn").click();

    await page.getByTestId("btn-export-pgn").click();
    const output = page.getByTestId("pgn-export-textarea");
    await expect(output).toHaveValue(/\[%clk 0:10:00\]/);
    const plain = page.getByTestId("checkbox-export-plain-comments");
    await expect(plain).not.toBeChecked();
    await plain.check();
    await expect(output).not.toHaveValue(/\[%/);
    await expect(output).toHaveValue(
      /1\. e4 \{Good start\} 1\.\.\. e5 2\. Nf3 \*/
    );
  });
});
