import { describe, it, expect, beforeEach } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import App from "../../../App";

/**
 * Phase 13 · Sprint 14: "Try a move" in the app (BL-1103 part C)
 * Reference: docs/testing/test_cases_catalog_P13_S14.md
 */

function playOnBoard(from: string, to: string) {
  fireEvent.click(screen.getByTestId(`board-square-${from}`));
  fireEvent.click(screen.getByTestId(`board-square-${to}`));
}

function startTwoPlayerGame() {
  render(<App />);
  // A pasted PGN gives a two-player game whose moves we choose.
  fireEvent.click(screen.getByTestId("btn-import-pgn"));
  fireEvent.change(screen.getByTestId("pgn-import-textarea"), {
    target: { value: "1. e4 e5 2. Nf3 Nc6 *" },
  });
  fireEvent.click(screen.getByTestId("btn-confirm-import-pgn"));
}

describe("trying moves from a reviewed position (P13-S14)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("TC-P13S14-08: the button shows only while reviewing, and moves become side lines", () => {
    startTwoPlayerGame();
    expect(screen.queryByTestId("btn-explore-side-line")).toBeNull();

    fireEvent.click(screen.getByTestId("move-cell-1"));
    fireEvent.click(screen.getByTestId("btn-explore-side-line"));
    expect(screen.getByTestId("btn-stop-explore")).toBeInTheDocument();

    playOnBoard("f2", "f4");
    expect(screen.getByTestId("sideline-banner")).toHaveTextContent(
      "Side line: 2. f4"
    );
    expect(screen.getByTestId("sideline-move-p2v0.0")).toHaveTextContent("f4");
    // Still trying moves: the next one continues the line.
    playOnBoard("e5", "f4");
    expect(screen.getByTestId("sideline-banner")).toHaveTextContent(
      "Side line: 2... exf4"
    );
    expect(
      within(screen.getByTestId("side-line-p2v0")).getAllByRole("button")
    ).toHaveLength(2);

    // The live game is unchanged.
    expect(screen.getByTestId("move-cell-3")).toHaveTextContent("Nc6");
    expect(screen.queryByTestId("move-cell-4")).toBeNull();
  });

  it("TC-P13S14-09: playing the game's own move goes back to the game, and stopping makes the board read-only", () => {
    startTwoPlayerGame();
    fireEvent.click(screen.getByTestId("move-cell-0"));
    fireEvent.click(screen.getByTestId("btn-explore-side-line"));

    playOnBoard("e7", "e5");
    expect(screen.queryByTestId("sideline-banner")).toBeNull();
    expect(screen.getByTestId("history-review-banner")).toHaveTextContent(
      "Reviewing ply 2 of 4"
    );
    expect(screen.queryByTestId("side-line-p1v0")).toBeNull();

    fireEvent.click(screen.getByTestId("btn-stop-explore"));
    playOnBoard("g1", "f3");
    expect(screen.queryByTestId("sideline-banner")).toBeNull();
    expect(screen.getByTestId("btn-explore-side-line")).toBeInTheDocument();
  });

  it("TC-P13S14-10: going back to the live position ends trying moves", () => {
    startTwoPlayerGame();
    fireEvent.click(screen.getByTestId("move-cell-1"));
    fireEvent.click(screen.getByTestId("btn-explore-side-line"));
    fireEvent.click(screen.getByTestId("btn-jump-to-live"));
    expect(screen.queryByTestId("btn-stop-explore")).toBeNull();

    fireEvent.click(screen.getByTestId("move-cell-1"));
    expect(screen.getByTestId("btn-explore-side-line")).toBeInTheDocument();
    expect(screen.queryByTestId("btn-stop-explore")).toBeNull();
  });
});
