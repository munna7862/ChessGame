import { describe, it, expect, beforeEach } from "vitest";
import fc from "fast-check";
import { fireEvent, render, screen } from "@testing-library/react";
import App from "../../../App";
import { pgnCommentEval } from "../../../domain/chess/pgnCommentCommands";
import { createChessAdapter } from "../../../domain/chess/adapters/chessJsAdapter";
import type { Move } from "../../../domain/chess/types";
import { parseUciMoveToInput } from "../../engine/uciProtocol";
import { pgnEvalReport } from "../pgnEvalReport";

/**
 * Phase 13 · Sprint 24: game review from a PGN's own evaluations
 * Reference: docs/testing/test_cases_catalog_P13_S24.md
 */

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

// Scholar's mate: Black's 3...Nf6 allows mate in one; the mating move has no eval.
const WITH_EVALS = `[Event "Casual game"]
[White "Ana"]
[Black "Ben"]
[Result "1-0"]

1. e4 { [%eval 0.3] } 1... e5 { [%eval 0.3] } 2. Qh5 { [%eval 0.0] } 2... Nc6 { [%eval 0.1] } 3. Bc4 { [%eval 0.0] } 3... Nf6 { [%eval #1] } 4. Qxf7# 1-0`;

const MISSING_EVAL = WITH_EVALS.replace("2... Nc6 { [%eval 0.1] }", "2... Nc6");

function importPgn(pgn: string): void {
  fireEvent.click(screen.getByTestId("btn-import-pgn"));
  fireEvent.change(screen.getByTestId("pgn-import-textarea"), {
    target: { value: pgn },
  });
  fireEvent.click(screen.getByTestId("btn-confirm-import-pgn"));
}

