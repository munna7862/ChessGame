import { describe, expect, it } from "vitest";
import { ChessJsAdapter, type MoveInput } from "../../../domain/chess";
import { describeMove } from "../moveAnnouncement";

/** Reference: docs/testing/test_cases_catalog_P14_S05.md (TC-P14S05-01) */
describe("A move as a screen reader says it (TC-P14S05-01)", () => {
  const spoken = (fen: string | undefined, move: MoveInput) => {
    const game = new ChessJsAdapter(fen);
    const made = game.makeMove(move);
    if (!made.success) throw made.error;
    return describeMove(made.data);
  };

  it.each([
    [undefined, { from: "e2", to: "e4" }, "White Pawn moved from e2 to e4."],
    [
      "4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1",
      { from: "e4", to: "d5" },
      "White Pawn moved from e4 to d5, captured Black Pawn on d5.",
    ],
    [
      "4k3/8/8/8/8/8/8/R3K3 w - - 0 1",
      { from: "a1", to: "a8" },
      "White Rook moved from a1 to a8, check.",
    ],
    [
      "6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1",
      { from: "a1", to: "a8" },
      "White Rook moved from a1 to a8, checkmate.",
    ],
    [
      "8/3P3k/8/8/8/8/8/K7 w - - 0 1",
      { from: "d7", to: "d8", promotion: "n" },
      "White Pawn moved from d7 to d8, promoted to Knight.",
    ],
    [
      "4k3/8/8/8/8/8/8/4K2R w K - 0 1",
      { from: "e1", to: "g1" },
      "White King castled kingside.",
    ],
    [
      "r3k3/8/8/8/8/8/8/4K3 b q - 0 1",
      { from: "e8", to: "c8" },
      "Black King castled queenside.",
    ],
  ] as const)("%s %o", (fen, move, text) => {
    expect(spoken(fen, move)).toBe(text);
  });
});
