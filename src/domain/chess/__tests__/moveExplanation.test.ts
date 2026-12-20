import { describe, it, expect } from "vitest";
import { Chess } from "chess.js";
import {
  explainMove,
  formatHintEvaluation,
  formatPawns,
  uciToMoveInput,
} from "../moveExplanation";

/**
 * Phase 13 · Sprint 38: rule-based hint explanations.
 * Reference: docs/testing/test_cases_catalog_P13_S38.md (TC-P13S38-01 to -03)
 */

const GOLDEN = {
  backRankMate: "6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1",
  italianBlack:
    "rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2",
  castleBoth: "r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1",
  promote: "8/P5k1/8/8/8/8/6K1/8 w - - 0 1",
  attackUndefended: "4k3/8/8/8/8/2n5/8/R3K3 w Q - 0 1",
  pinnedBishop: "4r1k1/8/8/1q6/8/8/8/3BK3 w - - 0 1",
  freeBishop: "6k1/8/8/1q6/8/8/8/3BK3 w - - 0 1",
  escape: "4k3/8/8/8/3n4/2B5/8/4K3 b - - 0 1",
  beingMated: "4k3/8/8/8/8/8/1q6/4K3 w - - 0 1",
  kingTakesQueen: "4k3/8/8/8/8/8/3q4/4K3 w - - 0 1",
  petrov: "rnbqkb1r/pppp1ppp/5n2/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3",
  onlyMove: "7k/8/8/8/8/8/6q1/7K w - - 0 1",
  check: "4k3/8/8/8/8/8/8/R3K3 w Q - 0 1",
};

