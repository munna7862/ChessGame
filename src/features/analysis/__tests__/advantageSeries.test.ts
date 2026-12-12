import { describe, it, expect } from "vitest";
import fc from "fast-check";
import {
  buildGameAnalysis,
  whiteWinPercent,
  type GameAnalysisReport,
  type PositionAnalysis,
} from "../moveClassification";
import { advantageSeries, moveQualityMarks } from "../advantageSeries";
import type { EvaluationScore } from "../../engine/evaluationScore";

const cp = (value: number): EvaluationScore => ({ kind: "cp", value });

const FOOLS_MATE = [
  {
    san: "f3",
    lan: "f2f3",
    beforeFen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  },
  {
    san: "e5",
    lan: "e7e5",
    beforeFen: "rnbqkbnr/pppppppp/8/8/8/5P2/PPPPP1PP/RNBQKBNR b KQkq - 0 1",
  },
  {
    san: "g4",
    lan: "g2g4",
    beforeFen: "rnbqkbnr/pppp1ppp/8/4p3/8/5P2/PPPPP1PP/RNBQKBNR w KQkq - 0 2",
  },
  {
    san: "Qh4#",
    lan: "d8h4",
    beforeFen: "rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2",
  },
];

const POSITIONS: PositionAnalysis[] = [
  { score: cp(30), bestMoveUci: "e2e4", bestMoveSan: "e4" },
  { score: cp(-60), bestMoveUci: "e7e5", bestMoveSan: "e5" },
  { score: cp(-90), bestMoveUci: "e2e4", bestMoveSan: "e4" },
  { score: { kind: "mate", winner: "b", moves: 1 }, bestMoveUci: "d8h4" },
  { score: { kind: "mate", winner: "b", moves: 0 } },
];

function report(): GameAnalysisReport {
  const built = buildGameAnalysis(FOOLS_MATE, POSITIONS);
  if (!built) throw new Error("fixture should build");
  return built;
}

describe("advantage series and move marks (P13-S06)", () => {
  it("TC-P13S06-01: gives White's chances before the first move and after each move", () => {
    const series = advantageSeries(report());
    expect(series.map((p) => p.plyIndex)).toEqual([-1, 0, 1, 2, 3]);
    expect(series[0]?.white).toBeCloseTo(whiteWinPercent(cp(30)), 6);
    expect(series[1]?.white).toBeCloseTo(whiteWinPercent(cp(-60)), 6);
    expect(series[2]?.white).toBeCloseTo(whiteWinPercent(cp(-90)), 6);
    expect(series[3]?.white).toBe(0);
    expect(series[4]?.white).toBe(0);
  });

  it("TC-P13S06-02: reads Black's chances the right way round when Black moves first", () => {
    const built = buildGameAnalysis(
      [
        {
          san: "e5",
          lan: "e7e5",
          beforeFen:
            "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1",
        },
      ],
      [{ score: cp(40) }, { score: cp(35) }]
    );
    expect(built).not.toBeNull();
    const series = advantageSeries(built as GameAnalysisReport);
    expect(series).toHaveLength(2);
    expect(series[0]?.white).toBeCloseTo(whiteWinPercent(cp(40)), 6);
    expect(series[1]?.white).toBeCloseTo(whiteWinPercent(cp(35)), 6);
  });

  it("TC-P13S06-03: an empty game gives no series and no marks", () => {
    const empty = buildGameAnalysis([], [{ score: cp(0) }]);
    expect(empty).not.toBeNull();
    expect(advantageSeries(empty as GameAnalysisReport)).toEqual([]);
    expect(moveQualityMarks(empty as GameAnalysisReport).size).toBe(0);
  });

  it("TC-P13S06-04: marks only the moves that lost something, by ply", () => {
    const marks = moveQualityMarks(report());
    expect(marks.get(0)).toBe("inaccuracy");
    expect(marks.get(2)).toBe("blunder");
    expect(marks.has(1)).toBe(false);
    expect(marks.has(3)).toBe(false);
  });

  it("TC-P13S06-05: for any scores the series stays within 0–100 and has one point per position", () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: -3000, max: 3000 }), {
          minLength: 5,
          maxLength: 5,
        }),
        (values) => {
          const built = buildGameAnalysis(
            FOOLS_MATE,
            values.map((v) => ({ score: cp(v) }))
          );
          expect(built).not.toBeNull();
          const series = advantageSeries(built as GameAnalysisReport);
          expect(series).toHaveLength(5);
          for (const [i, point] of series.entries()) {
            expect(point.white).toBeGreaterThanOrEqual(0);
            expect(point.white).toBeLessThanOrEqual(100);
            expect(point.white).toBeCloseTo(
              whiteWinPercent(cp(values[i] ?? 0)),
              6
            );
          }
        }
      )
    );
  });
});
