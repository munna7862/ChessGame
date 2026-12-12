import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  Chess960Adapter,
  createChess960Adapter,
  parseChess960Fen,
} from "../adapters/chess960Adapter";
import { chess960StartFen } from "../chess960";
import { perft } from "../perft";
import type { Square } from "../types";

/**
 * Phase 13 · Sprint 07: Chess960 rules adapter
 * Reference: docs/testing/test_cases_catalog_P13_S07.md (TC-P13S07-06 to -19)
 *
 * Every perft count below was checked against Stockfish (UCI_Chess960) with
 * `go perft`.
 */

const play = (game: Chess960Adapter, from: string, to: string) => {
  const result = game.makeMove({ from: from as Square, to: to as Square });
  if (!result.success) {
    throw new Error(`${from}${to}: ${result.error.message}`);
  }
  return result.data;
};

const castles = (game: Chess960Adapter) =>
  game
    .getLegalMoves()
    .filter((m) => m.isCastling)
    .map((m) => `${m.san} ${m.lan}`);

describe("Chess960 adapter: move generation (perft)", () => {
  it("TC-P13S07-06: the standard set-up and Kiwipete give the standard counts", () => {
    const start = new Chess960Adapter();
    expect(perft(start, 1)).toBe(20);
    expect(perft(start, 2)).toBe(400);
    expect(perft(start, 3)).toBe(8902);

    const kiwipete = new Chess960Adapter(
      "r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1"
    );
    expect(perft(kiwipete, 1)).toBe(48);
    expect(perft(kiwipete, 2)).toBe(2039);
  }, 30000);

  it("TC-P13S07-07: Chess960 positions match Stockfish's perft counts", () => {
    const deep = new Chess960Adapter(
      "bqnb1rkr/pp3ppp/3ppn2/2p5/5P2/P2P4/NPP1P1PP/BQ1BNRKR w HFhf - 2 9"
    );
    expect([perft(deep, 1), perft(deep, 2), perft(deep, 3)]).toEqual([
      21, 528, 12189,
    ]);

    const table: ReadonlyArray<readonly [string, number, number]> = [
      ["rnkrbqnb/pppppppp/8/8/8/8/PPPPPPPP/RNKRBQNB w KQkq - 0 1", 20, 400],
      [
        "r1qnbknr/p2pp2p/5pp1/1ppN4/2P1B3/1P2P1b1/P2P1PPP/R1Q1BKNR b KQkq - 1 7",
        33,
        1185,
      ],
      [
        "rkr2nb1/pppp1pq1/6pp/8/1P1PpBB1/P1b1P2P/2P2PP1/RKR1NN1Q b KQkq - 0 10",
        26,
        788,
      ],
      [
        "n1kr1rbb/pp1pppp1/2P4n/7p/P2q4/1N2Q3/2PPPPPP/N2RKRBB w KQ - 7 9",
        33,
        1275,
      ],
      [
        "r1bknbqr/3pp1pp/p7/p1p2p2/P3P3/RP1Q3P/2PP1PP1/1NBKN2R b Kkq - 1 8",
        23,
        724,
      ],
      [
        "nk2bbqr/ppp1r1pp/2n1pp2/2Pp4/1B4P1/1P1P1P2/P1N1P2P/1RKN1BQR w KQ - 0 9",
        34,
        847,
      ],
    ];
    for (const [fen, d1, d2] of table) {
      const game = new Chess960Adapter(fen);
      expect([fen, perft(game, 1), perft(game, 2)]).toEqual([fen, d1, d2]);
    }
  }, 30000);
});

