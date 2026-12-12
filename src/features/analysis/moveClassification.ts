import type { Color } from "../../domain/chess/types";
import type { EvaluationScore } from "../engine/evaluationScore";

/**
 * Win-chance drop (in percentage points, from the mover's side) at which a
 * move is marked. These are the lichess thresholds of 0.1 / 0.2 / 0.3 on its
 * -1..1 winning-chances scale, expressed on a 0..100 scale.
 */
export const INACCURACY_THRESHOLD = 5;
export const MISTAKE_THRESHOLD = 10;
export const BLUNDER_THRESHOLD = 15;

export type MoveQuality = "good" | "inaccuracy" | "mistake" | "blunder";

export const MOVE_QUALITY_SYMBOL: Readonly<Record<MoveQuality, string>> = {
  good: "",
  inaccuracy: "?!",
  mistake: "?",
  blunder: "??",
};

/** Evaluation of one position in the game, from White's side. */
export interface PositionAnalysis {
  readonly score: EvaluationScore;
  /** Engine's best move from this position (UCI), absent for game-over positions. */
  readonly bestMoveUci?: string | undefined;
  /** Engine's best move in SAN, when it could be read. */
  readonly bestMoveSan?: string | undefined;
}

export interface MoveAnalysis {
  /** Index into the game's move history (ply - 1). */
  readonly plyIndex: number;
  readonly color: Color;
  readonly san: string;
  /** Mover's winning chances before and after the move, 0..100. */
  readonly winBefore: number;
  readonly winAfter: number;
  /** Winning chances lost by the move, never negative. */
  readonly winLoss: number;
  /** Move accuracy, 0..100. */
  readonly accuracy: number;
  readonly quality: MoveQuality;
  /** Engine's preferred move in SAN, shown when the played move was marked. */
  readonly bestMoveSan?: string | undefined;
  /** Evaluation of the position after the move, from White's side. */
  readonly scoreAfter?: EvaluationScore | undefined;
}

export interface SideSummary {
  /** Mean move accuracy (0..100, one decimal), or null with no moves. */
  readonly accuracy: number | null;
  readonly moves: number;
  readonly inaccuracies: number;
  readonly mistakes: number;
  readonly blunders: number;
}

export interface GameAnalysisReport {
  readonly moves: readonly MoveAnalysis[];
  readonly white: SideSummary;
  readonly black: SideSummary;
}

/** White's winning chances (0..100) for a score from White's side. */
export function whiteWinPercent(score: EvaluationScore): number {
  if (score.kind === "mate") {
    return score.winner === "w" ? 100 : 0;
  }
  // lichess: 50 + 50 * (2 / (1 + exp(-0.00368208 * cp)) - 1)
  const chances = 2 / (1 + Math.exp(-0.00368208 * score.value)) - 1;
  return 50 + 50 * chances;
}

/** Mover's winning chances for a score from White's side. */
export function winPercentFor(score: EvaluationScore, color: Color): number {
  const white = whiteWinPercent(score);
  return color === "w" ? white : 100 - white;
}

/** lichess move accuracy from the win-chance drop, clamped to 0..100. */
export function moveAccuracy(winLoss: number): number {
  const raw = 103.1668 * Math.exp(-0.04354 * Math.max(0, winLoss)) - 3.1669;
  return Math.min(100, Math.max(0, raw));
}

export function classifyWinLoss(winLoss: number): MoveQuality {
  if (winLoss >= BLUNDER_THRESHOLD) return "blunder";
  if (winLoss >= MISTAKE_THRESHOLD) return "mistake";
  if (winLoss >= INACCURACY_THRESHOLD) return "inaccuracy";
  return "good";
}

interface PlayedMove {
  readonly san: string;
  readonly lan: string;
  readonly beforeFen: string;
}

function colorToMove(fen: string): Color {
  return fen.trim().split(/\s+/)[1] === "b" ? "b" : "w";
}

/**
 * Builds the report from the played moves and an evaluation of every
 * position: `positions[0]` before the first move, `positions[i + 1]` after
 * move `i`. Returns null when the counts do not line up.
 */
export function buildGameAnalysis(
  moves: readonly PlayedMove[],
  positions: readonly PositionAnalysis[]
): GameAnalysisReport | null {
  if (positions.length !== moves.length + 1) {
    return null;
  }

  const analysed: MoveAnalysis[] = moves.map((move, index) => {
    const before = positions[index] as PositionAnalysis;
    const after = positions[index + 1] as PositionAnalysis;
    const color = colorToMove(move.beforeFen);
    const winBefore = winPercentFor(before.score, color);
    const winAfter = winPercentFor(after.score, color);
    const playedBest =
      before.bestMoveUci !== undefined &&
      before.bestMoveUci.toLowerCase() === move.lan.toLowerCase();
    // The engine's own move is never marked, even if a deeper look at the
    // next position scores it lower.
    const winLoss = playedBest ? 0 : Math.max(0, winBefore - winAfter);
    const quality = classifyWinLoss(winLoss);
    return {
      plyIndex: index,
      color,
      san: move.san,
      winBefore,
      winAfter,
      winLoss,
      accuracy: moveAccuracy(winLoss),
      quality,
      scoreAfter: after.score,
      ...(quality !== "good" && before.bestMoveSan
        ? { bestMoveSan: before.bestMoveSan }
        : {}),
    };
  });

  return {
    moves: analysed,
    white: summarize(analysed, "w"),
    black: summarize(analysed, "b"),
  };
}

function summarize(moves: readonly MoveAnalysis[], color: Color): SideSummary {
  const own = moves.filter((move) => move.color === color);
  const total = own.reduce((sum, move) => sum + move.accuracy, 0);
  return {
    accuracy:
      own.length > 0 ? Math.round((total / own.length) * 10) / 10 : null,
    moves: own.length,
    inaccuracies: own.filter((move) => move.quality === "inaccuracy").length,
    mistakes: own.filter((move) => move.quality === "mistake").length,
    blunders: own.filter((move) => move.quality === "blunder").length,
  };
}
