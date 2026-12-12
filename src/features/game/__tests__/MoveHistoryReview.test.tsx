import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, within, act } from "@testing-library/react";
import { MoveHistoryPanel } from "../MoveHistoryPanel";
import { App } from "../../../App";
import { createChessAdapter } from "../../../domain/chess";
import type { Move } from "../../../domain/chess/types";

const buildHistory = (): Move[] => {
  const game = createChessAdapter();
  for (const [from, to] of [
    ["e2", "e4"],
    ["e7", "e5"],
    ["g1", "f3"],
    ["b8", "c6"],
  ] as const) {
    game.makeMove({ from, to });
  }
  return game.getHistory();
};

describe("Phase 12 · Sprint 04: MoveHistoryPanel transport and keyboard scrubbing (TC-P12S04-07 to TC-P12S04-10)", () => {
  const history = buildHistory();

  it("TC-P12S04-07: transport hidden without onSelectMove; live state disables forward controls", () => {
    const { rerender } = render(<MoveHistoryPanel moveHistory={history} />);
    expect(
      screen.queryByTestId("move-history-transport")
    ).not.toBeInTheDocument();

    const onSelectMove = vi.fn();
    rerender(
      <MoveHistoryPanel moveHistory={history} onSelectMove={onSelectMove} />
    );
    expect(screen.getByTestId("history-btn-start")).toBeEnabled();
    expect(screen.getByTestId("history-btn-prev")).toBeEnabled();
    expect(screen.getByTestId("history-btn-next")).toBeDisabled();
    expect(screen.getByTestId("history-btn-live")).toBeDisabled();
  });

  it("TC-P12S04-08: |< < > >| buttons request the right plies and return to live", () => {
    const onSelectMove = vi.fn();
    const onJumpToLive = vi.fn();
    const { rerender } = render(
      <MoveHistoryPanel
        moveHistory={history}
        onSelectMove={onSelectMove}
        onJumpToLive={onJumpToLive}
      />
    );
    fireEvent.click(screen.getByTestId("history-btn-prev"));
    expect(onSelectMove).toHaveBeenLastCalledWith(2);
    fireEvent.click(screen.getByTestId("history-btn-start"));
    expect(onSelectMove).toHaveBeenLastCalledWith(-1);

    rerender(
      <MoveHistoryPanel
        moveHistory={history}
        activePlyIndex={1}
        onSelectMove={onSelectMove}
        onJumpToLive={onJumpToLive}
      />
    );
    expect(screen.getByTestId("move-cell-1")).toHaveAttribute(
      "aria-current",
      "step"
    );
    fireEvent.click(screen.getByTestId("history-btn-next"));
    expect(onSelectMove).toHaveBeenLastCalledWith(2);
    fireEvent.click(screen.getByTestId("history-btn-live"));
    expect(onJumpToLive).toHaveBeenCalledTimes(1);

    rerender(
      <MoveHistoryPanel
        moveHistory={history}
        activePlyIndex={2}
        onSelectMove={onSelectMove}
        onJumpToLive={onJumpToLive}
      />
    );
    // Stepping forward onto the last ply is the live position
    fireEvent.click(screen.getByTestId("history-btn-next"));
    expect(onJumpToLive).toHaveBeenCalledTimes(2);

    rerender(
      <MoveHistoryPanel
        moveHistory={history}
        activePlyIndex={-1}
        onSelectMove={onSelectMove}
        onJumpToLive={onJumpToLive}
      />
    );
    expect(screen.getByTestId("history-btn-start")).toBeDisabled();
    expect(screen.getByTestId("history-btn-prev")).toBeDisabled();
    expect(
      screen.getByTestId("move-history-panel").querySelector("[aria-current]")
    ).toBeNull();
  });

  it("TC-P12S04-09: ArrowLeft / ArrowRight / Home / End scrub the history", () => {
    const onSelectMove = vi.fn();
    const onJumpToLive = vi.fn();
    const { rerender } = render(
      <MoveHistoryPanel
        moveHistory={history}
        activePlyIndex={1}
        onSelectMove={onSelectMove}
        onJumpToLive={onJumpToLive}
      />
    );
    const area = screen.getByTestId("move-history-scroll-area");
    fireEvent.keyDown(area, { key: "ArrowLeft" });
    expect(onSelectMove).toHaveBeenLastCalledWith(0);
    fireEvent.keyDown(area, { key: "ArrowRight" });
    expect(onSelectMove).toHaveBeenLastCalledWith(2);
    fireEvent.keyDown(area, { key: "Home" });
    expect(onSelectMove).toHaveBeenLastCalledWith(-1);
    fireEvent.keyDown(area, { key: "End" });
    expect(onJumpToLive).toHaveBeenCalledTimes(1);

    // At live, forward keys do nothing
    onSelectMove.mockClear();
    onJumpToLive.mockClear();
    rerender(
      <MoveHistoryPanel
        moveHistory={history}
        onSelectMove={onSelectMove}
        onJumpToLive={onJumpToLive}
      />
    );
    fireEvent.keyDown(area, { key: "ArrowRight" });
    fireEvent.keyDown(area, { key: "End" });
    expect(onSelectMove).not.toHaveBeenCalled();
    expect(onJumpToLive).not.toHaveBeenCalled();
  });

  it("TC-P12S04-10: clicking any SAN cell selects that ply", () => {
    const onSelectMove = vi.fn();
    render(
      <MoveHistoryPanel moveHistory={history} onSelectMove={onSelectMove} />
    );
    fireEvent.click(screen.getByTestId("move-cell-0"));
    expect(onSelectMove).toHaveBeenLastCalledWith(0);
    fireEvent.click(screen.getByTestId("move-cell-3"));
    expect(onSelectMove).toHaveBeenLastCalledWith(3);
  });
});

