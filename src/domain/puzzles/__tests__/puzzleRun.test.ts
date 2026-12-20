import { describe, it, expect } from "vitest";
import {
  afterAutoMove,
  afterTakeBack,
  isRightMove,
  judgeUserMove,
  nextLineMove,
  puzzleRunMessage,
  runOutcome,
  showSolution,
  startPuzzleRun,
  takeHint,
  type PuzzleRun,
} from "../puzzleRun";
import type { Puzzle } from "../puzzleSchema";
import {
  FIXTURE_A,
  FIXTURE_B,
  FIXTURE_C,
  FIXTURE_D,
  playLine,
} from "./puzzleFixtures";

/**
 * Phase 13 · Sprint 34, TC-P13S34-02 and -03: judging and outcome.
 * Reference: docs/testing/test_cases_catalog_P13_S34.md
 */

/** Judges a move with its real checkmate flag, from the run's position. */
function judge(run: PuzzleRun, uci: string) {
  const played = run.puzzle.moves.slice(0, run.ply);
  const { isCheckmate } = playLine(run.puzzle.fen, [...played, uci]);
  return judgeUserMove(run, uci, isCheckmate);
}

/** A run at the user's first move. */
function atUserMove(puzzle: Puzzle): PuzzleRun {
  const run = afterAutoMove(startPuzzleRun(puzzle));
  expect(run.phase).toBe("user");
  expect(run.ply).toBe(1);
  return run;
}

describe("Judging (TC-P13S34-02)", () => {
  it("fixture B: the opponent moves first, a wrong move is taken back, and the line goes on to its end", () => {
    const start = startPuzzleRun(FIXTURE_B);
    expect(start.phase).toBe("opponent");
    expect(nextLineMove(start)).toBe("b7b6");

    let run = atUserMove(FIXTURE_B);
    const wrong = judge(run, "e2e7");
    expect(wrong.verdict).toBe("wrong");
    expect(wrong.run.phase).toBe("takeBack");
    expect(wrong.run.ply).toBe(1);
    run = afterTakeBack(wrong.run);
    expect(run.phase).toBe("user");

    const right = judge(run, "e2e8");
    expect(right.verdict).toBe("right");
    expect(right.run.phase).toBe("opponent");
    expect(nextLineMove(right.run)).toBe("a8e8");
    run = afterAutoMove(right.run);
    expect(run.phase).toBe("user");

    const last = judge(run, "e1e8");
    expect(last.verdict).toBe("right");
    expect(last.run.phase).toBe("complete");
    expect(nextLineMove(last.run)).toBeNull();
  });

  it("fixture A: the expected mate and the other mate both complete the puzzle", () => {
    const run = atUserMove(FIXTURE_A);
    const expected = judge(run, "e1e8");
    expect(expected.verdict).toBe("right");
    expect(expected.run.phase).toBe("complete");

    expect(playLine(FIXTURE_A.fen, ["a6a5", "d1d8"]).isCheckmate).toBe(true);
    const other = judge(run, "d1d8");
    expect(other.verdict).toBe("right");
    expect(other.run.phase).toBe("complete");
  });

  it("a checkmate before the line's end completes the puzzle, solved", () => {
    const longer: Puzzle = {
      ...FIXTURE_A,
      id: "fixA4",
      moves: ["a6a5", "e1e7", "a5a4", "e7e8"],
    };
    expect(playLine(longer.fen, longer.moves).isCheckmate).toBe(true);
    const mate = judge(atUserMove(longer), "d1d8");
    expect(mate.verdict).toBe("right");
    expect(mate.run.ply).toBe(2);
    expect(mate.run.phase).toBe("complete");
    expect(runOutcome(mate.run)).toBe("solved");
  });

  it("fixture C: the promotion piece counts", () => {
    const run = atUserMove(FIXTURE_C);
    const queen = judge(run, "e7e8q");
    expect(queen.verdict).toBe("right");
    expect(queen.run.phase).toBe("complete");
    expect(judge(run, "e7e8r").verdict).toBe("wrong");
  });

  it("fixture D: a move that stalemates is wrong, the mate is right", () => {
    const run = atUserMove(FIXTURE_D);
    expect(playLine(FIXTURE_D.fen, ["g8h8", "e1e6"]).isStalemate).toBe(true);
    const stalemate = judge(run, "e1e6");
    expect(stalemate.verdict).toBe("wrong");
    expect(stalemate.run.phase).toBe("takeBack");
    expect(judge(run, "e1e8").verdict).toBe("right");
  });

  it("isRightMove: the expected move, case aside, or any checkmate", () => {
    expect(isRightMove("e7e8q", "e7e8q", false)).toBe(true);
    expect(isRightMove("e7e8q", "E7E8Q", false)).toBe(true);
    expect(isRightMove("e7e8q", "e7e8r", false)).toBe(false);
    expect(isRightMove("e1e8", "d1d8", true)).toBe(true);
  });

  it("does not judge a move when it is not the user's turn", () => {
    const start = startPuzzleRun(FIXTURE_B);
    const judged = judgeUserMove(start, "e2e8", false);
    expect(judged.verdict).toBe("wrong");
    expect(judged.run).toBe(start);
  });
});

