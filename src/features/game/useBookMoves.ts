import { useEffect, useMemo, useState } from "react";
import {
  bookMovesForFen,
  loadEcoTable,
  type BookMove,
  type EcoTable,
} from "../../domain/openings";

export interface UseBookMovesOptions {
  /** FEN of the position shown on the board. */
  readonly fen: string;
  /** False hides the list (for example in a Chess960 game). */
  readonly enabled?: boolean | undefined;
  /** Overridable for tests. */
  readonly loadTable?: (() => Promise<EcoTable>) | undefined;
}

const NO_MOVES: readonly BookMove[] = Object.freeze([]);

/**
 * Lists the book moves from the displayed position. The ECO table is shared
 * with the opening label and loads lazily; until it loads, or if it fails,
 * the list is empty.
 */
export function useBookMoves({
  fen,
  enabled = true,
  loadTable = loadEcoTable,
}: UseBookMovesOptions): readonly BookMove[] {
  const [table, setTable] = useState<EcoTable | null>(null);

  useEffect(() => {
    if (!enabled) return undefined;
    let active = true;
    loadTable().then(
      (loaded) => {
        if (active) setTable(loaded);
      },
      () => {
        if (active) setTable(null);
      }
    );
    return () => {
      active = false;
    };
  }, [enabled, loadTable]);

  return useMemo(
    () => (enabled && table ? bookMovesForFen(table, fen) : NO_MOVES),
    [enabled, table, fen]
  );
}
