import { useCallback } from "react";

export interface MoveNavigationOptions {
  readonly totalMoves: number;
  /** Ply under review; `undefined` is the live position, `-1` the start. */
  readonly activePlyIndex?: number | undefined;
  readonly onSelectMove?: ((plyIndex: number) => void) | undefined;
  readonly onJumpToLive?: (() => void) | undefined;
  /** Id of the side-line move shown on the board, if any. */
  readonly activeSideLine?: string | undefined;
  readonly onSideLineStep?: ((direction: -1 | 1) => void) | undefined;
  readonly canStepSideLineForward?: boolean | undefined;
}

export interface MoveNavigation {
  readonly currentPly: number;
  readonly canNavigate: boolean;
  readonly canStepBack: boolean;
  readonly canStepForward: boolean;
  readonly canGoToStart: boolean;
  readonly canGoLive: boolean;
  readonly goToPly: (targetPly: number) => void;
  readonly stepBack: () => void;
  readonly stepForward: () => void;
}

/** Stepping through a game, shared by the move list and the phone's strip. */
export function useMoveNavigation({
  totalMoves,
  activePlyIndex,
  onSelectMove,
  onJumpToLive,
  activeSideLine,
  onSideLineStep,
  canStepSideLineForward = false,
}: MoveNavigationOptions): MoveNavigation {
  const currentPly = activePlyIndex ?? (totalMoves > 0 ? totalMoves - 1 : -1);
  const canNavigate = Boolean(onSelectMove) && totalMoves > 0;
  const canGoBack = canNavigate && currentPly > -1;
  const canGoForward = canNavigate && activePlyIndex !== undefined;
  // While a side line is shown, Previous and Next step through it.
  const inSideLine =
    activeSideLine !== undefined && onSideLineStep !== undefined;

  const goToPly = useCallback(
    (targetPly: number) => {
      if (!onSelectMove || totalMoves === 0) return;
      if (targetPly >= totalMoves - 1) {
        if (onJumpToLive) {
          onJumpToLive();
        } else {
          onSelectMove(totalMoves - 1);
        }
        return;
      }
      onSelectMove(Math.max(targetPly, -1));
    },
    [onSelectMove, onJumpToLive, totalMoves]
  );

  return {
    currentPly,
    canNavigate,
    canStepBack: inSideLine ? canNavigate : canGoBack,
    canStepForward: inSideLine
      ? canNavigate && canStepSideLineForward
      : canGoForward,
    canGoToStart: canGoBack || (inSideLine && canNavigate),
    canGoLive: canGoForward || (inSideLine && canNavigate),
    goToPly,
    stepBack: () => {
      if (inSideLine) onSideLineStep(-1);
      else goToPly(currentPly - 1);
    },
    stepForward: () => {
      if (inSideLine) onSideLineStep(1);
      else goToPly(currentPly + 1);
    },
  };
}
