import { test, expect } from "@playwright/test";

/**
 * Phase 13 · Sprint 28: export only the main line
 * Reference: docs/testing/test_cases_catalog_P13_S28.md (TC-P13S28-E2E-01)
 */

const WITH_LINES = `[Event "Study"]
[White "Ana"]
[Black "Ben"]
[Result "*"]

1. e4 { Main } ( 1. d4 { Other } ) 1... e5 ( 1... c5 ) 2. Nf3 *`;

test.describe("ChessForge main-line PGN export E2E", () => {
  test("TC-P13S28-E2E-01: the export can leave out the side lines", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto("/");
    await expect(page.getByTestId("chess-board")).toBeVisible();

    await page.getByTestId("btn-import-pgn").click();
    await page.getByTestId("pgn-import-textarea").fill(WITH_LINES);
    await page.getByTestId("btn-confirm-import-pgn").click();

    await page.getByTestId("btn-export-pgn").click();
    const output = page.getByTestId("pgn-export-textarea");
    await expect(output).toHaveValue(/\(1\. d4/);
    const mainLine = page.getByTestId("checkbox-export-main-line");
    await expect(mainLine).not.toBeChecked();
    await mainLine.check();
    await expect(output).not.toHaveValue(/\(/);
    await expect(output).toHaveValue(/1\. e4 \{Main\} 1\.\.\. e5 2\. Nf3 \*/);
  });
});
