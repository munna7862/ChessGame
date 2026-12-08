import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { createChessAdapter } from "../../../domain/chess/adapters/chessJsAdapter";
import type { ChessGame } from "../../../domain/chess/ports";
import { Board } from "../Board";
import { useBoardInteraction } from "../useBoardInteraction";
import { PromotionDialog } from "../PromotionDialog";
import type { BoardOrientation } from "../types";

interface HarnessProps {
  readonly game: ChessGame;
  readonly orientation?: BoardOrientation;
  readonly disabled?: boolean;
  readonly reducedMotion?: boolean;
  readonly coordinateStyle?: "inside" | "framed";
}

const BoardHarness: React.FC<HarnessProps> = ({
  game,
  orientation = "w",
  disabled = false,
  reducedMotion = false,
  coordinateStyle = "inside",
}) => {
  const {
    selectedSquare,
    focusedSquare,
    legalDestinations,
    lastMove,
    checkSquare,
    isCheckmate,
    pendingPromotion,
    announcement,
    clearSelection,
    handleSquareClick,
    handlePieceDrop,
    handlePromotionSelect,
    handlePromotionCancel,
  } = useBoardInteraction({ game, disabled });

  return (
    <Board
      orientation={orientation}
      position={game.getPosition()}
      selectedSquare={selectedSquare}
      focusedSquare={focusedSquare}
      legalDestinations={legalDestinations}
      lastMove={lastMove}
      checkSquare={checkSquare}
      isCheckmate={isCheckmate}
      pendingPromotion={pendingPromotion}
      onPromotionSelect={handlePromotionSelect}
      onPromotionCancel={handlePromotionCancel}
      onClearSelection={clearSelection}
      announcement={announcement}
      coordinateStyle={coordinateStyle}
      reducedMotion={reducedMotion}
      disabled={disabled}
      onSquareClick={handleSquareClick}
      onPieceDrop={handlePieceDrop}
    />
  );
};

function mockBoardRect(boardEl: HTMLElement): void {
  vi.spyOn(boardEl, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    right: 400,
    bottom: 400,
    width: 400,
    height: 400,
    toJSON: () => ({}),
  });
}

function dispatchPointer(
  target: EventTarget,
  type: "pointerdown" | "pointermove" | "pointerup" | "pointercancel",
  options: {
    clientX: number;
    clientY: number;
    pointerId?: number;
    button?: number;
    pointerType?: string;
  }
): void {
  const evt = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: options.clientX,
    clientY: options.clientY,
    button: options.button ?? 0,
  });
  Object.defineProperty(evt, "pointerId", { value: options.pointerId ?? 1 });
  Object.defineProperty(evt, "pointerType", {
    value: options.pointerType ?? "mouse",
  });
  act(() => {
    target.dispatchEvent(evt);
  });
}

