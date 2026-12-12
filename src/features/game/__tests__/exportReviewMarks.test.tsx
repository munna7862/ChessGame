import { describe, it, expect } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { PgnExportModal } from "../PgnExportModal";
import { createGameSession } from "../GameSessionController";
import { createChessAdapter } from "../../../domain/chess/adapters/chessJsAdapter";
import type { Move } from "../../../domain/chess/types";
import { parsePgnGameTree } from "../../../domain/chess/pgnTree";
import {
  pgnCommentEval,
  type PgnEval,
} from "../../../domain/chess/pgnCommentCommands";
import { parseUciMoveToInput } from "../../engine/uciProtocol";
import { pgnEvalReport, reportPgnMarks } from "../../analysis/pgnEvalReport";
import type { PgnExportOptions } from "../types";

/**
 * Phase 13 · Sprint 29: export the game review's marks as NAGs
 * Reference: docs/testing/test_cases_catalog_P13_S29.md
 */

const PLAYERS = {
  w: { id: "p1", name: "Ana", color: "w" as const, type: "human" as const },
  b: { id: "p2", name: "Ben", color: "b" as const, type: "human" as const },
};

function playMoves(ucis: readonly string[]): Move[] {
  const adapter = createChessAdapter();
  return ucis.map((uci) => {
    const input = parseUciMoveToInput(uci);
    const result = input ? adapter.makeMove(input) : null;
    if (!result || !result.success) throw new Error(`illegal ${uci}`);
    return result.data;
  });
}

function sessionWith(moves: readonly (readonly [string, string])[]) {
  const session = createGameSession();
  for (const [from, to] of moves) {
    if (!session.makeMove({ from: from as never, to: to as never }).success) {
      throw new Error(`illegal ${from}${to}`);
    }
  }
  return session;
}

const FOUR = [
  ["e2", "e4"],
  ["e7", "e5"],
  ["g1", "f3"],
  ["b8", "c6"],
] as const;

function mainLineNags(pgn: string): (readonly number[])[] {
  const parsed = parsePgnGameTree(pgn);
  if (!parsed.success) throw new Error("unparsable export");
  return parsed.data.moves.map((node) => node.nags);
}

describe("export the game review's marks as NAGs (P13-S29)", () => {
  it("TC-P13S29-01: a review's marks become NAGs: ?! $6, ? $2, ?? $4; a good move has none", () => {
    const history = playMoves([
      "e2e4",
      "e7e5",
      "d1h5",
      "b8c6",
      "f1c4",
      "g8f6",
      "h5f7",
    ]);
    const report = pgnEvalReport(history, [
      { san: "e4", comment: "[%eval 0.3]" },
      { san: "e5", comment: "[%eval 0.3]" },
      { san: "Qh5", comment: "[%eval 0.0]" },
      { san: "Nc6", comment: "[%eval 0.1]" },
      { san: "Bc4", comment: "[%eval 0.0]" },
      { san: "Nf6", comment: "[%eval #1]" },
      { san: "Qxf7#" },
    ]);
    expect(report).not.toBeNull();
    expect(reportPgnMarks(report!)).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      4,
      undefined,
    ]);
  });

  it("TC-P13S29-02: the session writes each mark on its move, keeps a mark the move has, and ignores a stale list", () => {
    const session = sessionWith(FOUR);
    expect(
      session.annotateMove({ kind: "main", ply: 2 }, { comment: "", mark: 1 })
        .success
    ).toBe(true);
    const full = session.exportPgn();
    const pgn = session.exportPgn(undefined, {
      reviewMarks: [undefined, 6, 2, 4],
    });
    expect(mainLineNags(pgn)).toEqual([[], [6], [1], [4]]);
    expect(pgn).toContain("1. e4 e5 $6 2. Nf3 $1 Nc6 $4");

    expect(session.exportPgn(undefined, { reviewMarks: [6, 2, 4] })).toBe(full);
    expect(
      session.exportPgn(undefined, {
        reviewMarks: [undefined, undefined, undefined, undefined],
      })
    ).toBe(full);
  });

  it("TC-P13S29-03: marks go with evaluations and the main-line option, and import back", () => {
    const session = sessionWith(FOUR);
    const evaluations: PgnEval[] = [
      { kind: "cp", centipawns: 30 },
      { kind: "cp", centipawns: 120 },
      { kind: "cp", centipawns: 110 },
      { kind: "cp", centipawns: 400 },
    ];
    const pgn = session.exportPgn(undefined, {
      evaluations,
      reviewMarks: [undefined, 2, undefined, 4],
      mainLineOnly: true,
    });
    const again = createGameSession();
    expect(again.importPgnGame(pgn).success).toBe(true);
    const back = again.exportPgn();
    expect(mainLineNags(back)).toEqual([[], [2], [], [4]]);
    const parsed = parsePgnGameTree(back);
    if (!parsed.success) throw new Error("unparsable export");
    expect(parsed.data.moves.map((n) => pgnCommentEval(n.comment))).toEqual(
      evaluations
    );
  });

  it("TC-P13S29-04: the dialog offers the marks only after a review with marks, off by default and off again after closing", () => {
    const calls: (PgnExportOptions | undefined)[] = [];
    const exportGame = (
      _tags?: unknown,
      options?: PgnExportOptions
    ): string => {
      calls.push(options);
      return options?.reviewMarks ? "1. e4 e5 $4 *" : "1. e4 e5 *";
    };
    const props = {
      onClose: () => {},
      onExportPgn: exportGame,
      players: PLAYERS,
      moveCount: 2,
      isGameOver: false,
      reviewMarks: [undefined, 4],
    };
    const { rerender, unmount } = render(<PgnExportModal isOpen {...props} />);
    const box = screen.getByTestId("checkbox-export-review-marks");
    expect(box).not.toBeChecked();
    const output = screen.getByTestId("pgn-export-textarea");
    expect(output).toHaveValue("1. e4 e5 *");
    fireEvent.click(box);
    expect(output).toHaveValue("1. e4 e5 $4 *");
    expect(calls.at(-1)).toEqual({ reviewMarks: [undefined, 4] });

    rerender(<PgnExportModal {...props} isOpen={false} />);
    rerender(<PgnExportModal {...props} isOpen />);
    expect(
      screen.getByTestId("checkbox-export-review-marks")
    ).not.toBeChecked();
    unmount();

    render(
      <PgnExportModal {...props} isOpen reviewMarks={[undefined, undefined]} />
    );
    expect(
      screen.queryByTestId("checkbox-export-review-marks")
    ).not.toBeInTheDocument();
  });
});