describe("game review from a PGN's own evaluations (P13-S24)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("TC-P13S24-01: an [%eval] command reads as centipawns or a mate from White's side", () => {
    expect(pgnCommentEval("[%eval 0.35]")).toEqual({
      kind: "cp",
      centipawns: 35,
    });
    expect(pgnCommentEval("Good. [%eval -1.2] [%clk 0:05:00]")).toEqual({
      kind: "cp",
      centipawns: -120,
    });
    expect(pgnCommentEval("[%eval 0.17,23]")).toEqual({
      kind: "cp",
      centipawns: 17,
    });
    expect(pgnCommentEval("[%eval -0.0]")).toEqual({
      kind: "cp",
      centipawns: 0,
    });
    expect(pgnCommentEval("[%eval #3]")).toEqual({ kind: "mate", moves: 3 });
    expect(pgnCommentEval("[%eval #-2]")).toEqual({ kind: "mate", moves: -2 });
    expect(pgnCommentEval("[%eval #0]")).toBeUndefined();
    expect(pgnCommentEval("[%eval good]")).toBeUndefined();
    expect(pgnCommentEval("No evaluation")).toBeUndefined();
    expect(pgnCommentEval(undefined)).toBeUndefined();
  });

  it("TC-P13S24-02: property: any evaluation in pawns reads back as the same centipawns", () => {
    fc.assert(
      fc.property(fc.integer({ min: -5000, max: 5000 }), (cp) => {
        const pawns = (cp / 100).toFixed(2);
        const read = pgnCommentEval(`[%eval ${pawns}]`);
        expect(read).toEqual({ kind: "cp", centipawns: cp });
      }),
      { numRuns: 200 }
    );
  });

  it("TC-P13S24-03: the report marks the move that let a mate in, and takes the mate from the final position", () => {
    const history = playMoves([
      "e2e4",
      "e7e5",
      "d1h5",
      "b8c6",
      "f1c4",
      "g8f6",
      "h5f7",
    ]);
    const line = [
      { san: "e4", comment: "[%eval 0.3]" },
      { san: "e5", comment: "[%eval 0.3]" },
      { san: "Qh5", comment: "[%eval 0.0]" },
      { san: "Nc6", comment: "[%eval 0.1]" },
      { san: "Bc4", comment: "[%eval 0.0]" },
      { san: "Nf6", comment: "[%eval #1]" },
      { san: "Qxf7#" },
    ];
    const report = pgnEvalReport(history, line);
    expect(report).not.toBeNull();
    expect(report!.moves.map((m) => m.quality)).toEqual([
      "good",
      "good",
      "good",
      "good",
      "good",
      "blunder",
      "good",
    ]);
    expect(report!.black.blunders).toBe(1);
    expect(report!.white.blunders).toBe(0);
    // The first move has nothing before it to be judged against.
    expect(report!.moves[0]!.winLoss).toBe(0);
  });

  it("TC-P13S24-04: no report when a move has no evaluation or the move tree differs", () => {
    const history = playMoves(["e2e4", "e7e5"]);
    expect(
      pgnEvalReport(history, [
        { san: "e4", comment: "[%eval 0.3]" },
        { san: "e5" },
      ])
    ).toBeNull();
    expect(
      pgnEvalReport(history, [
        { san: "e4", comment: "[%eval 0.3]" },
        { san: "c5", comment: "[%eval 0.3]" },
      ])
    ).toBeNull();
    expect(
      pgnEvalReport(history, [{ san: "e4", comment: "[%eval 0.3]" }])
    ).toBeNull();
    expect(pgnEvalReport([], [])).toBeNull();
  });

  it("TC-P13S24-07: a finished position wins over an evaluation that says otherwise", () => {
    const history = playMoves([
      "e2e4",
      "e7e5",
      "d1h5",
      "b8c6",
      "f1c4",
      "g8f6",
      "h5f7",
    ]);
    const line = [
      { san: "e4", comment: "[%eval 0.3]" },
      { san: "e5", comment: "[%eval 0.3]" },
      { san: "Qh5", comment: "[%eval 0.0]" },
      { san: "Nc6", comment: "[%eval 0.1]" },
      { san: "Bc4", comment: "[%eval 0.0]" },
      { san: "Nf6", comment: "[%eval #1]" },
      // White has just mated, but the comment claims Black mates.
      { san: "Qxf7#", comment: "[%eval #-1]" },
    ];
    const report = pgnEvalReport(history, line);
    expect(report).not.toBeNull();
    const mate = report!.moves[6]!;
    expect(mate.quality).toBe("good");
    expect(mate.winAfter).toBe(100);
    expect(mate.winLoss).toBe(0);
    expect(report!.white.blunders).toBe(0);
    // The comment is read as written; only the report prefers the board.
    expect(line[6]!.comment).toBe("[%eval #-1]");
  });

  it("TC-P13S24-08: an evaluation too large to hold, or a mate count that is not whole, reads as none", () => {
    expect(pgnCommentEval(`[%eval ${"9".repeat(307)}]`)).toBeUndefined();
    expect(pgnCommentEval(`[%eval -${"9".repeat(307)}]`)).toBeUndefined();
    expect(pgnCommentEval(`[%eval ${"9".repeat(17)}]`)).toBeUndefined();
    expect(pgnCommentEval("[%eval #1.9]")).toBeUndefined();
    expect(pgnCommentEval("[%eval #-2.5]")).toBeUndefined();
    expect(pgnCommentEval(`[%eval #${"9".repeat(20)}]`)).toBeUndefined();
    // Ordinary values still read.
    expect(pgnCommentEval("[%eval 99.99]")).toEqual({
      kind: "cp",
      centipawns: 9999,
    });
    expect(pgnCommentEval("[%eval #12]")).toEqual({ kind: "mate", moves: 12 });
  });

  it("TC-P13S24-05: an imported game with evaluations shows its review without running the engine", () => {
    render(<App />);
    importPgn(WITH_EVALS);

    const panel = screen.getByTestId("game-analysis-panel");
    expect(panel).toHaveAttribute("data-status", "done");
    expect(screen.getByTestId("analysis-source-pgn")).toHaveTextContent(
      "From the evaluations in the imported PGN."
    );
    expect(screen.getByTestId("analysis-blunders-b")).toHaveTextContent("1");
    expect(screen.getByTestId("analysis-blunders-w")).toHaveTextContent("0");
    expect(screen.getByTestId("analysis-move-5")).toHaveTextContent(
      "3... Nf6??"
    );
    expect(screen.getByTestId("btn-analyze-game")).toHaveTextContent(
      "Analyze with engine"
    );
    // The eval command is not shown as a comment.
    expect(screen.queryByTestId("move-comment-0")).toBeNull();
  });

  it("TC-P13S24-06: a game missing an evaluation waits for an engine run as before", () => {
    render(<App />);
    importPgn(MISSING_EVAL);

    expect(screen.getByTestId("game-analysis-panel")).toHaveAttribute(
      "data-status",
      "idle"
    );
    expect(screen.queryByTestId("analysis-source-pgn")).toBeNull();
    expect(screen.getByTestId("btn-analyze-game")).toHaveTextContent(
      "Analyze game"
    );
  });
});