describe("P13-S38: explainMove", () => {
  it("golden FENs are legal positions (chess.js 1.4.0)", () => {
    for (const fen of Object.values(GOLDEN)) {
      expect(() => new Chess(fen)).not.toThrow();
    }
  });

  describe("TC-P13S38-01: what the move does and changes", () => {
    it("checkmate", () => {
      const e = explainMove({
        fen: GOLDEN.backRankMate,
        moveUci: "a1a8",
        lines: [{ pv: ["a1a8"], mate: 1 }],
      })!;
      expect(e.san).toBe("Ra8#");
      expect(e.sentences[0]).toBe("It is checkmate.");
    });

    it("check", () => {
      const e = explainMove({
        fen: GOLDEN.check,
        moveUci: "a1a8",
        lines: [{ pv: ["a1a8"], scoreCp: 500 }],
      })!;
      expect(e.sentences[0]).toBe("It gives check.");
    });

    it("a capture names the piece", () => {
      const e = explainMove({
        fen: GOLDEN.kingTakesQueen,
        moveUci: "e1d2",
        lines: [{ pv: ["e1d2"], scoreCp: 0 }],
      })!;
      expect(e.sentences[0]).toBe("It takes the queen on d2.");
      expect(e.spoken).toBe("king takes on d2");
    });

    it("promotion", () => {
      const e = explainMove({
        fen: GOLDEN.promote,
        moveUci: "a7a8q",
        lines: [{ pv: ["a7a8q"], scoreCp: 900 }],
      })!;
      expect(e.sentences[0]).toBe("It promotes to a queen.");
      expect(e.spoken).toBe("pawn to a8, promoting to a queen");
    });

    it("castling", () => {
      const e = explainMove({
        fen: GOLDEN.castleBoth,
        moveUci: "e1g1",
        lines: [{ pv: ["e1g1"], scoreCp: 10 }],
      })!;
      expect(e.san).toBe("O-O");
      expect(e.sentences[0]).toBe("It castles kingside.");
      expect(e.spoken).toBe("castle kingside");
    });

    it("a hanging piece moved to a safe square", () => {
      const e = explainMove({
        fen: GOLDEN.escape,
        moveUci: "d4f5",
        lines: [{ pv: ["d4f5"], scoreCp: 0 }],
      })!;
      expect(e.sentences[0]).toBe(
        "It moves the attacked knight to a safe square."
      );
    });

    it("attacking an undefended piece", () => {
      const e = explainMove({
        fen: GOLDEN.attackUndefended,
        moveUci: "a1a3",
        lines: [{ pv: ["a1a3"], scoreCp: 300 }],
      })!;
      expect(e.sentences[0]).toBe("It attacks the undefended knight on c3.");
    });

    it("attacking a piece worth more", () => {
      const e = explainMove({
        fen: GOLDEN.freeBishop,
        moveUci: "d1e2",
        lines: [{ pv: ["d1e2"], scoreCp: -600 }],
      })!;
      expect(e.sentences[0]).toBe("It attacks the queen on b5.");
    });

    it("a pinned piece's attack is no attack", () => {
      // Be2 blocks the rook's check and is pinned: Bxb5 is illegal.
      expect(new Chess(GOLDEN.pinnedBishop).isCheck()).toBe(true);
      const e = explainMove({
        fen: GOLDEN.pinnedBishop,
        moveUci: "d1e2",
        lines: [{ pv: ["d1e2"], scoreCp: -900 }],
      })!;
      expect(e.sentences.some((s) => s.includes("attacks"))).toBe(false);
      expect(e.sentences).toHaveLength(1);
    });
  });

  describe("TC-P13S38-02: what the engine sees", () => {
    it("a mate for the side to move names the side", () => {
      const e = explainMove({
        fen: GOLDEN.backRankMate,
        moveUci: "a1a8",
        lines: [{ pv: ["a1a8"], mate: 1 }],
      })!;
      expect(e.sentences[1]).toBe("White mates in 1.");
      expect(e.evaluationText).toBe("White mates in 1");
    });

    it("when the side to move is being mated, says so", () => {
      const e = explainMove({
        fen: GOLDEN.beingMated,
        moveUci: "e1f1",
        lines: [
          { pv: ["e1f1"], mate: -3 },
          { pv: ["e1d1"], mate: -2 },
        ],
      })!;
      expect(e.sentences).toEqual([
        "Black mates in 3 at best; this move lasts longest.",
      ]);
      expect(e.evaluationText).toBe("Black mates in 3");
    });

    it("the evaluation after the move is from White's side, also for Black", () => {
      const e = explainMove({
        fen: GOLDEN.italianBlack,
        moveUci: "b8c6",
        lines: [{ pv: ["b8c6", "f1b5", "a7a6"], scoreCp: -30 }],
      })!;
      expect(e.evaluationText).toBe("White +0.3");
      expect(e.sentences).toEqual([
        "After it the engine rates the position White +0.3, expecting 3. Bb5 a6.",
      ]);
    });

    it("says the move is clearly best only for a gap of at least 1.0 pawn", () => {
      const clear = explainMove({
        fen: GOLDEN.petrov,
        moveUci: "f3e5",
        lines: [
          { pv: ["f3e5", "d7d6"], scoreCp: 30 },
          { pv: ["b1c3"], scoreCp: -70 },
        ],
      })!;
      expect(clear.sentences[1]).toBe(
        "Clearly the best move: the next best, Nc3, is about 1.0 pawns worse."
      );
      const close = explainMove({
        fen: GOLDEN.petrov,
        moveUci: "f3e5",
        lines: [
          { pv: ["f3e5"], scoreCp: 30 },
          { pv: ["b1c3"], scoreCp: -69 },
        ],
      })!;
      expect(close.sentences.some((s) => s.startsWith("Clearly"))).toBe(false);
    });

    it("no gap sentence when either line is a mate score", () => {
      const e = explainMove({
        fen: GOLDEN.backRankMate,
        moveUci: "a1a8",
        lines: [
          { pv: ["a1a8"], mate: 1 },
          { pv: ["h2h3"], scoreCp: 300 },
        ],
      })!;
      expect(e.sentences.some((s) => s.startsWith("Clearly"))).toBe(false);
    });

    it("the expected follow-up is two SAN moves after the hint, numbered", () => {
      const e = explainMove({
        fen: GOLDEN.castleBoth,
        moveUci: "e1g1",
        lines: [{ pv: ["e1g1", "e8g8", "d2d4"], scoreCp: 10 }],
      })!;
      expect(e.sentences[1]).toBe(
        "After it the engine rates the position White +0.1, expecting 1... O-O 2. d4."
      );
    });
  });

  describe("TC-P13S38-03: quiet moves, limits and special cases", () => {
    it("a quiet move gives only the evaluation sentence", () => {
      const e = explainMove({
        fen: GOLDEN.italianBlack,
        moveUci: "b8c6",
        lines: [{ pv: ["b8c6"], scoreCp: -30 }],
      })!;
      expect(e.sentences).toEqual([
        "After it the engine rates the position White +0.3.",
      ]);
    });

    it("never more than three sentences", () => {
      for (const [fen, uci] of [
        [GOLDEN.petrov, "f3e5"],
        [GOLDEN.castleBoth, "e1g1"],
        [GOLDEN.check, "a1a8"],
      ] as const) {
        const e = explainMove({
          fen,
          moveUci: uci,
          lines: [{ pv: [uci, "e8d7", "a2a3"], scoreCp: 50 }],
        })!;
        expect(e.sentences.length).toBeLessThanOrEqual(3);
      }
    });

    it("Chess960 castling is named castling", () => {
      // King b1 and rook a1: queenside castling is king takes rook.
      const fen = "4k3/8/8/8/8/8/8/RK6 w Q - 0 1";
      const e = explainMove({
        fen,
        moveUci: "b1a1",
        lines: [{ pv: ["b1a1"], scoreCp: 0 }],
      });
      expect(e).not.toBeNull();
      expect(e!.sentences[0]).toBe("It castles queenside.");
    });

    it("the only legal move says so, with no gap sentence", () => {
      expect(new Chess(GOLDEN.onlyMove).moves()).toHaveLength(1);
      const e = explainMove({
        fen: GOLDEN.onlyMove,
        moveUci: "h1g2",
        lines: [{ pv: ["h1g2"], scoreCp: 0 }],
      })!;
      expect(e.onlyMove).toBe(true);
      expect(e.sentences).toContain("It is the only legal move.");
    });

    it("an illegal move gives no explanation", () => {
      expect(
        explainMove({ fen: GOLDEN.check, moveUci: "a1h8", lines: [] })
      ).toBeNull();
    });

    it("formats evaluations", () => {
      expect(formatPawns(42)).toBe("+0.4");
      expect(formatPawns(-130)).toBe("-1.3");
      expect(formatPawns(3)).toBe("0.0");
      expect(formatHintEvaluation({ kind: "cp", value: 0 })).toBe("Even (0.0)");
      expect(uciToMoveInput("e7e8q")).toEqual({
        from: "e7",
        to: "e8",
        promotion: "q",
      });
      expect(uciToMoveInput("e7e8x")).toBeNull();
    });
  });
});
