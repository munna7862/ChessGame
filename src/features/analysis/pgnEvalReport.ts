import type { Move } from "../../domain/chess/types";
import {
  pgnCommentEval,
  type PgnEval,
} from "../../domain/chess/pgnCommentCommands";
import type { EvaluationScore } from "../engine/evaluationScore";
import { getTerminalScore } from "../engine/usePositionEvaluation";
import {
  buildGameAnalysis,
  type GameAnalysisReport,
  type MoveQuality,
  type PositionAnalysis,
} from "./moveClassification";

/** The part of a move-tree node the report reads. */
export interface PgnEvalMove {
  readonly san: string;
  readonly comment?: string | undefined;
}

function toScore(value: PgnEval): EvaluationScore {
  if (value.kind === "cp") {
    return { kind: "cp", value: value.centipawns };
  }
  return {
    kind: "mate",
    winner: value.moves > 0 ? "w" : "b",
    moves: Math.abs(value.moves),
  };
}

/**
 * Builds the game review from the `[%eval]` commands of an imported PGN, so
 * no engine run is needed. Every move of `moveHistory` must match the tree's
 * main line and carry an evaluation; a move that ends the game may go without
 * one, as its result is known, and that known result wins over any evaluation
 * written on it. The PGN has no evaluation before the first
 * move, so the first move is judged against its own. Returns null when any
 * evaluation is missing.
 */
export function pgnEvalReport(
  moveHistory: readonly Move[],
  mainLine: readonly PgnEvalMove[]
): GameAnalysisReport | null {
  if (moveHistory.length === 0 || mainLine.length < moveHistory.length) {
    return null;
  }
  const after: PositionAnalysis[] = [];
  for (let i = 0; i < moveHistory.length; i += 1) {
    const move = moveHistory[i]!;
    const node = mainLine[i]!;
    if (node.san !== move.san) return null;
    // A finished position is known for certain, so it wins over a comment
    // that says otherwise; the comment itself is left untouched.
    const written = pgnCommentEval(node.comment);
    const score =
      getTerminalScore(move.afterFen) ?? (written ? toScore(written) : null);
    if (score === null) return null;
    after.push({ score });
  }
  return buildGameAnalysis(moveHistory, [after[0]!, ...after]);
}

/**
 * The evaluation after each move of a report, ready to write as `[%eval]`.
 * Undefined for a move whose score is missing or is a mate already given.
 */
export function reportPgnEvals(
  report: GameAnalysisReport
): (PgnEval | undefined)[] {
  return report.moves.map((move) => {
    const score = move.scoreAfter;
    if (score === undefined) return undefined;
    if (score.kind === "cp") {
      return { kind: "cp", centipawns: score.value };
    }
    if (score.moves === 0) return undefined;
    return {
      kind: "mate",
      moves: score.winner === "w" ? score.moves : -score.moves,
    };
  });
}

/** The NAG each review mark is written as: `$6` ?!, `$2` ?, `$4` ??. */
export const REVIEW_MARK_NAGS: Readonly<
  Record<Exclude<MoveQuality, "good">, number>
> = {
  inaccuracy: 6,
  mistake: 2,
  blunder: 4,
};

/** The NAG of each move's review mark, ready to write; undefined for a good move. */
export function reportPgnMarks(
  report: GameAnalysisReport
): (number | undefined)[] {
  return report.moves.map((move) =>
    move.quality === "good" ? undefined : REVIEW_MARK_NAGS[move.quality]
  );
}
