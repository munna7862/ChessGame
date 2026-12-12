import type { Color } from "../../domain/chess/types";

/**
 * Engine evaluation expressed from White's point of view.
 * - `cp`: centipawns, positive means White is better.
 * - `mate`: a forced mate for `winner` in `moves` moves (0 = already mated).
 */
export type EvaluationScore =
  | { readonly kind: "cp"; readonly value: number }
  | { readonly kind: "mate"; readonly winner: Color; readonly moves: number };

export interface RawEngineScore {
  readonly scoreCp?: number | undefined;
  readonly mate?: number | undefined;
}

/** Centipawn magnitude beyond which the bar no longer moves. */
export const EVAL_CP_CLAMP = 1000;
/** Bar fill never reaches the edge for a centipawn score, only for a mate. */
export const EVAL_MIN_CP_PERCENT = 3;
export const EVAL_MAX_CP_PERCENT = 97;
/** Logistic constant used to turn centipawns into a winning chance. */
const CP_SIGMOID_K = 0.00368208;

/**
 * Converts a UCI score (reported from the side to move) into a White-perspective
 * evaluation. Returns null when the engine reported no usable score.
 */
export function normalizeEngineScore(
  raw: RawEngineScore,
  sideToMove: Color
): EvaluationScore | null {
  const opponent: Color = sideToMove === "w" ? "b" : "w";

  if (raw.mate !== undefined && Number.isFinite(raw.mate)) {
    const mate = Math.trunc(raw.mate);
    if (mate > 0) {
      return { kind: "mate", winner: sideToMove, moves: mate };
    }
    return { kind: "mate", winner: opponent, moves: Math.abs(mate) };
  }

  if (raw.scoreCp !== undefined && Number.isFinite(raw.scoreCp)) {
    const cp = Math.round(raw.scoreCp);
    const whiteCp = sideToMove === "w" ? cp : -cp;
    return { kind: "cp", value: whiteCp === 0 ? 0 : whiteCp };
  }

  return null;
}

/**
 * Share of the bar filled by White, from 0 to 100.
 * Centipawns follow a logistic curve and stay within 3–97; mates fill fully.
 */
export function evaluationToWhitePercent(
  score: EvaluationScore | null
): number {
  if (!score) {
    return 50;
  }

  if (score.kind === "mate") {
    return score.winner === "w" ? 100 : 0;
  }

  const clamped = Math.max(
    -EVAL_CP_CLAMP,
    Math.min(EVAL_CP_CLAMP, score.value)
  );
  const winningChance = 2 / (1 + Math.exp(-CP_SIGMOID_K * clamped)) - 1;
  const percent = 50 + 50 * winningChance;
  const bounded = Math.max(
    EVAL_MIN_CP_PERCENT,
    Math.min(EVAL_MAX_CP_PERCENT, percent)
  );
  return Math.round(bounded * 10) / 10;
}

/**
 * Short numeric label: `+1.4`, `-0.8`, `0.0`, `M3` (White mates) or `-M3` (Black mates).
 */
export function formatEvaluation(score: EvaluationScore | null): string {
  if (!score) {
    return "…";
  }

  if (score.kind === "mate") {
    return score.winner === "w" ? `M${score.moves}` : `-M${score.moves}`;
  }

  const pawns = Math.abs(score.value) / 100;
  const text = pawns.toFixed(1);
  if (text === "0.0") {
    return "0.0";
  }
  return score.value > 0 ? `+${text}` : `-${text}`;
}

/**
 * Plain-language description for assistive technology.
 */
export function describeEvaluation(score: EvaluationScore | null): string {
  if (!score) {
    return "Evaluation pending";
  }

  if (score.kind === "mate") {
    const side = score.winner === "w" ? "White" : "Black";
    if (score.moves === 0) {
      return `Evaluation: ${side} has delivered checkmate`;
    }
    return `Evaluation: ${side} mates in ${score.moves}`;
  }

  const label = formatEvaluation(score);
  if (label === "0.0") {
    return "Evaluation: equal position";
  }
  const side = score.value > 0 ? "White" : "Black";
  const pawns = label.replace(/^[+-]/, "");
  return `Evaluation: ${side} is better by ${pawns} pawns`;
}

/**
 * Reads the side to move from a FEN string; defaults to White.
 */
export function sideToMoveFromFen(fen: string): Color {
  return fen.trim().split(/\s+/)[1] === "b" ? "b" : "w";
}
