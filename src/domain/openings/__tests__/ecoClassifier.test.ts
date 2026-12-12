import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { createChessAdapter } from "../../chess";
import type { Square } from "../../chess/types";
import {
  classifyOpening,
  loadEcoTable,
  openingPositionKey,
  parseEcoEntry,
  type EcoTable,
} from "../ecoClassifier";
import ecoPositions from "../ecoPositions.json";

const TABLE = ecoPositions as EcoTable;

/** Plays UCI moves (`e2e4`) from the start and returns every resulting FEN. */
function fensAfter(moves: readonly string[]): string[] {
  const adapter = createChessAdapter();
  return moves.map((uci) => {
    const result = adapter.makeMove({
      from: uci.slice(0, 2) as Square,
      to: uci.slice(2, 4) as Square,
    });
    if (!result.success) throw new Error(`Illegal test move ${uci}`);
    return adapter.exportFen();
  });
}

const NAJDORF = [
  "e2e4",
  "c7c5",
  "g1f3",
  "d7d6",
  "d2d4",
  "c5d4",
  "f3d4",
  "g8f6",
  "b1c3",
  "a7a6",
];

describe("ECO classifier (TC-P13S01-01 to -09)", () => {
  it("TC-P13S01-01: position keys keep placement, side and castling only", () => {
    expect(
      openingPositionKey(
        "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2"
      )
    ).toBe("rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq");
    expect(openingPositionKey("8/8/8/8/8/8/8/8 x - - 0 1")).toBeNull();
    expect(openingPositionKey("")).toBeNull();
    expect(openingPositionKey("8/8/8/8/8/8/8/8 w")).toBeNull();
  });

  it("TC-P13S01-02: table entries split into code, family and variation", () => {
    expect(parseEcoEntry("B90|Sicilian Defense: Najdorf Variation")).toEqual({
      eco: "B90",
      name: "Sicilian Defense: Najdorf Variation",
      family: "Sicilian Defense",
      variation: "Najdorf Variation",
    });
    expect(parseEcoEntry("C20|King's Pawn Game")).toEqual({
      eco: "C20",
      name: "King's Pawn Game",
      family: "King's Pawn Game",
      variation: null,
    });
    expect(parseEcoEntry("Z99|Nonsense")).toBeNull();
    expect(parseEcoEntry("B90|")).toBeNull();
    expect(parseEcoEntry("no separator")).toBeNull();
  });

  it("TC-P13S01-03: an exact position match names the opening", () => {
    const table: EcoTable = {
      "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq":
        "B00|King's Pawn Game",
    };
    const match = classifyOpening(table, fensAfter(["e2e4"]));
    expect(match?.opening.eco).toBe("B00");
    expect(match?.matchedIndex).toBe(0);
  });

  it("TC-P13S01-04: unknown positions fall back to the last named one, or none", () => {
    const fens = fensAfter(["e2e4", "e7e5", "a2a3", "h7h6"]);
    const table: EcoTable = {
      [openingPositionKey(fens[1] ?? "") ?? ""]: "C20|King's Pawn Game",
    };
    const match = classifyOpening(table, fens);
    expect(match?.opening.name).toBe("King's Pawn Game");
    expect(match?.matchedIndex).toBe(1);
    expect(classifyOpening({}, fens)).toBeNull();
    expect(classifyOpening(table, [])).toBeNull();
    expect(classifyOpening(table, ["not a fen"])).toBeNull();
  });

  it("TC-P13S01-05: the generated table names the Najdorf after 5...a6", () => {
    const match = classifyOpening(TABLE, fensAfter(NAJDORF));
    expect(match?.opening).toMatchObject({
      eco: "B90",
      family: "Sicilian Defense",
      variation: "Najdorf Variation",
    });
    expect(match?.matchedIndex).toBe(NAJDORF.length - 1);
  });

  it("TC-P13S01-06: transposed move orders reach the same opening", () => {
    const viaD4 = classifyOpening(
      TABLE,
      fensAfter(["d2d4", "g8f6", "c2c4", "e7e6", "b1c3", "f8b4"])
    );
    const viaC4 = classifyOpening(
      TABLE,
      fensAfter(["c2c4", "e7e6", "b1c3", "g8f6", "d2d4", "f8b4"])
    );
    expect(viaD4?.opening.eco).toBe("E20");
    expect(viaD4?.opening.family).toBe("Nimzo-Indian Defense");
    expect(viaC4?.opening).toEqual(viaD4?.opening);
    expect(viaC4?.matchedIndex).toBe(5);
  });

  it("TC-P13S01-07: every generated entry is well formed", () => {
    const entries = Object.entries(TABLE);
    expect(entries.length).toBeGreaterThan(3000);
    for (const [key, value] of entries) {
      expect(openingPositionKey(key)).toBe(key);
      const parsed = parseEcoEntry(value);
      expect(parsed, value).not.toBeNull();
    }
    const codes = new Set(entries.map(([, value]) => value.slice(0, 3)));
    expect(codes.has("A00")).toBe(true);
    expect(codes.has("E99")).toBe(true);
  });

  it("TC-P13S01-08: random legal playouts never throw and match within range", () => {
    fc.assert(
      fc.property(
        fc.array(fc.nat({ max: 999 }), { minLength: 0, maxLength: 24 }),
        (choices) => {
          const adapter = createChessAdapter();
          const fens: string[] = [];
          for (const choice of choices) {
            const legal = adapter.getLegalMoves();
            if (legal.length === 0) break;
            const move = legal[choice % legal.length];
            if (!move) break;
            const result = adapter.makeMove({
              from: move.from,
              to: move.to,
              ...(move.promotion ? { promotion: move.promotion } : {}),
            });
            expect(result.success).toBe(true);
            fens.push(adapter.exportFen());
          }
          const match = classifyOpening(TABLE, fens);
          if (match) {
            expect(match.matchedIndex).toBeGreaterThanOrEqual(0);
            expect(match.matchedIndex).toBeLessThan(fens.length);
          } else if (fens.length > 0) {
            // No position in the game is a named opening.
            for (const fen of fens) {
              expect(TABLE[openingPositionKey(fen) ?? ""]).toBeUndefined();
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it("TC-P13S01-09: the lazy table loads once and is shared", async () => {
    const first = loadEcoTable();
    const second = loadEcoTable();
    expect(second).toBe(first);
    const table = await first;
    expect(Object.keys(table).length).toBe(Object.keys(TABLE).length);
  });
});