describe("Outcome (TC-P13S34-03)", () => {
  it("a clean run is undecided until it completes, then solved", () => {
    let run = atUserMove(FIXTURE_B);
    expect(runOutcome(run)).toBeNull();
    run = afterAutoMove(judge(run, "e2e8").run);
    expect(runOutcome(run)).toBeNull();
    run = judge(run, "e1e8").run;
    expect(runOutcome(run)).toBe("solved");
    expect(puzzleRunMessage(run, "White")).toBe("Solved!");
  });

  it("a wrong move makes it failed at once, and finishing does not change that", () => {
    let run = judge(atUserMove(FIXTURE_B), "e2e7").run;
    expect(runOutcome(run)).toBe("failed");
    expect(puzzleRunMessage(run, "White")).toBe("Not the move. Try again.");
    run = afterTakeBack(run);
    run = afterAutoMove(judge(run, "e2e8").run);
    run = judge(run, "e1e8").run;
    expect(run.phase).toBe("complete");
    expect(runOutcome(run)).toBe("failed");
    expect(puzzleRunMessage(run, "White")).toBe("Completed with help");
  });

  it("a hint shows the piece to move and makes it failed at once", () => {
    const run = takeHint(atUserMove(FIXTURE_B));
    expect(run.hintSquare).toBe("e2");
    expect(runOutcome(run)).toBe("failed");
    const moved = judge(run, "e2e8").run;
    expect(moved.hintSquare).toBeNull();
    expect(runOutcome(moved)).toBe("failed");
  });

  it("Show solution plays the rest of the line and ends as shown, failed", () => {
    let run = showSolution(atUserMove(FIXTURE_B));
    expect(runOutcome(run)).toBe("failed");
    expect(run.phase).toBe("solution");
    const played: string[] = [];
    while (run.phase === "solution") {
      const move = nextLineMove(run);
      if (move === null) throw new Error("line ended early");
      played.push(move);
      run = afterAutoMove(run);
    }
    expect(played).toEqual(["e2e8", "a8e8", "e1e8"]);
    expect(run.phase).toBe("complete");
    expect(puzzleRunMessage(run, "White")).toBe("Solution shown");
  });

  it("Hint and Show solution do nothing while the app is to move", () => {
    const start = startPuzzleRun(FIXTURE_B);
    expect(takeHint(start)).toBe(start);
    expect(showSolution(start)).toBe(start);
  });

  it("the bar's messages", () => {
    const start = startPuzzleRun(FIXTURE_B);
    expect(puzzleRunMessage(start, "White")).toBe(
      "Find the best move for White"
    );
    const correct = judge(atUserMove(FIXTURE_B), "e2e8").run;
    expect(puzzleRunMessage(correct, "White")).toBe("Correct, keep going");
    const replay = judge(
      afterAutoMove(startPuzzleRun(FIXTURE_A, { isReplay: true })),
      "e1e8"
    ).run;
    expect(puzzleRunMessage(replay, "White")).toBe(
      "Solved! (replay, not counted)"
    );
  });
});
