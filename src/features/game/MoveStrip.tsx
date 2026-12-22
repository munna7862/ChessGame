import React, { useEffect, useRef } from "react";
import type { Move } from "../../domain/chess/types";
import { scrollRowIntoContainer } from "./scrollRowIntoContainer";
import { useMoveNavigation } from "./useMoveNavigation";
import "./MoveStrip.css";

export interface MoveStripProps {
  readonly moveHistory: readonly Move[];
  readonly activePlyIndex?: number | undefined;
  readonly onSelectMove: (plyIndex: number) => void;
  readonly onJumpToLive: () => void;
  readonly activeSideLine?: string | undefined;
  readonly onSideLineStep?: ((direction: -1 | 1) => void) | undefined;
  readonly canStepSideLineForward?: boolean | undefined;
  /** Goes to the full move list, with its comments, opening and analysis. */
  readonly onShowAll: () => void;
  readonly showAllButtonRef?: React.Ref<HTMLButtonElement> | undefined;
  readonly reducedMotion?: boolean | undefined;
}

/**
 * The phone's move list (P14-S02): the moves as running text between a step
 * back and a step forward. It shows one line on a short phone and as many as
 * fit on a tall one.
 */
export const MoveStrip: React.FC<MoveStripProps> = ({
  moveHistory,
  activePlyIndex,
  onSelectMove,
  onJumpToLive,
  activeSideLine,
  onSideLineStep,
  canStepSideLineForward,
  onShowAll,
  showAllButtonRef,
  reducedMotion = false,
}) => {
  const listRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLButtonElement>(null);
  const nav = useMoveNavigation({
    totalMoves: moveHistory.length,
    activePlyIndex,
    onSelectMove,
    onJumpToLive,
    activeSideLine,
    onSideLineStep,
    canStepSideLineForward,
  });

  // A side line's path starts with the ply that it replaces. That move stays
  // marked, without being called the one shown.
  const shownPly =
    activeSideLine === undefined
      ? nav.currentPly
      : Number.parseInt(activeSideLine.slice(1), 10);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const showActive = (behavior: ScrollBehavior) => {
      if (activeRef.current) {
        scrollRowIntoContainer(list, activeRef.current, behavior);
      } else {
        list.scrollTop = 0;
      }
    };
    showActive(reducedMotion ? "auto" : "smooth");
    // Turning the phone, or a bar that comes or goes, changes the strip.
    if (typeof ResizeObserver === "undefined") return;
    let isFirstReport = true;
    const observer = new ResizeObserver(() => {
      // The first report only says that observing began.
      if (!isFirstReport) showActive("auto");
      isFirstReport = false;
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, [moveHistory.length, shownPly, reducedMotion]);

  return (
    <section className="move-strip" data-testid="move-strip" aria-label="Moves">
      <button
        type="button"
        className="move-strip__step"
        data-testid="strip-btn-prev"
        aria-label="Previous move"
        disabled={!nav.canStepBack}
        onClick={nav.stepBack}
      >
        ‹
      </button>
      <div
        ref={listRef}
        className="move-strip__moves"
        data-testid="move-strip-moves"
      >
        {moveHistory.length === 0 ? (
          <span className="move-strip__empty">No moves yet</span>
        ) : (
          moveHistory.map((move, ply) => {
            const isMarked = ply === shownPly;
            const isActive = isMarked && activeSideLine === undefined;
            const button = (
              <button
                key={ply}
                ref={isMarked ? activeRef : undefined}
                type="button"
                className={`move-strip__move${
                  isActive ? " move-strip__move--active" : ""
                }${isMarked && !isActive ? " move-strip__move--branch" : ""}`}
                data-testid={`strip-move-${ply}`}
                aria-current={isActive ? "step" : undefined}
                aria-label={`Move ${Math.floor(ply / 2) + 1}, ${
                  ply % 2 === 0 ? "White" : "Black"
                }, ${move.san}`}
                onClick={() => nav.goToPly(ply)}
              >
                {move.san}
              </button>
            );
            if (ply % 2 !== 0) return button;
            // The number stays with White's move when the line breaks.
            return (
              <span key={ply} className="move-strip__numbered">
                <span className="move-strip__number" aria-hidden="true">
                  {ply / 2 + 1}.
                </span>
                {button}
              </span>
            );
          })
        )}
      </div>
      <button
        type="button"
        className="move-strip__step"
        data-testid="strip-btn-next"
        aria-label="Next move"
        disabled={!nav.canStepForward}
        onClick={nav.stepForward}
      >
        ›
      </button>
      <button
        type="button"
        ref={showAllButtonRef}
        className="move-strip__step move-strip__all"
        data-testid="strip-btn-all"
        aria-label="All moves and analysis"
        onClick={onShowAll}
      >
        ≡
      </button>
    </section>
  );
};
