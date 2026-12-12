import { describe, it, expect } from "vitest";
import { createChessAdapter } from "../../../domain/chess";
import type { Move, MoveInput } from "../../../domain/chess/types";
import { FEN_START_POSITION } from "../../../domain/chess/fen";
import { clampPlyIndex, derivePositionAtPly } from "../moveHistoryUtils";

/** Plays moves through the real domain adapter and returns its history. */
const playGame = (moves: readonly MoveInput[], initialFen?: string): Move[] => {
  const game = createChessAdapter(initialFen);
  for (const move of moves) {
    const res = game.makeMove(move);
    if (!res.success) {
      throw new Error(`Illegal test move ${move.from}${move.to}`);
    }
  }
  return game.getHistory();
};

describe("Phase 12 · Sprint 04: derivePositionAtPly (TC-P12S04-01 to TC-P12S04-06)", () => {
  it("TC-P12S04-01: ply -1 returns the standard starting position with no last move", () => {
    const history = playGame([
      { from: "e2", to: "e4" },
      { from: "e7", to: "e5" },
    ]);
    const snap = derivePositionAtPly(history, undefined, -1);
    expect(snap.plyIndex).toBe(-1);
    expect(snap.position.fen).toBe(FEN_START_POSITION);
    expect(snap.lastMove).toBeNull();
    expect(snap.checkSquare).toBeNull();
  });

  it("TC-P12S04-01b: empty history with no initial FEN yields the start position", () => {
    const snap = derivePositionAtPly([], undefined, -1);
    expect(snap.position.fen).toBe(FEN_START_POSITION);
    expect(snap.plyIndex).toBe(-1);
  });

  it("TC-P12S04-02: mid-game ply reconstructs exact FEN and last-move highlight, including captures", () => {
    const history = playGame([
      { from: "e2", to: "e4" },
      { from: "d7", to: "d5" },
      { from: "e4", to: "d5" },
      { from: "d8", to: "d5" },
    ]);
    const snap = derivePositionAtPly(history, undefined, 2);
    expect(snap.plyIndex).toBe(2);
    expect(snap.position.fen).toBe(history[2]?.afterFen);
    expect(snap.position.turn).toBe("b");
    expect(snap.lastMove).toEqual({
      from: "e4",
      to: "d5",
      isCapture: true,
      san: "exd5",
    });
  });

  it("TC-P12S04-03: castling and en passant plies reconstruct correctly", () => {
    const history = playGame([
      { from: "e2", to: "e4" },
      { from: "a7", to: "a6" },
      { from: "e4", to: "e5" },
      { from: "d7", to: "d5" },
      { from: "e5", to: "d6" }, // en passant
      { from: "a6", to: "a5" },
      { from: "g1", to: "f3" },
      { from: "a5", to: "a4" },
      { from: "f1", to: "e2" },
      { from: "a4", to: "a3" },
      { from: "e1", to: "g1" }, // castles kingside
    ]);
    const enPassant = derivePositionAtPly(history, undefined, 4);
    expect(enPassant.lastMove?.isCapture).toBe(true);
    expect(enPassant.position.board[3]?.[3]).toBeNull(); // d5 pawn removed
    expect(enPassant.position.board[2]?.[3]).toEqual({ type: "p", color: "w" });

    const castled = derivePositionAtPly(history, undefined, 10);
    expect(castled.lastMove?.san).toBe("O-O");
    expect(castled.position.board[7]?.[6]).toEqual({ type: "k", color: "w" });
    expect(castled.position.board[7]?.[5]).toEqual({ type: "r", color: "w" });
  });

  it("TC-P12S04-04: promotion ply shows the promoted piece", () => {
    const fen = "8/P6k/8/8/8/8/8/K7 w - - 0 1";
    const history = playGame([{ from: "a7", to: "a8", promotion: "q" }], fen);
    const before = derivePositionAtPly(history, fen, -1);
    expect(before.position.fen).toBe(fen);
    const after = derivePositionAtPly(history, fen, 0);
    expect(after.position.board[0]?.[0]).toEqual({ type: "q", color: "w" });
  });

  it("TC-P12S04-05: custom initial FEN games start from that FEN, and the check square is reported", () => {
    const fen = "4k3/8/8/8/8/8/4R3/4K3 w - - 0 1";
    const history = playGame(
      [
        { from: "e2", to: "e7" },
        { from: "e8", to: "d8" },
      ],
      fen
    );
    expect(derivePositionAtPly(history, undefined, -1).position.fen).toBe(fen);
    const check = derivePositionAtPly(history, undefined, 0);
    expect(check.position.isCheck).toBe(true);
    expect(check.checkSquare).toBe("e8");
    expect(derivePositionAtPly(history, undefined, 1).checkSquare).toBeNull();
    // initialFen param is used when there is no history to read from
    expect(derivePositionAtPly([], fen, -1).position.fen).toBe(fen);
  });

  it("TC-P12S04-06: out-of-range indices clamp and never mutate history", () => {
    const history = playGame([
      { from: "e2", to: "e4" },
      { from: "e7", to: "e5" },
    ]);
    const frozen = Object.freeze([...history]);
    expect(derivePositionAtPly(frozen, undefined, 99).plyIndex).toBe(1);
    expect(derivePositionAtPly(frozen, undefined, -7).plyIndex).toBe(-1);
    expect(clampPlyIndex(frozen, Number.NaN)).toBe(1);
    expect(clampPlyIndex(frozen, 0.9)).toBe(0);
    expect(frozen).toHaveLength(2);
  });
});
