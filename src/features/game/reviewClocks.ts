import type { Color, Move } from "../../domain/chess/types";
import { pgnCommentClockMs } from "../../domain/chess/pgnCommentCommands";

/** The part of a move-tree node the clocks read. */
export interface ReviewClockMove {
  readonly san: string;
  readonly comment?: string | undefined;
}

export type ReviewClocks = Readonly<Record<Color, number>>;

/**
 * The time each side had on its clock at `plyIndex` (-1 for the start), from
 * the `[%clk]` commands of an imported game's main line: each side's last
 * clock time at or before that move, or its first one when it has not moved
 * yet. Null when either side has no clock time in the moves played, when a
 * side has moved by then with no time recorded yet, or when the tree does not
 * follow the game.
 */
export function pgnClocksAt(
  mainLine: readonly ReviewClockMove[],
  moveHistory: readonly Move[],
  plyIndex: number
): ReviewClocks | null {
  const first: Partial<Record<Color, number>> = {};
  const at: Partial<Record<Color, number>> = {};
  const shared = Math.min(mainLine.length, moveHistory.length);
  for (let i = 0; i < shared; i += 1) {
    const move = moveHistory[i]!;
    const node = mainLine[i]!;
    if (node.san !== move.san) return null;
    const ms = pgnCommentClockMs(node.comment);
    if (ms === undefined) continue;
    const color = move.piece.color;
    first[color] ??= ms;
    if (i <= plyIndex) at[color] = ms;
  }
  // A side that has already moved by `plyIndex` but has no time recorded yet
  // has no known clock; its first time lies in the future.
  const moved: Partial<Record<Color, boolean>> = {};
  for (let i = 0; i <= plyIndex && i < moveHistory.length; i += 1) {
    moved[moveHistory[i]!.piece.color] = true;
  }
  const w = at.w ?? (moved.w ? undefined : first.w);
  const b = at.b ?? (moved.b ? undefined : first.b);
  return w === undefined || b === undefined ? null : { w, b };
}
