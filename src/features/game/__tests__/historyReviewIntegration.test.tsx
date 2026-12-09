import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import App from "../../../App";

describe("Move History Replay Scrubbing & Toast Integration (TC-P12S04-04, TC-P12S04-05, TC-P12S04-07)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  const playMove = (from: string, to: string) => {
    fireEvent.click(screen.getByTestId(`board-square-${from}`));
    fireEvent.click(screen.getByTestId(`board-square-${to}`));
  };

  it("TC-P12S04-04 & TC-P12S04-05: scrubs historical plies read-only, prevents moves during review, and resets on Jump to Live / Undo / Restart", () => {
    render(<App />);

    // Play 1. e4 e5 2. Nf3
    playMove("e2", "e4");
    playMove("e7", "e5");
    playMove("g1", "f3");

    expect(screen.getByTestId("turn-indicator")).toHaveTextContent(
      "Black to move"
    );

    // Click ply 0 (1. e4)
    fireEvent.click(screen.getByTestId("move-cell-0"));

    expect(screen.getByTestId("history-review-banner")).toHaveTextContent(
      "Reviewing ply 1 of 3"
    );
    expect(screen.getByTestId("chess-board")).toHaveAttribute(
      "aria-disabled",
      "true"
    );
    expect(screen.getByTestId("last-move-indicator")).toHaveTextContent(
      "Last: e2 → e4 (e4)"
    );
    // White knight should still be on g1 at ply 0
    expect(
      screen
        .getByTestId("board-square-g1")
        .querySelector("[data-testid='piece-wn']")
    ).toBeInTheDocument();
    expect(
      screen
        .getByTestId("board-square-f3")
        .querySelector("[data-testid='piece-wn']")
    ).not.toBeInTheDocument();

    // Clicking squares during historical review must not mutate live game
    fireEvent.click(screen.getByTestId("board-square-d7"));
    fireEvent.click(screen.getByTestId("board-square-d5"));
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("3 plies");

    // Jump to start position via |< button
    fireEvent.click(screen.getByTestId("btn-history-start"));
    expect(screen.getByTestId("history-review-banner")).toHaveTextContent(
      "Reviewing start position"
    );
    expect(
      screen
        .getByTestId("board-square-e2")
        .querySelector("[data-testid='piece-wp']")
    ).toBeInTheDocument();
    expect(screen.queryByTestId("last-move-indicator")).not.toBeInTheDocument();

    // Step forward via > button
    fireEvent.click(screen.getByTestId("btn-history-next"));
    expect(screen.getByTestId("history-review-banner")).toHaveTextContent(
      "Reviewing ply 1 of 3"
    );

    // Jump back to live
    fireEvent.click(screen.getByTestId("btn-jump-to-live"));
    expect(
      screen.queryByTestId("history-review-banner")
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("chess-board")).toHaveAttribute(
      "aria-disabled",
      "false"
    );
    expect(
      screen
        .getByTestId("board-square-f3")
        .querySelector("[data-testid='piece-wn']")
    ).toBeInTheDocument();

    // Enter review again and verify Undo deterministically resets review mode
    fireEvent.click(screen.getByTestId("move-cell-0"));
    expect(screen.getByTestId("history-review-banner")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("btn-undo-move"));
    expect(
      screen.queryByTestId("history-review-banner")
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("2 plies");
  });

  it("TC-P12S04-07: dispatches accessible toast confirmations for Board Flipped, Copy FEN, Position Loaded, Copy PGN, and PGN Exported", async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: writeTextMock },
      configurable: true,
    });
    Object.defineProperty(URL, "createObjectURL", {
      value: vi.fn().mockReturnValue("blob:mock-pgn"),
      configurable: true,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      value: vi.fn(),
      configurable: true,
    });

    render(<App />);

    // 1. Board Flipped toast
    fireEvent.click(screen.getByTestId("btn-flip-board"));
    expect(screen.getByTestId("toast-container")).toHaveTextContent(
      "Board flipped to Black perspective."
    );

    // 2. Copy FEN + Position Loaded toasts
    fireEvent.click(screen.getByTestId("btn-fen-workflow"));
    await act(async () => {
      fireEvent.click(screen.getByTestId("btn-copy-current-fen"));
    });
    expect(screen.getByTestId("toast-container")).toHaveTextContent(
      "FEN copied to clipboard."
    );

    fireEvent.click(screen.getByTestId("btn-preset-lucena"));
    fireEvent.click(screen.getByTestId("btn-load-fen"));
    expect(screen.getByTestId("toast-container")).toHaveTextContent(
      "Position loaded from FEN."
    );

    // 3. Copy PGN + PGN Exported toasts
    fireEvent.click(screen.getByTestId("btn-export-pgn"));
    await act(async () => {
      fireEvent.click(screen.getByTestId("btn-copy-pgn"));
    });
    expect(screen.getByTestId("toast-container")).toHaveTextContent(
      "PGN copied to clipboard."
    );

    fireEvent.click(screen.getByTestId("btn-download-pgn"));
    expect(screen.getByTestId("toast-container")).toHaveTextContent(
      "PGN file exported."
    );
  });
});
