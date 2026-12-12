import { describe, it, expect } from "vitest";
import fc from "fast-check";
import {
  BLUNDER_THRESHOLD,
  INACCURACY_THRESHOLD,
  MISTAKE_THRESHOLD,
  buildGameAnalysis,
  classifyWinLoss,
  moveAccuracy,
  whiteWinPercent,
  winPercentFor,
  type PositionAnalysis,
} from "../moveClassification";
import type { EvaluationScore } from "../../engine/evaluationScore";

const cp = (value: number): EvaluationScore => ({ kind: "cp", value });
const mate = (winner: "w" | "b", moves: number): EvaluationScore => ({
  kind: "mate",
  winner,
  moves,
});

// Fool's mate: 1. f3 e5 2. g4 Qh4#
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

const FOOLS_MATE_POSITIONS: PositionAnalysis[] = [
  { score: cp(30), bestMoveUci: "e2e4", bestMoveSan: "e4" },
  { score: cp(-60), bestMoveUci: "e7e5", bestMoveSan: "e5" },
  { score: cp(-90), bestMoveUci: "e2e4", bestMoveSan: "e4" },
  { score: mate("b", 1), bestMoveUci: "d8h4", bestMoveSan: "Qh4#" },
  { score: mate("b", 0) },
];

describe("Post-game move classification (TC-P13S03-01 to -06)", () => {
  it("TC-P13S03-01: winning chances are 50% at equality, symmetric, and 100/0 for mates", () => {
    expect(whiteWinPercent(cp(0))).toBe(50);
    expect(whiteWinPercent(cp(300)) + whiteWinPercent(cp(-300))).toBeCloseTo(
      100,
      10
    );
    expect(whiteWinPercent(cp(100))).toBeCloseTo(59.1, 1);
    expect(whiteWinPercent(mate("w", 3))).toBe(100);
    expect(whiteWinPercent(mate("b", 3))).toBe(0);
    expect(winPercentFor(cp(100), "b")).toBeCloseTo(40.9, 1);
  });

  it("TC-P13S03-02: marks moves at the inaccuracy, mistake and blunder thresholds", () => {
    expect(classifyWinLoss(0)).toBe("good");
    expect(classifyWinLoss(INACCURACY_THRESHOLD - 0.01)).toBe("good");
    expect(classifyWinLoss(INACCURACY_THRESHOLD)).toBe("inaccuracy");
    expect(classifyWinLoss(MISTAKE_THRESHOLD)).toBe("mistake");
    expect(classifyWinLoss(BLUNDER_THRESHOLD)).toBe("blunder");
    expect(classifyWinLoss(80)).toBe("blunder");
  });

  it("TC-P13S03-03: accuracy is about 100 for no loss and falls towards 0", () => {
    expect(moveAccuracy(0)).toBeCloseTo(100, 3);
    expect(moveAccuracy(-5)).toBeCloseTo(100, 3);
    expect(moveAccuracy(10)).toBeCloseTo(63.6, 1);
    expect(moveAccuracy(100)).toBe(0);
    expect(moveAccuracy(5)).toBeGreaterThan(moveAccuracy(6));
  });

  it("TC-P13S03-04: Fool's mate marks 2. g4 as White's blunder with the engine's move", () => {
    const report = buildGameAnalysis(FOOLS_MATE, FOOLS_MATE_POSITIONS);
    expect(report).not.toBeNull();
    const moves = report?.moves ?? [];

    expect(moves.map((move) => move.quality)).toEqual([
      "inaccuracy",
      "good",
      "blunder",
      "good",
    ]);
    expect(moves[2]).toMatchObject({
      plyIndex: 2,
      color: "w",
      san: "g4",
      winAfter: 0,
      bestMoveSan: "e4",
    });
    expect(moves[0]?.bestMoveSan).toBe("e4");
    // The engine's own move is never marked and carries no suggestion.
    expect(moves[1]).toMatchObject({
      winLoss: 0,
      accuracy: expect.any(Number),
    });
    expect(moves[1]?.bestMoveSan).toBeUndefined();
    expect(moves[3]?.winLoss).toBe(0);

    expect(report?.white).toMatchObject({
      moves: 2,
      inaccuracies: 1,
      mistakes: 0,
      blunders: 1,
    });
    expect(report?.black).toEqual({
      accuracy: 100,
      moves: 2,
      inaccuracies: 0,
      mistakes: 0,
      blunders: 0,
    });
    expect(report?.white.accuracy).toBeLessThan(50);
  });

  it("TC-P13S03-05: returns null when the positions do not match the moves", () => {
    expect(
      buildGameAnalysis(FOOLS_MATE, FOOLS_MATE_POSITIONS.slice(1))
    ).toBeNull();
    expect(buildGameAnalysis([], [{ score: cp(0) }])).toEqual({
      moves: [],
      white: {
        accuracy: null,
        moves: 0,
        inaccuracies: 0,
        mistakes: 0,
        blunders: 0,
      },
      black: {
        accuracy: null,
        moves: 0,
        inaccuracies: 0,
        mistakes: 0,
        blunders: 0,
      },
    });
  });

  it("TC-P13S03-06: for any scores, losses are never negative, accuracy stays in range and counts add up", () => {
    const scoreArb: fc.Arbitrary<EvaluationScore> = fc.oneof(
      fc.integer({ min: -3000, max: 3000 }).map(cp),
      fc
        .tuple(
          fc.constantFrom<"w" | "b">("w", "b"),
          fc.integer({ min: 0, max: 20 })
        )
        .map(([winner, moves]) => mate(winner, moves))
    );
    fc.assert(
      fc.property(
        fc.array(scoreArb, { minLength: 5, maxLength: 5 }),
        (scores) => {
          const report = buildGameAnalysis(
            FOOLS_MATE,
            scores.map((score) => ({ score }))
          );
          if (!report) return false;
          for (const move of report.moves) {
            expect(move.winLoss).toBeGreaterThanOrEqual(0);
            expect(move.accuracy).toBeGreaterThanOrEqual(0);
            expect(move.accuracy).toBeLessThanOrEqual(100);
            expect(move.quality).toBe(classifyWinLoss(move.winLoss));
          }
          const flagged = report.moves.filter(
            (m) => m.quality !== "good"
          ).length;
          const counted =
            report.white.inaccuracies +
            report.white.mistakes +
            report.white.blunders +
            report.black.inaccuracies +
            report.black.mistakes +
            report.black.blunders;
          return flagged === counted;
        }
      )
    );
  });
});