describe("Chess960 adapter: castling", () => {
  it("TC-P13S07-08: the king lands on the g- or c-file and the rook beside it, from any start", () => {
    const queenside = new Chess960Adapter("4k3/8/8/8/8/8/8/RK6 w Q - 0 1");
    expect(castles(queenside)).toEqual(["O-O-O b1a1"]);
    const long = play(queenside, "b1", "a1");
    expect(long.isCastling).toBe("queenside");
    expect(long.to).toBe("a1");
    expect(queenside.exportFen()).toBe("4k3/8/8/8/8/8/8/2KR4 b - - 1 1");

    // The king already stands on g1: only the rook moves.
    const kingStays = new Chess960Adapter("4k3/8/8/8/8/8/8/6KR w K - 0 1");
    play(kingStays, "g1", "h1");
    expect(kingStays.exportFen()).toBe("4k3/8/8/8/8/8/8/5RK1 b - - 1 1");

    // King and rook swap squares.
    const swap = new Chess960Adapter("4k3/8/8/8/8/8/8/5KR1 w K - 0 1");
    expect(perft(swap, 1)).toBe(13);
    play(swap, "f1", "g1");
    expect(swap.exportFen()).toBe("4k3/8/8/8/8/8/8/5RK1 b - - 1 1");
    expect(swap.getHistory()[0]?.san).toBe("O-O");
  });

  it("TC-P13S07-09: castling is refused when a square is occupied, attacked or opened up", () => {
    // A knight stands on e1, between the king's b1 and its g1 destination.
    expect(
      castles(new Chess960Adapter("4k3/8/8/8/8/8/8/1K2N1R1 w K - 0 1"))
    ).toEqual([]);
    // The black rook on e8 covers e1, which the king would cross.
    const attacked = new Chess960Adapter("4r1k1/8/8/8/8/8/8/1K5R w K - 0 1");
    expect(castles(attacked)).toEqual([]);
    expect(perft(attacked, 1)).toBe(17);
    // With the castling rook gone from b1, the black rook on a1 would see c1.
    const xray = new Chess960Adapter("4k3/8/8/8/8/8/8/rR1K4 w Q - 0 1");
    expect(castles(xray)).toEqual([]);
    expect([perft(xray, 1), perft(xray, 2)]).toEqual([7, 84]);
    const open = new Chess960Adapter("4k3/8/8/8/8/8/8/1R1K4 w Q - 0 1");
    expect(castles(open)).toEqual(["O-O-O d1b1"]);
    expect([perft(open, 1), perft(open, 2)]).toEqual([15, 68]);
    // No castling out of check.
    expect(
      castles(new Chess960Adapter("4r1k1/8/8/8/8/8/8/4K2R w K - 0 1"))
    ).toEqual([]);
  });

  it("TC-P13S07-10: makeMove takes the rook square, or the g/c square when no king step goes there", () => {
    const viaDestination = new Chess960Adapter(
      "4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1"
    );
    const short = viaDestination.makeMove({ from: "e1", to: "g1" });
    expect(short.success && short.data.san).toBe("O-O");
    expect(viaDestination.exportFen()).toBe("4k3/8/8/8/8/8/8/R4RK1 b - - 1 1");

    // From f1, g1 is an ordinary king step, so only h1 castles.
    const fromF = new Chess960Adapter("4k3/8/8/8/8/8/8/5K1R w K - 0 1");
    expect([perft(fromF, 1), perft(fromF, 2)]).toEqual([14, 63]);
    const step = fromF.makeMove({ from: "f1", to: "g1" });
    expect(step.success && step.data.isCastling).toBeUndefined();
    fromF.undo();
    const castle = fromF.makeMove({ from: "f1", to: "h1" });
    expect(castle.success && castle.data.isCastling).toBe("kingside");
    expect(fromF.isLegalMove({ from: "e2", to: "e4" })).toBe(false);
  });

  it("TC-P13S07-11: moving or losing a castling rook removes only that right", () => {
    const game = new Chess960Adapter(chess960StartFen(0)); // BBQNNRKR
    expect(game.getCastlingRights()).toEqual({
      w: { kingside: 7, queenside: 5 },
      b: { kingside: 7, queenside: 5 },
    });
    play(game, "h2", "h4");
    play(game, "a7", "a6");
    play(game, "h1", "h3");
    expect(game.getCastlingRights().w).toEqual({
      kingside: null,
      queenside: 5,
    });
    expect(game.exportFen().split(" ")[2]).toBe("Qkq");

    // Rf1xf8+ costs White its f-rook right and Black its f-rook right.
    const capture = new Chess960Adapter("5rkr/8/8/8/8/8/8/5RKR w HFhf - 0 1");
    expect(capture.exportFen().split(" ")[2]).toBe("KQkq");
    const taken = play(capture, "f1", "f8");
    expect(taken.captured).toEqual({ type: "r", color: "b" });
    expect(capture.exportFen().split(" ")[2]).toBe("Kk");
    expect(capture.getStatus().isCheck).toBe(true);
  });
});

