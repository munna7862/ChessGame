import type { Square } from "../chess/types";
import type { Puzzle } from "./puzzleSchema";

/**
 * The rules of solving one puzzle, as a pure state machine. The app plays
 * the moves this asks for and reports the user's moves; nothing here touches
 * the board.
 *
 * - `opponent`: the app is about to play the line's next move for the other
 *   side (`moves[ply]`).
 * - `user`: the user is to find `moves[ply]`.
 * - `takeBack`: a wrong move is on the board and the app is about to take it
 *   back.
 * - `solution`: Show solution was pressed; the app plays `moves[ply]` next.
 * - `complete`: the line has been played to its end.
 */
export type PuzzleRunPhase =
  "opponent" | "user" | "takeBack" | "solution" | "complete";

/** What the puzzle bar says while the puzzle runs. */
export type PuzzleFeedback = "task" | "correct" | "wrong";

export type PuzzleOutcome = "solved" | "failed";

export interface PuzzleRun {
  readonly puzzle: Puzzle;
  readonly ply: number;
  readonly phase: PuzzleRunPhase;
  readonly feedback: PuzzleFeedback;
  readonly mistake: boolean;
  readonly hintUsed: boolean;
  readonly solutionShown: boolean;
  readonly hintSquare: Square | null;
  /** The puzzle already has a recorded result, so this run does not count. */
  readonly isReplay: boolean;
}

export function startPuzzleRun(
  puzzle: Puzzle,
  options: { readonly isReplay?: boolean } = {}
): PuzzleRun {
  return {
    puzzle,
    ply: 0,
    phase: "opponent",
    feedback: "task",
    mistake: false,
    hintUsed: false,
    solutionShown: false,
    hintSquare: null,
    isReplay: options.isReplay ?? false,
  };
}

/** The line's next move, in UCI, or null once the line has been played. */
export function nextLineMove(run: PuzzleRun): string | null {
  return run.puzzle.moves[run.ply] ?? null;
}

/** True when the app, not the user, plays the next move. */
export function isAutoMovePending(run: PuzzleRun): boolean {
  return run.phase === "opponent" || run.phase === "solution";
}

/** The app has played the line's next move for the other side or the solution. */
export function afterAutoMove(run: PuzzleRun): PuzzleRun {
  if (!isAutoMovePending(run)) return run;
  const ply = run.ply + 1;
  const phase: PuzzleRunPhase =
    ply >= run.puzzle.moves.length
      ? "complete"
      : run.phase === "solution"
        ? "solution"
        : "user";
  return { ...run, ply, phase, hintSquare: null };
}

/**
 * Whether a move is right: the expected move, promotion piece included, or
 * any move that gives checkmate.
 */
export function isRightMove(
  expectedUci: string,
  playedUci: string,
  givesCheckmate: boolean
): boolean {
  return givesCheckmate || playedUci.toLowerCase() === expectedUci;
}

/** Judges the user's move and moves the run on. */
export function judgeUserMove(
  run: PuzzleRun,
  playedUci: string,
  givesCheckmate: boolean
): { readonly verdict: "right" | "wrong"; readonly run: PuzzleRun } {
  const expected = nextLineMove(run);
  if (run.phase !== "user" || expected === null) {
    return { verdict: "wrong", run };
  }
  if (isRightMove(expected, playedUci, givesCheckmate)) {
    const ply = run.ply + 1;
    const complete = givesCheckmate || ply >= run.puzzle.moves.length;
    return {
      verdict: "right",
      run: {
        ...run,
        ply,
        phase: complete ? "complete" : "opponent",
        feedback: "correct",
        hintSquare: null,
      },
    };
  }
  return {
    verdict: "wrong",
    run: {
      ...run,
      phase: "takeBack",
      feedback: "wrong",
      mistake: true,
      hintSquare: null,
    },
  };
}

/** The wrong move has been taken back; the user tries again. */
export function afterTakeBack(run: PuzzleRun): PuzzleRun {
  return run.phase === "takeBack" ? { ...run, phase: "user" } : run;
}

/** Hint: shows the square of the piece to move. */
export function takeHint(run: PuzzleRun): PuzzleRun {
  const expected = nextLineMove(run);
  if (run.phase !== "user" || expected === null) return run;
  return {
    ...run,
    hintUsed: true,
    hintSquare: expected.slice(0, 2) as Square,
  };
}

/** Show solution: the app plays the rest of the line. */
export function showSolution(run: PuzzleRun): PuzzleRun {
  if (run.phase !== "user") return run;
  return { ...run, solutionShown: true, phase: "solution", hintSquare: null };
}

export function isRunHelped(run: PuzzleRun): boolean {
  return run.mistake || run.hintUsed || run.solutionShown;
}

/**
 * The run's result once it is decided: failed from the first wrong move,
 * hint or shown solution, solved when a clean run completes, otherwise null.
 */
export function runOutcome(run: PuzzleRun): PuzzleOutcome | null {
  if (isRunHelped(run)) return "failed";
  return run.phase === "complete" ? "solved" : null;
}

/** The puzzle bar's message for the run. */
export function puzzleRunMessage(
  run: PuzzleRun,
  solverName: "White" | "Black"
): string {
  if (run.phase === "complete") {
    const replay = run.isReplay ? " (replay, not counted)" : "";
    if (run.solutionShown) return `Solution shown${replay}`;
    if (isRunHelped(run)) return `Completed with help${replay}`;
    return `Solved!${replay}`;
  }
  if (run.solutionShown) return "Showing the solution";
  if (run.feedback === "wrong") return "Not the move. Try again.";
  if (run.feedback === "correct") return "Correct, keep going";
  return `Find the best move for ${solverName}`;
}