describe("Phase 12 · Sprint 04: App history review integration (TC-P12S04-16 to TC-P12S04-20)", () => {
  const clickSquare = (square: string) =>
    fireEvent.click(screen.getByTestId(`board-square-${square}`));
  const playMove = (from: string, to: string) => {
    clickSquare(from);
    clickSquare(to);
  };
  const pieceAt = (square: string) =>
    screen
      .getByTestId(`board-square-${square}`)
      .querySelector("[data-piece-type]");

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const setupGame = () => {
    render(<App />);
    playMove("e2", "e4");
    playMove("e7", "e5");
    playMove("g1", "f3");
  };

  it("TC-P12S04-16: selecting a past move previews that ply and shows the review indicator", () => {
    setupGame();
    fireEvent.click(screen.getByTestId("move-cell-0"));

    expect(screen.getByTestId("history-review-banner")).toHaveTextContent(
      "Reviewing ply 1 of 3"
    );
    expect(pieceAt("e4")).not.toBeNull();
    expect(pieceAt("e5")).toBeNull();
    expect(pieceAt("g1")).not.toBeNull();
    expect(screen.queryByTestId("last-move-indicator")).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("history-btn-start"));
    expect(screen.getByTestId("history-review-banner")).toHaveTextContent(
      "Reviewing start position"
    );
    expect(pieceAt("e2")).not.toBeNull();
    expect(pieceAt("e4")).toBeNull();
  });

  it("TC-P12S04-17: the board is read-only while reviewing, and the live game is untouched", () => {
    setupGame();
    fireEvent.click(screen.getByTestId("move-cell-1"));
    expect(screen.getByTestId("chess-board")).toHaveAttribute(
      "aria-disabled",
      "true"
    );
    // Try to play Black's knight move from the historical position
    playMove("b8", "c6");
    expect(pieceAt("b8")).not.toBeNull();
    expect(
      within(screen.getByTestId("move-history-panel")).getByTestId(
        "move-count-badge"
      )
    ).toHaveTextContent("3 plies");
    expect(screen.getByTestId("turn-indicator")).toHaveTextContent(
      "Black to move"
    );
  });

  it("TC-P12S04-18: Jump to Live restores the authoritative position and re-enables input", () => {
    setupGame();
    fireEvent.click(screen.getByTestId("move-cell-0"));
    fireEvent.click(screen.getByTestId("btn-jump-to-live"));

    expect(
      screen.queryByTestId("history-review-banner")
    ).not.toBeInTheDocument();
    expect(pieceAt("f3")).not.toBeNull();
    expect(screen.getByTestId("chess-board")).toHaveAttribute(
      "aria-disabled",
      "false"
    );
    playMove("b8", "c6");
    expect(pieceAt("c6")).not.toBeNull();
  });

  it("TC-P12S04-19: undo while reviewing returns to live deterministically", () => {
    setupGame();
    fireEvent.click(screen.getByTestId("move-cell-0"));
    fireEvent.click(screen.getByTestId("btn-undo-move"));
    expect(
      screen.queryByTestId("history-review-banner")
    ).not.toBeInTheDocument();
    expect(pieceAt("g1")).not.toBeNull();
    expect(pieceAt("e5")).not.toBeNull();
  });

  it("TC-P12S04-20: flipping the board announces a toast that auto-dismisses", () => {
    render(<App />);
    fireEvent.click(screen.getByTestId("btn-flip-board"));
    expect(screen.getByTestId("toast")).toHaveTextContent(
      "Board flipped to Black"
    );
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.queryByTestId("toast")).not.toBeInTheDocument();
  });
});
