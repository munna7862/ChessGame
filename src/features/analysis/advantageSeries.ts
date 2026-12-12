import type { GameAnalysisReport, MoveQuality } from "./moveClassification";

export interface AdvantagePoint {
  /** Ply after which this point is measured; -1 is the starting position. */
  readonly plyIndex: number;
  /** White's winning chances, 0 to 100. */
  readonly white: number;
}

/**
 * White's winning chances before the first move and after every move,
 * taken from an analysis report. Empty for a report with no moves.
 */
export function advantageSeries(
  report: GameAnalysisReport
): readonly AdvantagePoint[] {
  const [first] = report.moves;
  if (!first) return [];
  const toWhite = (color: "w" | "b", mover: number): number =>
    color === "w" ? mover : 100 - mover;
  return [
    {
      plyIndex: first.plyIndex - 1,
      white: toWhite(first.color, first.winBefore),
    },
    ...report.moves.map((move) => ({
      plyIndex: move.plyIndex,
      white: toWhite(move.color, move.winAfter),
    })),
  ];
}

/** Marked moves by ply, for the move list. Good moves are left out. */
export function moveQualityMarks(
  report: GameAnalysisReport
): ReadonlyMap<number, Exclude<MoveQuality, "good">> {
  const marks = new Map<number, Exclude<MoveQuality, "good">>();
  for (const move of report.moves) {
    if (move.quality !== "good") marks.set(move.plyIndex, move.quality);
  }
  return marks;
}
