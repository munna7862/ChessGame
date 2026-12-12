import { useEffect, useMemo, useState } from "react";
import type { Move } from "../../domain/chess/types";
import {
  classifyOpening,
  loadEcoTable,
  type EcoTable,
  type OpeningInfo,
} from "../../domain/openings";

export type OpeningClassificationStatus = "loading" | "ready" | "unavailable";

export interface OpeningClassification {
  readonly status: OpeningClassificationStatus;
  /** Opening of the displayed position, or the last named one before it. */
  readonly opening: OpeningInfo | null;
}

export interface UseOpeningClassificationOptions {
  readonly moveHistory: readonly Move[];
  /**
   * Ply shown on the board. `undefined` means the live position; `-1` means
   * the starting position.
   */
  readonly activePlyIndex?: number | undefined;
  /**
   * Positions after each move up to the displayed one, used in place of
   * `moveHistory` and `activePlyIndex` (for a side line of an imported PGN).
   */
  readonly positionFens?: readonly string[] | undefined;
  /** Overridable for tests. */
  readonly loadTable?: (() => Promise<EcoTable>) | undefined;
}

type TableState =
  | { readonly kind: "loading" }
  | { readonly kind: "ready"; readonly table: EcoTable }
  | { readonly kind: "unavailable" };

/**
 * Names the opening of the displayed position. The ECO table loads lazily on
 * first use; until then, or if it fails to load, no opening is reported.
 */
export function useOpeningClassification({
  moveHistory,
  activePlyIndex,
  positionFens,
  loadTable = loadEcoTable,
}: UseOpeningClassificationOptions): OpeningClassification {
  const [tableState, setTableState] = useState<TableState>({
    kind: "loading",
  });

  useEffect(() => {
    let active = true;
    loadTable().then(
      (table) => {
        if (active) setTableState({ kind: "ready", table });
      },
      () => {
        if (active) setTableState({ kind: "unavailable" });
      }
    );
    return () => {
      active = false;
    };
  }, [loadTable]);

  const lastPly =
    activePlyIndex === undefined ? moveHistory.length - 1 : activePlyIndex;

  const opening = useMemo(() => {
    if (tableState.kind !== "ready") return null;
    if (positionFens !== undefined) {
      return classifyOpening(tableState.table, positionFens)?.opening ?? null;
    }
    if (lastPly < 0) return null;
    const fens = moveHistory
      .slice(0, Math.min(lastPly, moveHistory.length - 1) + 1)
      .map((move) => move.afterFen);
    return classifyOpening(tableState.table, fens)?.opening ?? null;
  }, [tableState, moveHistory, lastPly, positionFens]);

  return {
    status:
      tableState.kind === "ready"
        ? "ready"
        : tableState.kind === "loading"
          ? "loading"
          : "unavailable",
    opening,
  };
}