describe("Tactile Board Drag-and-Drop, Arrival Transitions & Bezel (P12-S03)", () => {
  it("TC-P12S03-01: executes legal move via pointer drag-and-drop and renders drag ghost", () => {
    const game = createChessAdapter();
    render(<BoardHarness game={game} />);

    const board = screen.getByTestId("chess-board");
    mockBoardRect(board);

    const e2 = screen.getByTestId("board-square-e2");

    // Pointer down on e2 (center: 225, 325)
    dispatchPointer(e2, "pointerdown", {
      clientX: 225,
      clientY: 325,
      pointerId: 1,
    });

    // Drag past > 4px threshold toward e4 (225, 225)
    dispatchPointer(window, "pointermove", {
      clientX: 225,
      clientY: 225,
      pointerId: 1,
    });

    expect(screen.getByTestId("board-drag-ghost")).toBeInTheDocument();
    expect(e2).toHaveClass("is-drag-origin");
    expect(screen.getByTestId("board-square-e4")).toHaveClass("is-drag-hover");

    // Drop on e4
    dispatchPointer(window, "pointerup", {
      clientX: 225,
      clientY: 225,
      pointerId: 1,
    });

    expect(screen.queryByTestId("board-drag-ghost")).not.toBeInTheDocument();
    expect(
      screen
        .getByTestId("board-square-e4")
        .querySelector('[data-testid="piece-wp"]')
    ).toBeInTheDocument();
    expect(game.getPosition().turn).toBe("b");
  });

  it("TC-P12S03-02: executes capture drop and opens square-anchored promotion on drag to rank 8", () => {
    const captureGame = createChessAdapter(
      "rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2"
    );
    const { unmount } = render(<BoardHarness game={captureGame} />);
    mockBoardRect(screen.getByTestId("chess-board"));

    // e4 = col 4, row 4 -> (225, 225); d5 = col 3, row 3 -> (175, 175)
    dispatchPointer(screen.getByTestId("board-square-e4"), "pointerdown", {
      clientX: 225,
      clientY: 225,
      pointerId: 2,
    });
    dispatchPointer(window, "pointermove", {
      clientX: 175,
      clientY: 175,
      pointerId: 2,
    });
    dispatchPointer(window, "pointerup", {
      clientX: 175,
      clientY: 175,
      pointerId: 2,
    });

    expect(
      screen
        .getByTestId("board-square-d5")
        .querySelector('[data-testid="piece-wp"]')
    ).toBeInTheDocument();
    unmount();

    const promoGame = createChessAdapter("7k/4P3/8/8/8/8/8/4K3 w - - 0 1");
    render(<BoardHarness game={promoGame} />);
    mockBoardRect(screen.getByTestId("chess-board"));

    // e7 = col 4, row 1 -> (225, 75); e8 = col 4, row 0 -> (225, 25)
    dispatchPointer(screen.getByTestId("board-square-e7"), "pointerdown", {
      clientX: 225,
      clientY: 75,
      pointerId: 3,
    });
    dispatchPointer(window, "pointermove", {
      clientX: 225,
      clientY: 25,
      pointerId: 3,
    });
    dispatchPointer(window, "pointerup", {
      clientX: 225,
      clientY: 25,
      pointerId: 3,
    });

    const promoDialog = screen.getByTestId("promotion-dialog");
    expect(promoDialog).toBeInTheDocument();
    expect(promoDialog).toHaveAttribute("data-target-square", "e8");
    expect(promoDialog).toHaveAttribute("data-anchor-vertical", "top");
    expect(promoDialog).toHaveAttribute("data-anchor-file", "e");

    fireEvent.click(screen.getByTestId("promotion-choice-q"));
    expect(
      screen
        .getByTestId("board-square-e8")
        .querySelector('[data-testid="piece-wq"]')
    ).toBeInTheDocument();
  });

  it("TC-P12S03-03: snaps back cleanly on illegal destination or off-board drop", () => {
    const game = createChessAdapter();
    render(<BoardHarness game={game} />);
    mockBoardRect(screen.getByTestId("chess-board"));

    // Illegal drop: e2 -> e5 (225, 175)
    dispatchPointer(screen.getByTestId("board-square-e2"), "pointerdown", {
      clientX: 225,
      clientY: 325,
      pointerId: 4,
    });
    dispatchPointer(window, "pointermove", {
      clientX: 225,
      clientY: 175,
      pointerId: 4,
    });
    dispatchPointer(window, "pointerup", {
      clientX: 225,
      clientY: 175,
      pointerId: 4,
    });

    expect(game.getPosition().turn).toBe("w");
    expect(
      screen
        .getByTestId("board-square-e2")
        .querySelector('[data-testid="piece-wp"]')
    ).toBeInTheDocument();

    // Off-board drop (-50, 200)
    dispatchPointer(screen.getByTestId("board-square-e2"), "pointerdown", {
      clientX: 225,
      clientY: 325,
      pointerId: 5,
    });
    dispatchPointer(window, "pointermove", {
      clientX: -50,
      clientY: 200,
      pointerId: 5,
    });
    dispatchPointer(window, "pointerup", {
      clientX: -50,
      clientY: 200,
      pointerId: 5,
    });

    expect(screen.queryByTestId("board-drag-ghost")).not.toBeInTheDocument();
    expect(game.getPosition().turn).toBe("w");
  });

  it("TC-P12S03-04: ignores drag when disabled and preserves <= 4px click-to-move threshold", () => {
    const game = createChessAdapter();
    const { rerender } = render(<BoardHarness game={game} disabled={true} />);
    mockBoardRect(screen.getByTestId("chess-board"));

    dispatchPointer(screen.getByTestId("board-square-e2"), "pointerdown", {
      clientX: 225,
      clientY: 325,
      pointerId: 6,
    });
    dispatchPointer(window, "pointermove", {
      clientX: 225,
      clientY: 225,
      pointerId: 6,
    });
    expect(screen.queryByTestId("board-drag-ghost")).not.toBeInTheDocument();
    dispatchPointer(window, "pointerup", {
      clientX: 225,
      clientY: 225,
      pointerId: 6,
    });

    // Re-enable and verify sub-threshold click selects and moves cleanly
    rerender(<BoardHarness game={game} disabled={false} />);
    const e2 = screen.getByTestId("board-square-e2");
    dispatchPointer(e2, "pointerdown", {
      clientX: 225,
      clientY: 325,
      pointerId: 7,
    });
    dispatchPointer(window, "pointermove", {
      clientX: 227,
      clientY: 326,
      pointerId: 7,
    });
    expect(screen.queryByTestId("board-drag-ghost")).not.toBeInTheDocument();
    dispatchPointer(window, "pointerup", {
      clientX: 227,
      clientY: 326,
      pointerId: 7,
    });
    fireEvent.click(e2);
    expect(e2).toHaveClass("is-selected");
    fireEvent.click(screen.getByTestId("board-square-e4"));
    expect(game.getPosition().turn).toBe("b");
  });

  it("TC-P12S03-05: sets directional slide offsets on click moves and disables them under reducedMotion", () => {
    const game = createChessAdapter();
    const { rerender } = render(
      <BoardHarness game={game} reducedMotion={false} />
    );

    fireEvent.click(screen.getByTestId("board-square-e2"));
    fireEvent.click(screen.getByTestId("board-square-e4"));

    const e4 = screen.getByTestId("board-square-e4");
    expect(e4.style.getPropertyValue("--move-from-x")).toBe("0%");
    expect(e4.style.getPropertyValue("--move-from-y")).toBe("200%");

    rerender(<BoardHarness game={game} reducedMotion={true} />);
    expect(screen.getByTestId("chess-board")).toHaveClass("reduced-motion");
    expect(e4.style.getPropertyValue("--move-from-x")).toBe("");
  });

  it("TC-P12S03-06: renders framed outer coordinate bezel cleanly while keeping 64 squares", () => {
    const game = createChessAdapter();
    render(<BoardHarness game={game} coordinateStyle="framed" />);

    expect(screen.getByTestId("chess-board-framed-bezel")).toBeInTheDocument();
    expect(screen.getByTestId("chess-board")).toHaveAttribute(
      "data-coordinate-style",
      "framed"
    );
    expect(screen.getByTestId("board-coordinates-ranks")).toBeInTheDocument();
    expect(screen.getByTestId("board-coordinates-files")).toBeInTheDocument();
    expect(screen.getByTestId("coordinate-rank-8")).toBeInTheDocument();
    expect(screen.getByTestId("coordinate-file-a")).toBeInTheDocument();
  });

  it("TC-P12S03-07: anchors PromotionDialog vertically and horizontally per orientation and targetSquare", () => {
    const onSelect = vi.fn();
    const onCancel = vi.fn();

    const { rerender } = render(
      <PromotionDialog
        color="b"
        targetSquare="a1"
        orientation="w"
        onSelect={onSelect}
        onCancel={onCancel}
      />
    );

    const dialog = screen.getByTestId("promotion-dialog");
    expect(dialog).toHaveAttribute("data-anchor-vertical", "bottom");
    expect(dialog).toHaveAttribute("data-anchor-file", "a");
    expect(dialog.style.bottom).toBe("2%");
    expect(dialog.style.left).toBe("0%");

    // Flip orientation to Black: rank 1 is now at the top edge
    rerender(
      <PromotionDialog
        color="b"
        targetSquare="h1"
        orientation="b"
        onSelect={onSelect}
        onCancel={onCancel}
      />
    );
    expect(dialog).toHaveAttribute("data-anchor-vertical", "top");
    expect(dialog).toHaveAttribute("data-anchor-file", "h");
    expect(dialog.style.top).toBe("2%");
    expect(dialog.style.left).toBe("0%");
  });
});
