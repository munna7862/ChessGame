import { describe, it, expect } from "vitest";
import fc from "fast-check";
import {
  checkPgnTree,
  formatPgnGameTree,
  formatPgnMoveTree,
  parsePgnGameTree,
  parsePgnMoveTree,
  pgnTreeMainLine,
  type PgnLine,
} from "../pgnTree";
import { parsePgn, formatPgn } from "../pgn";
import { createChessAdapter } from "../adapters/chessJsAdapter";
import { chess960StartFen } from "../chess960";

const ANNOTATED = `[Event "Training"]
[White "Ana"]
[Black "Ben"]
[Result "1-0"]

{Opening notes} 1. e4 e5 2. Nf3 {main} (2. f4 exf4 (2... d5 $1) 3. Nf3) 2... Nc6
3. Bb5! a6?! ; Morphy
4. Ba4 Nf6 5. O-O 1-0`;

function line(text: string): PgnLine {
  const parsed = parsePgnMoveTree(text);
  if (!parsed.success) throw new Error(parsed.error.message);
  return parsed.data.moves;
}

describe("PGN variation tree (TC-P13S09-01 to -13)", () => {
  it("TC-P13S09-01: reads the main line, variations, comments and NAGs", () => {
    const parsed = parsePgnGameTree(ANNOTATED);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    const game = parsed.data;
    expect(game.result).toBe("1-0");
    expect(pgnTreeMainLine(game.moves)).toEqual([
      "e4",
      "e5",
      "Nf3",
      "Nc6",
      "Bb5",
      "a6",
      "Ba4",
      "Nf6",
      "O-O",
    ]);
    expect(game.moves[0]!.commentBefore).toBe("Opening notes");
    const nf3 = game.moves[2]!;
    expect(nf3.comment).toBe("main");
    expect(nf3.variations).toHaveLength(1);
    const kingsGambit = nf3.variations[0]!;
    expect(pgnTreeMainLine(kingsGambit)).toEqual(["f4", "exf4", "Nf3"]);
    // A variation inside a variation: an alternative to 2...exf4.
    expect(pgnTreeMainLine(kingsGambit[1]!.variations[0]!)).toEqual(["d5"]);
    expect(kingsGambit[1]!.variations[0]![0]!.nags).toEqual([1]);
    expect(game.moves[4]!.nags).toEqual([1]);
    expect(game.moves[5]!.nags).toEqual([6]);
    expect(game.moves[5]!.comment).toBe("Morphy");
  });

  it("TC-P13S09-02: the main line matches today's parser, which drops variations", () => {
    const parsed = parsePgnGameTree(ANNOTATED);
    const flat = parsePgn(ANNOTATED);
    expect(parsed.success && flat.success).toBe(true);
    if (!parsed.success || !flat.success) return;
    expect(pgnTreeMainLine(parsed.data.moves)).toEqual(flat.data.moves);
  });

  it("TC-P13S09-03: reads move numbers, castling with zeros, marks and standalone marks", () => {
    const moves = line(
      "1.e4 e5 2. Nf3 ! Nc6 $10 $14 3.Bc4 Bc5 4. 0-0 Nf6!! 5. d3?? *"
    );
    expect(pgnTreeMainLine(moves)).toEqual([
      "e4",
      "e5",
      "Nf3",
      "Nc6",
      "Bc4",
      "Bc5",
      "O-O",
      "Nf6",
      "d3",
    ]);
    expect(moves[2]!.nags).toEqual([1]);
    expect(moves[3]!.nags).toEqual([10, 14]);
    expect(moves[7]!.nags).toEqual([3]);
    expect(moves[8]!.nags).toEqual([4]);
  });

  it("TC-P13S09-04: rejects broken structure with a clear error", () => {
    const cases: [string, RegExp][] = [
      ["1. e4 (1. d4", /never closes/],
      ["1. e4 ) e5", /never opened/],
      ["(1. d4) 1. e4", /variation before any move/],
      ["1. e4 () e5", /empty variation/],
      ["1. e4 {unclosed", /never closed/],
      ["1. e4 } e5", /never opened/],
      ["$1 1. e4", /annotation before any move/],
      ["1. e4 (1. d4 1-0) e5", /result inside a variation/],
      ["1. e4 1-0 e5", /after the game result/],
      ["1. e4 @@", /is not a move/],
    ];
    for (const [text, message] of cases) {
      const parsed = parsePgnMoveTree(text);
      expect(parsed.success, text).toBe(false);
      if (!parsed.success) {
        expect(parsed.error.code).toBe("INVALID_PGN");
        expect(parsed.error.message).toMatch(message);
      }
    }
    expect(parsePgnGameTree("").success).toBe(false);
    expect(parsePgnGameTree('[SetUp "1"]\n\n1. e4 *').success).toBe(false);
  });

  it("TC-P13S09-05: checking plays every line and records positions", () => {
    const parsed = parsePgnGameTree(ANNOTATED);
    if (!parsed.success) throw new Error(parsed.error.message);
    const checked = checkPgnTree(parsed.data);
    expect(checked.success).toBe(true);
    if (!checked.success) return;
    const nf3 = checked.data.moves[2]!;
    expect(nf3.uci).toBe("g1f3");
    const f4 = nf3.variations[0]![0]!;
    // A variation starts from the position before the move it replaces.
    expect(f4.fenBefore).toBe(nf3.fenBefore);
    expect(f4.uci).toBe("f2f4");
    const d5 = nf3.variations[0]![1]!.variations[0]![0]!;
    expect(d5.fenBefore).toBe(f4.fenAfter);
    expect(checked.data.moves[8]!.san).toBe("O-O");
    // Comments and NAGs survive checking.
    expect(nf3.comment).toBe("main");
    expect(d5.nags).toEqual([1]);
  });

  it("TC-P13S09-06: checking rewrites SAN the way the rules do and accepts UCI", () => {
    const parsed = parsePgnGameTree("1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7 *");
    if (!parsed.success) throw new Error(parsed.error.message);
    const checked = checkPgnTree(parsed.data);
    expect(checked.success && checked.data.moves[6]!.san).toBe("Qxf7#");

    const uci = parsePgnGameTree("1. e2e4 e7e5 *");
    if (!uci.success) throw new Error(uci.error.message);
    const checkedUci = checkPgnTree(uci.data);
    expect(
      checkedUci.success && pgnTreeMainLine(checkedUci.data.moves)
    ).toEqual(["e4", "e5"]);
  });

  it("TC-P13S09-07: an illegal move in a variation is reported with its place", () => {
    const parsed = parsePgnGameTree("1. e4 e5 2. Nf3 (2. Ke3) Nc6 *");
    if (!parsed.success) throw new Error(parsed.error.message);
    const checked = checkPgnTree(parsed.data);
    expect(checked.success).toBe(false);
    if (!checked.success) {
      expect(checked.error.code).toBe("INVALID_PGN");
      expect(checked.error.message).toBe(
        "Illegal move 'Ke3' at the main line, move 3, variation 1, move 1."
      );
    }
  });

  it("TC-P13S09-08: games from a FEN check from that position and number moves from it", () => {
    const fen = "4k3/8/8/8/8/8/4P3/4K3 b - - 0 12";
    const pgn = `[SetUp "1"]\n[FEN "${fen}"]\n\n12... Kd7 13. e4 (13. Kd2 Kc6) 13... Ke6 *`;
    const parsed = parsePgnGameTree(pgn);
    if (!parsed.success) throw new Error(parsed.error.message);
    expect(parsed.data.startingFen).toBe(fen);
    const checked = checkPgnTree(parsed.data);
    expect(checked.success).toBe(true);
    expect(formatPgnMoveTree(parsed.data.moves, fen)).toBe(
      "12... Kd7 13. e4 (13. Kd2 Kc6) 13... Ke6"
    );
  });

  it("TC-P13S09-09: writes move text with numbers, NAGs, comments and variations", () => {
    const parsed = parsePgnGameTree(ANNOTATED);
    if (!parsed.success) throw new Error(parsed.error.message);
    expect(formatPgnMoveTree(parsed.data.moves)).toBe(
      "{Opening notes} 1. e4 e5 2. Nf3 {main} (2. f4 exf4 (2... d5 $1) 3. Nf3) 2... Nc6 3. Bb5 $1 a6 $6 {Morphy} 4. Ba4 Nf6 5. O-O"
    );
    const text = formatPgnGameTree(parsed.data);
    expect(text).toContain('[White "Ana"]');
    expect(text.trimEnd().endsWith("5. O-O 1-0")).toBe(true);
  });

  it("TC-P13S09-10: writing then reading gives the same tree", () => {
    const parsed = parsePgnGameTree(ANNOTATED);
    if (!parsed.success) throw new Error(parsed.error.message);
    const again = parsePgnGameTree(formatPgnGameTree(parsed.data));
    expect(again.success).toBe(true);
    if (!again.success) return;
    expect(again.data.moves).toEqual(parsed.data.moves);
    expect(again.data.result).toBe("1-0");
  });

  it("TC-P13S09-11: a game without variations writes the same move text as formatPgn", () => {
    const sans = ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6"];
    const parsed = parsePgnGameTree(formatPgn({ historySan: sans }));
    if (!parsed.success) throw new Error(parsed.error.message);
    expect(formatPgnGameTree(parsed.data)).toBe(
      formatPgn({ historySan: sans })
    );
  });

  it("TC-P13S09-12: random games with random side lines round-trip and check", () => {
    fc.assert(
      fc.property(
        fc.array(fc.nat(), { minLength: 1, maxLength: 16 }),
        fc.array(fc.nat(), { minLength: 1, maxLength: 4 }),
        fc.nat(),
        (mainPicks, sidePicks, branchPick) => {
          // Build a legal main line from the picks.
          const game = createChessAdapter();
          const main: string[] = [];
          for (const pick of mainPicks) {
            const legal = game.getLegalMoves();
            if (legal.length === 0) break;
            const move = legal[pick % legal.length]!;
            game.makeMove({
              from: move.from,
              to: move.to,
              ...(move.promotion ? { promotion: move.promotion } : {}),
            });
            main.push(move.san);
          }
          // A side line replacing one main-line move.
          const branchAt = branchPick % main.length;
          const side = createChessAdapter();
          for (let i = 0; i < branchAt; i++) {
            const legal = side.getLegalMoves();
            const move = legal.find((m) => m.san === main[i])!;
            side.makeMove({
              from: move.from,
              to: move.to,
              ...(move.promotion ? { promotion: move.promotion } : {}),
            });
          }
          const sideLine: string[] = [];
          for (const pick of sidePicks) {
            const legal = side.getLegalMoves();
            if (legal.length === 0) break;
            const move = legal[pick % legal.length]!;
            side.makeMove({
              from: move.from,
              to: move.to,
              ...(move.promotion ? { promotion: move.promotion } : {}),
            });
            sideLine.push(move.san);
          }
          const toNodes = (sans: string[]) =>
            sans.map((san) => ({ san, nags: [], variations: [] }));
          const moves: PgnLine = toNodes(main).map((node, i) =>
            i === branchAt && sideLine.length > 0
              ? { ...node, variations: [toNodes(sideLine)] }
              : node
          );
          const text = formatPgnGameTree({ tags: {}, result: "*", moves });
          const parsed = parsePgnGameTree(text);
          expect(parsed.success).toBe(true);
          if (!parsed.success) return;
          expect(parsed.data.moves).toEqual(moves);
          expect(checkPgnTree(parsed.data).success).toBe(true);
        }
      ),
      { numRuns: 60, seed: 1103 }
    );
  });
  it("TC-P13S09-13: Chess960 games check by their own castling rules", () => {
    const fen = chess960StartFen(0); // BBQNNRKR: king g1, rooks f1 and h1
    const pgn = `[Variant "Chess960"]\n[SetUp "1"]\n[FEN "${fen}"]\n\n1. f4 a6 2. Rf3 (2. Rf2 a5) 2... a5 3. O-O *`;
    const parsed = parsePgnGameTree(pgn);
    if (!parsed.success) throw new Error(parsed.error.message);
    const checked = checkPgnTree(parsed.data);
    expect(checked.success).toBe(true);
    if (!checked.success) return;
    const castle = checked.data.moves[4]!;
    expect(castle.san).toBe("O-O");
    // King g1 takes its own rook on h1: king stays on g1, rook goes to f1.
    expect(castle.fenAfter.split(" ")[0]!.split("/")[7]).toBe("BBQNNRK1");
    expect(checked.data.moves[2]!.variations[0]![0]!.uci).toBe("f1f2");

    // Under standard rules the same castling is not legal.
    const standard = checkPgnTree(parsed.data, createChessAdapter);
    expect(standard.success).toBe(false);
  });
});
