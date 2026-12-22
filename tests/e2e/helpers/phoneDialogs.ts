import type { Page } from "@playwright/test";

export async function openFromMenu(page: Page, button: string): Promise<void> {
  await page.getByTestId("btn-open-phone-menu").tap();
  await page.getByTestId(button).tap();
}

/** The dialogs, and how a player opens each. They need a game with a move. */
export const DIALOGS: readonly {
  readonly name: string;
  readonly testId: string;
  readonly open: (page: Page) => Promise<void>;
}[] = [
  {
    name: "New Game",
    testId: "new-game-modal",
    open: async (page) => {
      await page.getByTestId("btn-reset-game").tap();
      await page.getByTestId("mode-human-vs-engine").tap();
    },
  },
  {
    name: "Annotate a move",
    testId: "move-comment-modal",
    open: async (page) => {
      await page.getByTestId("board-square-e7").tap();
      await page.getByTestId("board-square-e5").tap();
      await page.getByTestId("strip-btn-prev").tap();
      await page.getByTestId("btn-edit-comment").tap();
    },
  },
  {
    name: "Result",
    testId: "game-result-modal",
    open: async (page) => {
      await openFromMenu(page, "btn-resign-game");
      await page.getByTestId("btn-confirm-resign").tap();
    },
  },
  ...(
    [
      ["Settings", "settings-modal", "btn-open-settings"],
      ["About", "about-modal", "btn-open-about"],
      ["Export PGN", "pgn-export-modal", "btn-export-pgn"],
      ["Import PGN", "pgn-import-modal", "btn-import-pgn"],
      ["FEN", "fen-modal", "btn-fen-workflow"],
      ["Puzzles", "puzzles-modal", "btn-open-puzzles"],
      ["Library", "library-modal", "btn-open-library"],
      ["Coordinates", "coordinate-trainer-modal", "btn-open-training"],
      ["Endgames", "endgame-trainer-modal", "btn-open-endgame-training"],
      ["Restart", "restart-confirm-modal", "btn-restart-game"],
      ["Resign", "resign-confirm-modal", "btn-resign-game"],
      ["Draw", "draw-offer-confirm-modal", "btn-offer-draw"],
    ] as const
  ).map(([name, testId, button]) => ({
    name,
    testId,
    open: (page: Page) => openFromMenu(page, button),
  })),
];
