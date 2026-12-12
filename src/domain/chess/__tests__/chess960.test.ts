import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  CHESS960_POSITION_COUNT,
  CHESS960_STANDARD_ID,
  chess960BackRank,
  chess960IdFromBackRank,
  chess960StartFen,
  isValidChess960Id,
  randomChess960Id,
} from "../chess960";

/**
 * Phase 13 · Sprint 07: Chess960 start positions
 * Reference: docs/testing/test_cases_catalog_P13_S07.md (TC-P13S07-01 to -05)
 */
describe("Chess960 start positions", () => {
  it("TC-P13S07-01: numbers 518, 0 and 959 give the known Scharnagl back ranks", () => {
    expect(CHESS960_STANDARD_ID).toBe(518);
    expect(chess960BackRank(518)).toBe("RNBQKBNR");
    expect(chess960BackRank(0)).toBe("BBQNNRKR");
    expect(chess960BackRank(959)).toBe("RKRNNQBB");
  });

  it("TC-P13S07-02: all 960 back ranks are distinct and follow the set-up rules", () => {
    const seen = new Set<string>();
    for (let id = 0; id < CHESS960_POSITION_COUNT; id++) {
      const rank = chess960BackRank(id);
      seen.add(rank);
      expect([...rank].sort().join("")).toBe("BBKNNQRR");
      const bishops = [...rank].flatMap((p, f) => (p === "B" ? [f] : []));
      expect((bishops[0]! + bishops[1]!) % 2).toBe(1);
      const rooks = [...rank].flatMap((p, f) => (p === "R" ? [f] : []));
      const king = rank.indexOf("K");
      expect(rooks[0]!).toBeLessThan(king);
      expect(rooks[1]!).toBeGreaterThan(king);
    }
    expect(seen.size).toBe(960);
  });

  it("TC-P13S07-03: a back rank maps back to its number, and an illegal rank to null", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 959 }), (id) => {
        expect(chess960IdFromBackRank(chess960BackRank(id))).toBe(id);
        expect(chess960IdFromBackRank(chess960BackRank(id).toLowerCase())).toBe(
          id
        );
      }),
      { numRuns: 60 }
    );
    expect(chess960IdFromBackRank("RRBQKBNN")).toBeNull();
    expect(chess960IdFromBackRank("RNBQKBNRX")).toBeNull();
  });

  it("TC-P13S07-04: the start FEN mirrors the back rank and rejects bad numbers", () => {
    expect(chess960StartFen(518)).toBe(
      "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
    );
    expect(chess960StartFen(0)).toBe(
      "bbqnnrkr/pppppppp/8/8/8/8/PPPPPPPP/BBQNNRKR w KQkq - 0 1"
    );
    for (const bad of [-1, 960, 1.5, Number.NaN]) {
      expect(isValidChess960Id(bad)).toBe(false);
      expect(() => chess960BackRank(bad)).toThrow(RangeError);
    }
  });

  it("TC-P13S07-05: a random number comes from the supplied source and stays in range", () => {
    expect(randomChess960Id(() => 0)).toBe(0);
    expect(randomChess960Id(() => 0.5)).toBe(480);
    expect(randomChess960Id(() => 0.9999999)).toBe(959);
    for (let i = 0; i < 50; i++) {
      expect(isValidChess960Id(randomChess960Id())).toBe(true);
    }
  });
});
