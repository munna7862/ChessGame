import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MoveHistoryPanel, type MoveMark } from "../MoveHistoryPanel";
import { createChessAdapter } from "../../../domain/chess/adapters/chessJsAdapter";
import type { Move } from "../../../domain/chess/types";
import { parseUciMoveToInput } from "../../engine/uciProtocol";

/** Plays moves given as UCI ("e2e4") from the starting position. */
function playMoves(ucis: readonly string[]): Move[] {
  const adapter = createChessAdapter();
  return ucis.map((uci) => {
    const input = parseUciMoveToInput(uci);
    const result = input ? adapter.makeMove(input) : null;
    if (!result || !result.success) throw new Error(`illegal ${uci}`);
    return result.data;
  });
}

describe("move list quality marks (P13-S06)", () => {
  const history = playMoves(["f2f3", "e7e5", "g2g4"]);

  it("TC-P13S06-10: shows ?!, ? and ?? after marked moves and names them for screen readers", () => {
    const marks = new Map<number, MoveMark>([
      [0, "inaccuracy"],
      [1, "mistake"],
      [2, "blunder"],
    ]);
    render(<MoveHistoryPanel moveHistory={history} moveMarks={marks} />);

    expect(screen.getByTestId("move-cell-0")).toHaveTextContent("f3?!");
    expect(screen.getByTestId("move-mark-1")).toHaveTextContent("?");
    expect(screen.getByTestId("move-mark-1")).toHaveAttribute(
      "data-quality",
      "mistake"
    );
    expect(screen.getByTestId("move-cell-2")).toHaveTextContent("g4??");
    expect(screen.getByTestId("move-cell-2")).toHaveAttribute(
      "aria-label",
      "Move 2, White, g4, blunder"
    );
  });

  it("TC-P13S06-11: without marks the move list is unchanged", () => {
    render(<MoveHistoryPanel moveHistory={history} />);
    expect(screen.queryByTestId("move-mark-0")).toBeNull();
    expect(screen.getByTestId("move-cell-2").textContent).toBe("g4");
    expect(screen.getByTestId("move-cell-2")).toHaveAttribute(
      "aria-label",
      "Move 2, White, g4"
    );
  });
});
