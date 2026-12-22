import { describe, expect, it } from "vitest";
import { ChessJsAdapter } from "../../../domain/chess";
import { describeMove } from "../moveAnnouncement";

/** Reference: docs/testing/test_cases_catalog_P14_S05.md (TC-P14S05-01) */
describe("A move as a screen reader says it (TC-P14S05-01)", () => {
  const spoken = (fen: string | undefined, san: string) => {
    const game = new ChessJsAdapter(fen);
    const move = game.makeMove(san);
    if (!move.success) throw move.error;
    return describeMove(move.data);
  };

  it.each([
    [undefined, "e4", "White Pawn moved from e2 to e4."],
    [
      "4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1",
      "exd5",
      "White Pawn moved from e4 to d5, captured Black Pawn on d5.",
    ],
    [
      "4k3/8/8/8/8/8/8/R3K3 w - - 0 1",
      "Ra8+",
      "White Rook moved from a1 to a8, check.",
    ],
    [
      "6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1",
      "Ra8#",
      "White Rook moved from a1 to a8, checkmate.",
    ],
    [
      "8/3P3k/8/8/8/8/8/K7 w - - 0 1",
      "d8=N",
      "White Pawn moved from d7 to d8, promoted to Knight.",
    ],
    ["4k3/8/8/8/8/8/8/4K2R w K - 0 1", "O-O", "White King castled kingside."],
    [
      "r3k3/8/8/8/8/8/8/4K3 b q - 0 1",
      "O-O-O",
      "Black King castled queenside.",
    ],
  ])("%s %s", (fen, san, text) => {
    expect(spoken(fen, san)).toBe(text);
  });
});