describe("Chess960 adapter: FEN", () => {
  it("TC-P13S07-12: reads X-FEN and Shredder-FEN and writes X-FEN", () => {
    expect(
      new Chess960Adapter(
        "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w HAha - 0 1"
      ).exportFen()
    ).toBe("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
    // Two rooks on the king's side: the inner one keeps its file letter.
    const inner = new Chess960Adapter("4k3/8/8/8/8/8/8/4K1RR w G - 0 1");
    expect(inner.getCastlingRights().w.kingside).toBe(6);
    expect(inner.exportFen()).toBe("4k3/8/8/8/8/8/8/4K1RR w G - 0 1");
    expect([perft(inner, 1), perft(inner, 2)]).toEqual([21, 91]);
    const outer = new Chess960Adapter("4k3/8/8/8/8/8/8/4K1RR w K - 0 1");
    expect(outer.getCastlingRights().w.kingside).toBe(7);
    expect(outer.exportFen()).toBe("4k3/8/8/8/8/8/8/4K1RR w K - 0 1");
  });

  it("TC-P13S07-13: rejects castling rights that do not fit the board", () => {
    const bad = [
      "4k3/8/8/8/8/8/8/4K1RR w Z - 0 1",
      "4k3/8/8/8/8/8/8/4K1RR w GH - 0 1",
      "4k3/8/8/8/8/8/8/4K1RR w C - 0 1",
      "4k3/8/8/8/8/8/4K3/6RR w K - 0 1",
      "4k3/8/8/8/8/8/8/4K3 w Q - 0 1",
      "not a fen",
    ];
    for (const fen of bad) {
      expect(parseChess960Fen(fen).success).toBe(false);
      expect(() => new Chess960Adapter(fen)).toThrow();
    }
    const game = new Chess960Adapter();
    const result = game.loadFen("4k3/8/8/8/8/8/8/4K1RR w C - 0 1");
    expect(result.success).toBe(false);
    expect(!result.success && result.error.code).toBe("INVALID_FEN");
    expect(game.exportFen()).toBe(chess960StartFen(518));
  });
});

describe("Chess960 adapter: game state", () => {
  it("TC-P13S07-14: undo restores the board, the castling rights and the history", () => {
    const game = new Chess960Adapter("4k3/8/8/8/8/8/8/RK6 w Q - 0 1");
    const before = game.exportFen();
    play(game, "b1", "a1");
    expect(game.getHistory()).toHaveLength(1);
    const undone = game.undo();
    expect(undone.success && undone.data.san).toBe("O-O-O");
    expect(game.exportFen()).toBe(before);
    expect(game.getCastlingRights().w.queenside).toBe(0);
    expect(game.getHistory()).toHaveLength(0);
    const empty = game.undo();
    expect(!empty.success && empty.error.code).toBe("NO_MOVE_TO_UNDO");
  });

  it("TC-P13S07-15: threefold repetition counts castling rights as part of the position", () => {
    const game = new Chess960Adapter(chess960StartFen(0)); // knights on d and e
    const shuffle = () => {
      play(game, "d1", "c3");
      play(game, "d8", "c6");
      play(game, "c3", "d1");
      play(game, "c6", "d8");
    };
    shuffle();
    shuffle();
    expect(game.getStatus().state).toBe("draw_threefold_repetition");
    expect(game.getLegalMoves()).toEqual([]);

    // The same squares after a rook went out and back are a new position.
    const rights = new Chess960Adapter("4k3/8/8/8/8/8/8/RK4N1 w Q - 0 1");
    play(rights, "a1", "a2");
    play(rights, "e8", "e7");
    play(rights, "a2", "a1");
    play(rights, "e7", "e8");
    play(rights, "g1", "f3");
    play(rights, "e8", "e7");
    play(rights, "f3", "g1");
    play(rights, "e7", "e8");
    expect(rights.getStatus().state).toBe("active");
  });

  it("TC-P13S07-16: checkmate, stalemate, insufficient material and the 50-move rule", () => {
    const mate = new Chess960Adapter(
      "rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3"
    );
    expect(mate.getStatus()).toMatchObject({ state: "checkmate", winner: "b" });
    const stale = new Chess960Adapter("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1");
    expect(stale.getStatus().state).toBe("stalemate");
    const bare = new Chess960Adapter("8/8/8/4k3/8/8/2K5/8 w - - 0 1");
    expect(bare.getStatus().state).toBe("draw_insufficient_material");
    const fifty = new Chess960Adapter("4k3/8/8/8/8/8/8/R3K3 w Q - 100 80");
    expect(fifty.getStatus().state).toBe("draw_fifty_moves");

    const game = new Chess960Adapter(7);
    expect(game.resign("w")).toMatchObject({
      success: true,
      data: { state: "resigned", winner: "b" },
    });
    expect(game.getLegalMoves()).toEqual([]);
    expect(game.agreeDraw().success).toBe(false);
    game.undo();
    expect(game.getStatus().state).toBe("active");
    expect(game.timeout("b")).toMatchObject({
      success: true,
      data: { state: "timeout", winner: "w" },
    });
    game.reset();
    expect(game.exportFen()).toBe(chess960StartFen(7));
  });

  it("TC-P13S07-17: makeMove reports the same errors as the standard adapter", () => {
    const game = new Chess960Adapter("4k3/P7/8/8/8/8/8/4K3 w - - 0 1");
    const code = (r: ReturnType<Chess960Adapter["makeMove"]>) =>
      r.success ? "ok" : r.error.code;
    expect(code(game.makeMove({ from: "z9" as Square, to: "a8" }))).toBe(
      "INVALID_SQUARE"
    );
    expect(code(game.makeMove({ from: "b2", to: "b3" }))).toBe(
      "NO_PIECE_AT_SQUARE"
    );
    expect(code(game.makeMove({ from: "e8", to: "d8" }))).toBe("NOT_YOUR_TURN");
    expect(code(game.makeMove({ from: "a7", to: "a8" }))).toBe(
      "PROMOTION_REQUIRED"
    );
    expect(code(game.makeMove({ from: "e1", to: "e3" }))).toBe("ILLEGAL_MOVE");
    expect(code(game.makeMove({ from: "e1", to: "e2", promotion: "q" }))).toBe(
      "ILLEGAL_MOVE"
    );
    const promoted = game.makeMove({ from: "a7", to: "a8", promotion: "q" });
    expect(promoted.success && promoted.data.san).toBe("a8=Q+");
    expect(createChess960Adapter(518).exportFen()).toBe(chess960StartFen(518));
  });
});

describe("Chess960 adapter: PGN", () => {
  it("TC-P13S07-18: exports a Variant/FEN header and imports the game back", () => {
    const game = new Chess960Adapter(chess960StartFen(0)); // BBQNNRKR
    play(game, "f2", "f4");
    play(game, "a7", "a6");
    play(game, "f1", "f3");
    play(game, "a6", "a5");
    play(game, "g1", "h1"); // O-O: king stays on g1, rook h1 -> f1
    const pgn = game.exportPgn({ White: "A", Black: "B" });
    expect(pgn).toContain('[Variant "Chess960"]');
    expect(pgn).toContain(`[FEN "${chess960StartFen(0)}"]`);
    expect(pgn).toContain('[SetUp "1"]');
    expect(pgn).toContain("3. O-O *");

    const copy = new Chess960Adapter();
    expect(copy.importPgn(pgn).success).toBe(true);
    expect(copy.exportFen()).toBe(game.exportFen());
    expect(copy.getHistory().map((m) => m.san)).toEqual(
      game.getHistory().map((m) => m.san)
    );

    const before = copy.exportFen();
    const broken = copy.importPgn(
      `[Variant "Chess960"]\n[FEN "${chess960StartFen(0)}"]\n\n1. O-O *`
    );
    expect(!broken.success && broken.error.code).toBe("ILLEGAL_MOVE");
    expect(copy.exportFen()).toBe(before);
    expect(copy.importPgn("   ").success).toBe(false);

    const resigned = new Chess960Adapter();
    expect(resigned.importPgn('[Result "0-1"]\n\n1. e4 0-1').success).toBe(
      true
    );
    expect(resigned.getStatus()).toMatchObject({
      state: "resigned",
      winner: "b",
    });
  });

  it("TC-P13S07-19: random games keep FEN round trips, legal moves and undo consistent", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 959 }),
        fc.array(fc.nat(), { minLength: 1, maxLength: 24 }),
        (id, picks) => {
          const game = new Chess960Adapter(id);
          const start = game.exportFen();
          let played = 0;
          for (const pick of picks) {
            const moves = game.getLegalMoves();
            if (moves.length === 0) break;
            const castle = moves.find((m) => m.isCastling);
            const move =
              castle && pick % 3 === 0 ? castle : moves[pick % moves.length]!;
            const result = game.makeMove({
              from: move.from,
              to: move.to,
              promotion: move.promotion,
            });
            expect(result.success).toBe(true);
            played++;
            const fen = game.exportFen();
            expect(new Chess960Adapter(fen).exportFen()).toBe(fen);
            expect(result.success && result.data.afterFen).toBe(fen);
          }
          for (let i = 0; i < played; i++) {
            expect(game.undo().success).toBe(true);
          }
          expect(game.exportFen()).toBe(start);
        }
      ),
      { numRuns: 25 }
    );
  }, 30000);
});
