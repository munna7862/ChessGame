import { describe, it, expect } from "vitest";
import {
  requiresChess960Castling,
  toStandardCastlingFen,
} from "../adapters/chess960Adapter";
import {
  createAdapterForFen,
  createVariantAdapter,
} from "../adapters/variantAdapter";
import { chess960StartFen } from "../chess960";
import { FEN_START_POSITION } from "../fen";

const QUEENSIDE_ROOK_ON_B = "1r2k2r/8/8/8/8/8/8/1R2K2R w KQkq - 0 1";

describe("Variant-aware adapters (TC-P13S08-01 to -04)", () => {
  it("TC-P13S08-01: tells which castling rights need Chess960 rules", () => {
    expect(requiresChess960Castling(FEN_START_POSITION)).toBe(false);
    // King on g1 with castling rights.
    expect(requiresChess960Castling(chess960StartFen(0))).toBe(true);
    // King on e1, but the queenside castling rook is on b1.
    expect(requiresChess960Castling(QUEENSIDE_ROOK_ON_B)).toBe(true);
    // Shredder-FEN for the standard set-up: same castling either way.
    expect(
      requiresChess960Castling(
        "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w HAha - 0 1"
      )
    ).toBe(false);
    // A king off the e-file without castling rights castles under neither.
    expect(requiresChess960Castling("6k1/8/8/8/8/8/8/6K1 w - - 0 1")).toBe(
      false
    );
    // Position 518 is the standard set-up.
    expect(requiresChess960Castling(chess960StartFen(518))).toBe(false);
    expect(requiresChess960Castling("not a fen")).toBe(false);
  });

  it("TC-P13S08-02: rewrites standard castling rights given as rook files", () => {
    expect(
      toStandardCastlingFen(
        "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w HAha - 0 1"
      )
    ).toBe(FEN_START_POSITION);
    expect(toStandardCastlingFen(FEN_START_POSITION)).toBe(FEN_START_POSITION);
    expect(toStandardCastlingFen(chess960StartFen(0))).toBeNull();
    expect(toStandardCastlingFen("not a fen")).toBeNull();
  });

  it("TC-P13S08-03: createAdapterForFen plays Chess960 castling only where it is needed", () => {
    const chess960 = createAdapterForFen(QUEENSIDE_ROOK_ON_B);
    const castles = chess960
      .getLegalMoves("e1")
      .filter((m) => m.isCastling !== undefined);
    expect(castles.map((m) => [m.to, m.isCastling, m.san]).sort()).toEqual([
      ["b1", "queenside", "O-O-O"],
      ["h1", "kingside", "O-O"],
    ]);

    const standard = createAdapterForFen(
      "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w HAha - 0 1"
    );
    expect(standard.exportFen()).toBe(FEN_START_POSITION);
    expect(standard.getLegalMoves()).toHaveLength(20);

    expect(createAdapterForFen().exportFen()).toBe(FEN_START_POSITION);
    expect(() => createAdapterForFen("not a fen")).toThrow();
  });

  it("TC-P13S08-04: createVariantAdapter starts each variant where expected", () => {
    expect(createVariantAdapter("standard").exportFen()).toBe(
      FEN_START_POSITION
    );
    expect(createVariantAdapter("chess960").exportFen()).toBe(
      chess960StartFen(518)
    );
    expect(
      createVariantAdapter("chess960", chess960StartFen(0)).exportFen()
    ).toBe(chess960StartFen(0));
    const pgn = createVariantAdapter("chess960", chess960StartFen(0)).exportPgn(
      {}
    );
    expect(pgn).toContain('[Variant "Chess960"]');
  });
});
