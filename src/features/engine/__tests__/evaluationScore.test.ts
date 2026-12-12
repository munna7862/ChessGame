import { describe, it, expect } from "vitest";
import fc from "fast-check";
import {
  describeEvaluation,
  evaluationToWhitePercent,
  formatEvaluation,
  normalizeEngineScore,
  sideToMoveFromFen,
  EVAL_MAX_CP_PERCENT,
  EVAL_MIN_CP_PERCENT,
} from "../evaluationScore";

describe("Phase 12 · Sprint 05B: evaluation score helpers (TC-P12S05B-01 to -05)", () => {
  it("TC-P12S05B-01: normalizes side-to-move scores to White's point of view", () => {
    expect(normalizeEngineScore({ scoreCp: 140 }, "w")).toEqual({
      kind: "cp",
      value: 140,
    });
    expect(normalizeEngineScore({ scoreCp: 140 }, "b")).toEqual({
      kind: "cp",
      value: -140,
    });
    expect(normalizeEngineScore({ scoreCp: 0 }, "b")).toEqual({
      kind: "cp",
      value: 0,
    });
    expect(normalizeEngineScore({ mate: 3 }, "b")).toEqual({
      kind: "mate",
      winner: "b",
      moves: 3,
    });
    expect(normalizeEngineScore({ mate: -2 }, "b")).toEqual({
      kind: "mate",
      winner: "w",
      moves: 2,
    });
    expect(normalizeEngineScore({ mate: 0 }, "w")).toEqual({
      kind: "mate",
      winner: "b",
      moves: 0,
    });
    // Mate takes precedence over a stale centipawn value.
    expect(normalizeEngineScore({ scoreCp: 30, mate: 1 }, "w")).toEqual({
      kind: "mate",
      winner: "w",
      moves: 1,
    });
    expect(normalizeEngineScore({}, "w")).toBeNull();
    expect(normalizeEngineScore({ scoreCp: Number.NaN }, "w")).toBeNull();
  });

  it("TC-P12S05B-02: maps scores to a bounded White share with mates filling the bar", () => {
    expect(evaluationToWhitePercent(null)).toBe(50);
    expect(evaluationToWhitePercent({ kind: "cp", value: 0 })).toBe(50);
    const plus = evaluationToWhitePercent({ kind: "cp", value: 140 });
    const minus = evaluationToWhitePercent({ kind: "cp", value: -140 });
    expect(plus).toBeGreaterThan(50);
    expect(minus).toBeLessThan(50);
    expect(plus + minus).toBeCloseTo(100, 0);
    expect(evaluationToWhitePercent({ kind: "cp", value: 5000 })).toBe(
      EVAL_MAX_CP_PERCENT
    );
    expect(evaluationToWhitePercent({ kind: "cp", value: -5000 })).toBe(
      EVAL_MIN_CP_PERCENT
    );
    expect(
      evaluationToWhitePercent({ kind: "mate", winner: "w", moves: 4 })
    ).toBe(100);
    expect(
      evaluationToWhitePercent({ kind: "mate", winner: "b", moves: 4 })
    ).toBe(0);
  });

  it("TC-P12S05B-03: centipawn mapping is monotonic and stays inside the cp band (property)", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: -20000, max: 20000 }),
        fc.integer({ min: -20000, max: 20000 }),
        (a, b) => {
          const pa = evaluationToWhitePercent({ kind: "cp", value: a });
          const pb = evaluationToWhitePercent({ kind: "cp", value: b });
          expect(pa).toBeGreaterThanOrEqual(EVAL_MIN_CP_PERCENT);
          expect(pa).toBeLessThanOrEqual(EVAL_MAX_CP_PERCENT);
          if (a <= b) {
            expect(pa).toBeLessThanOrEqual(pb);
          }
        }
      )
    );
  });

  it("TC-P12S05B-04: formats numeric and mate labels", () => {
    expect(formatEvaluation(null)).toBe("…");
    expect(formatEvaluation({ kind: "cp", value: 140 })).toBe("+1.4");
    expect(formatEvaluation({ kind: "cp", value: -80 })).toBe("-0.8");
    expect(formatEvaluation({ kind: "cp", value: 0 })).toBe("0.0");
    expect(formatEvaluation({ kind: "cp", value: -4 })).toBe("0.0");
    expect(formatEvaluation({ kind: "cp", value: 1234 })).toBe("+12.3");
    expect(formatEvaluation({ kind: "mate", winner: "w", moves: 3 })).toBe(
      "M3"
    );
    expect(formatEvaluation({ kind: "mate", winner: "b", moves: 2 })).toBe(
      "-M2"
    );
  });

  it("TC-P12S05B-05: describes evaluations in plain language and reads the side to move", () => {
    expect(describeEvaluation(null)).toBe("Evaluation pending");
    expect(describeEvaluation({ kind: "cp", value: 0 })).toBe(
      "Evaluation: equal position"
    );
    expect(describeEvaluation({ kind: "cp", value: 140 })).toBe(
      "Evaluation: White is better by 1.4 pawns"
    );
    expect(describeEvaluation({ kind: "cp", value: -80 })).toBe(
      "Evaluation: Black is better by 0.8 pawns"
    );
    expect(describeEvaluation({ kind: "mate", winner: "b", moves: 3 })).toBe(
      "Evaluation: Black mates in 3"
    );
    expect(describeEvaluation({ kind: "mate", winner: "w", moves: 0 })).toBe(
      "Evaluation: White has delivered checkmate"
    );
    expect(
      sideToMoveFromFen(
        "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"
      )
    ).toBe("b");
    expect(sideToMoveFromFen("8/8/8/8/8/8/8/K6k w - - 0 1")).toBe("w");
    expect(sideToMoveFromFen("")).toBe("w");
  });
});
