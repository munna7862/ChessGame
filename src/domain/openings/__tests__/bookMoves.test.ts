import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { createChessAdapter } from "../../chess";
import type { Square } from "../../chess/types";
import {
  bookMovesForFen,
  findBookMoves,
  openingFamilySizes,
  type BookMoveCandidate,
} from "../bookMoves";
import { openingPositionKey, type EcoTable } from "../ecoClassifier";
import ecoPositions from "../ecoPositions.json";

const TABLE = ecoPositions as EcoTable;
const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

/** Plays UCI moves from the start and returns the resulting FEN. */
function fenAfter(moves: readonly string[]): string {
  const adapter = createChessAdapter();
  for (const uci of moves) {
    const result = adapter.makeMove({
      from: uci.slice(0, 2) as Square,
      to: uci.slice(2, 4) as Square,
    });
    if (!result.success) throw new Error(`Illegal test move ${uci}`);
  }
  return adapter.exportFen();
}

describe("Book moves (P13-S11, BL-1102 part B)", () => {
  it("TC-P13S11-01: every first move is in the book, with the main openings first", () => {
    const moves = bookMovesForFen(TABLE, START);
    expect(moves).toHaveLength(20);
    const sans = moves.map((move) => move.san);
    expect(sans.slice(0, 2)).toEqual(["c4", "d4"]);
    expect(sans.indexOf("e4")).toBeLessThan(sans.indexOf("Nh3"));
    const e4 = moves.find((move) => move.san === "e4");
    expect(e4).toMatchObject({
      from: "e2",
      to: "e4",
      opening: { eco: "B00", name: "King's Pawn Game" },
    });
  });

  it("TC-P13S11-02: replies to 1.e4 put the Sicilian first", () => {
    const moves = bookMovesForFen(TABLE, fenAfter(["e2e4"]));
    expect(moves[0]).toMatchObject({
      san: "c5",
      opening: { eco: "B20", family: "Sicilian Defense" },
    });
    expect(moves.map((move) => move.san)).toEqual(
      expect.arrayContaining(["e5", "e6", "c6", "d5", "Nf6"])
    );
  });

  it("TC-P13S11-03: 5...a6 in the open Sicilian is the Najdorf", () => {
    const fen = fenAfter([
      "e2e4",
      "c7c5",
      "g1f3",
      "d7d6",
      "d2d4",
      "c5d4",
      "f3d4",
      "g8f6",
      "b1c3",
    ]);
    const moves = bookMovesForFen(TABLE, fen);
    expect(moves.find((move) => move.san === "a6")?.opening).toMatchObject({
      eco: "B90",
      name: "Sicilian Defense: Najdorf Variation",
    });
    expect(moves.map((move) => move.san)).toEqual(
      expect.arrayContaining(["g6", "e6", "Nc6"])
    );
  });

  it("TC-P13S11-04: candidates are kept only when their position is named, with promotion kept", () => {
    const named = "8/8/8/8/8/8/8/4K2k w - - 0 1";
    const table: EcoTable = {
      [openingPositionKey(named)!]: "A00|Test Opening: Line",
      "8/8/8/8/8/8/8/4K1k1 w -": "bad entry",
    };
    const candidates: BookMoveCandidate[] = [
      { san: "a8=Q", from: "a7", to: "a8", promotion: "q", afterFen: named },
      {
        san: "Kf1",
        from: "e2",
        to: "f1",
        afterFen: "8/8/8/8/8/8/8/4K1k1 w - - 0 1",
      },
      { san: "Kd1", from: "e2", to: "d1", afterFen: "not a fen" },
    ];
    expect(findBookMoves(table, candidates)).toEqual([
      {
        san: "a8=Q",
        from: "a7",
        to: "a8",
        promotion: "q",
        opening: {
          eco: "A00",
          name: "Test Opening: Line",
          family: "Test Opening",
          variation: "Line",
        },
      },
    ]);
  });

  it("TC-P13S11-05: Chess960, invalid and finished positions have no book moves", () => {
    // Chess960 position 0 with Shredder-style castling rights.
    expect(
      bookMovesForFen(
        TABLE,
        "bbqnnrkr/pppppppp/8/8/8/8/PPPPPPPP/BBQNNRKR w HFhf - 0 1"
      )
    ).toEqual([]);
    expect(bookMovesForFen(TABLE, "not a fen")).toEqual([]);
    // Fool's mate: the game is over.
    expect(
      bookMovesForFen(TABLE, fenAfter(["f2f3", "e7e5", "g2g4", "d8h4"]))
    ).toEqual([]);
  });

  it("TC-P13S11-06: family sizes count named positions and are cached per table", () => {
    const sizes = openingFamilySizes(TABLE);
    expect(sizes.get("Sicilian Defense")).toBeGreaterThan(
      sizes.get("Amar Opening") ?? 0
    );
    expect(openingFamilySizes(TABLE)).toBe(sizes);
  });

  it("TC-P13S11-07: every book move is legal and leads to a named position (property)", () => {
    fc.assert(
      fc.property(fc.array(fc.nat(), { maxLength: 8 }), (choices) => {
        const adapter = createChessAdapter();
        for (const choice of choices) {
          const legal = adapter.getLegalMoves();
          if (legal.length === 0) break;
          const move = legal[choice % legal.length]!;
          adapter.makeMove({ from: move.from, to: move.to, promotion: "q" });
        }
        const fen = adapter.exportFen();
        const legal = adapter.getLegalMoves();
        for (const book of bookMovesForFen(TABLE, fen)) {
          const match = legal.find(
            (move) => move.from === book.from && move.to === book.to
          );
          expect(match?.san).toBe(book.san);
          expect(TABLE[openingPositionKey(match!.afterFen)!]).toBeDefined();
        }
      }),
      { numRuns: 60 }
    );
  });
});
