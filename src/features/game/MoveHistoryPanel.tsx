import React, { useCallback, useEffect, useRef } from "react";
import type { Move } from "../../domain/chess/types";
import type { PieceSet } from "../../domain/persistence/schema";
import type { CapturedPieces, PlayerConfig } from "./types";
import {
  groupMovesIntoPairs,
  calculateMaterialAdvantage,
} from "./moveHistoryUtils";
import { CapturedPiecesView } from "./CapturedPiecesView";
import {
  FirstPlyIcon,
  LastPlyIcon,
  NextPlyIcon,
  PrevPlyIcon,
} from "../../components/icons/AppIcons";
import "./MoveHistoryPanel.css";

export interface MoveHistoryPanelProps {
  readonly moveHistory: readonly Move[];
  readonly capturedPieces?: CapturedPieces | undefined;
  readonly pieceSet?: PieceSet | undefined;
  readonly players?:
    | {
        readonly w: PlayerConfig;
        readonly b: PlayerConfig;
      }
    | undefined;
  readonly activePlyIndex?: number | null | undefined;
  readonly isReviewingHistory?: boolean | undefined;
  readonly onSelectMove?: ((plyIndex: number) => void) | undefined;
  readonly onJumpToLive?: (() => void) | undefined;
  readonly className?: string | undefined;
}

export const MoveHistoryPanel: React.FC<MoveHistoryPanelProps> = ({
  moveHistory,
  capturedPieces,
  pieceSet = "standard",
  players,
  activePlyIndex,
  isReviewingHistory = false,
  onSelectMove,
  onJumpToLive,
  className = "",
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const activeRowRef = useRef<HTMLDivElement>(null);

  const movePairs = groupMovesIntoPairs(moveHistory);
  const totalMoves = moveHistory.length;
  const currentPly =
    activePlyIndex !== undefined && activePlyIndex !== null
      ? activePlyIndex
      : totalMoves > 0
        ? totalMoves - 1
        : -1;
  const isAtStart = totalMoves === 0 || currentPly <= -1;
  const isAtLive = totalMoves === 0 || currentPly >= totalMoves - 1;

  const materialBalance = capturedPieces
    ? calculateMaterialAdvantage(capturedPieces)
    : null;

  const handleJumpLive = useCallback(() => {
    if (onJumpToLive) {
      onJumpToLive();
    } else if (totalMoves > 0) {
      onSelectMove?.(totalMoves - 1);
    }
  }, [onJumpToLive, onSelectMove, totalMoves]);

  const handlePanelKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      if (totalMoves === 0) return;

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        e.stopPropagation();
        if (currentPly > -1) {
          onSelectMove?.(currentPly - 1);
        }
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        e.stopPropagation();
        if (currentPly < totalMoves - 1) {
          onSelectMove?.(currentPly + 1);
        }
      } else if (e.key === "Home") {
        e.preventDefault();
        e.stopPropagation();
        if (currentPly > -1) {
          onSelectMove?.(-1);
        }
      } else if (e.key === "End") {
        e.preventDefault();
        e.stopPropagation();
        if (currentPly < totalMoves - 1) {
          handleJumpLive();
        }
      }
    },
    [totalMoves, currentPly, onSelectMove, handleJumpLive]
  );

  // Auto-scroll to the active move row (or top when inspecting start position)
  useEffect(() => {
    if (currentPly < 0) {
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
      return;
    }

    if (
      activeRowRef.current &&
      typeof activeRowRef.current.scrollIntoView === "function"
    ) {
      activeRowRef.current.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    } else if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop =
        scrollContainerRef.current.scrollHeight;
    }
  }, [totalMoves, currentPly]);

  const whiteName = players?.w.name ?? "White";
  const blackName = players?.b.name ?? "Black";

  return (
    <section
      className={`move-history-panel ${className}`}
      data-testid="move-history-panel"
      role="region"
      aria-label="Move history and game review"
      onKeyDown={handlePanelKeyDown}
    >
      <div className="move-history-panel__header">
        <div className="move-history-panel__title-row">
          <h2 className="move-history-panel__title">Move History</h2>
          <div className="move-history-panel__header-actions">
            <div
              className="move-history-panel__transport"
              data-testid="move-history-transport"
              role="toolbar"
              aria-label="Move history playback controls"
            >
              <button
                type="button"
                className="move-history-panel__transport-btn"
                data-testid="btn-history-start"
                aria-label="Jump to start position"
                title="Start position (Home)"
                disabled={isAtStart}
                onClick={() => onSelectMove?.(-1)}
              >
                <FirstPlyIcon size={14} />
              </button>
              <button
                type="button"
                className="move-history-panel__transport-btn"
                data-testid="btn-history-prev"
                aria-label="Previous move"
                title="Previous move (Left Arrow)"
                disabled={isAtStart}
                onClick={() => onSelectMove?.(Math.max(-1, currentPly - 1))}
              >
                <PrevPlyIcon size={14} />
              </button>
              <button
                type="button"
                className="move-history-panel__transport-btn"
                data-testid="btn-history-next"
                aria-label="Next move"
                title="Next move (Right Arrow)"
                disabled={isAtLive}
                onClick={() =>
                  onSelectMove?.(Math.min(totalMoves - 1, currentPly + 1))
                }
              >
                <NextPlyIcon size={14} />
              </button>
              <button
                type="button"
                className="move-history-panel__transport-btn"
                data-testid="btn-history-live"
                aria-label="Jump to live position"
                title="Live position (End)"
                disabled={isAtLive}
                onClick={handleJumpLive}
              >
                <LastPlyIcon size={14} />
              </button>
            </div>
            <span
              className="move-history-panel__count-badge"
              data-testid="move-count-badge"
            >
              {totalMoves} {totalMoves === 1 ? "ply" : "plies"}
            </span>
          </div>
        </div>

        {isReviewingHistory && (
          <div
            className="move-history-panel__review-banner"
            data-testid="history-review-banner"
            role="status"
          >
            <span className="move-history-panel__review-label">
              {currentPly < 0
                ? "Reviewing start position"
                : `Reviewing ply ${currentPly + 1} of ${totalMoves}`}
            </span>
            <button
              type="button"
              className="move-history-panel__jump-live-btn"
              data-testid="btn-jump-to-live"
              onClick={handleJumpLive}
            >
              Jump to Live
            </button>
          </div>
        )}

        {capturedPieces && (
          <div
            className="move-history-panel__captures-summary"
            data-testid="captures-summary"
          >
            <div className="move-history-panel__capture-row">
              <span className="move-history-panel__player-label">
                {whiteName}:
              </span>
              <CapturedPiecesView
                capturedPieces={capturedPieces.white}
                capturingColor="w"
                pieceSet={pieceSet}
                materialAdvantage={
                  materialBalance?.leader === "w"
                    ? materialBalance.diff
                    : undefined
                }
                testId="history-captured-w"
              />
            </div>
            <div className="move-history-panel__capture-row">
              <span className="move-history-panel__player-label">
                {blackName}:
              </span>
              <CapturedPiecesView
                capturedPieces={capturedPieces.black}
                capturingColor="b"
                pieceSet={pieceSet}
                materialAdvantage={
                  materialBalance?.leader === "b"
                    ? materialBalance.diff
                    : undefined
                }
                testId="history-captured-b"
              />
            </div>
          </div>
        )}
      </div>

      <div
        ref={scrollContainerRef}
        className="move-history-panel__scroll-area"
        data-testid="move-history-scroll-area"
        tabIndex={0}
        role="region"
        aria-label="Move record list"
      >
        {movePairs.length === 0 ? (
          <div
            className="move-history-panel__empty"
            data-testid="move-history-empty"
          >
            No moves played yet.
          </div>
        ) : (
          <div className="move-history-panel__table" role="table">
            <div className="move-history-panel__table-header" role="row">
              <span
                className="move-history-panel__col-header move-history-panel__col-header--num"
                role="columnheader"
              >
                #
              </span>
              <span
                className="move-history-panel__col-header"
                role="columnheader"
              >
                White
              </span>
              <span
                className="move-history-panel__col-header"
                role="columnheader"
              >
                Black
              </span>
            </div>

            <div className="move-history-panel__table-body" role="rowgroup">
              {movePairs.map((pair) => {
                const isWhiteActive = currentPly === pair.whitePlyIndex;
                const isBlackActive =
                  pair.blackPlyIndex !== undefined &&
                  currentPly === pair.blackPlyIndex;
                const isRowActive = isWhiteActive || isBlackActive;

                return (
                  <div
                    key={`move-pair-${pair.moveNumber}`}
                    ref={isRowActive ? activeRowRef : undefined}
                    className={`move-row ${isRowActive ? "move-row--active" : ""}`}
                    data-testid={`move-row-${pair.moveNumber}`}
                    role="row"
                  >
                    <span className="move-row__num" role="cell">
                      {pair.moveNumber}.
                    </span>

                    <button
                      type="button"
                      className={`move-cell ${
                        isWhiteActive ? "move-cell--active" : ""
                      }`}
                      data-testid={`move-cell-${pair.whitePlyIndex}`}
                      data-ply={pair.whitePlyIndex}
                      data-active={isWhiteActive}
                      onClick={() => onSelectMove?.(pair.whitePlyIndex)}
                      aria-label={`Move ${pair.moveNumber}, White, ${pair.white.san}`}
                    >
                      {pair.white.san}
                    </button>

                    {pair.black ? (
                      <button
                        type="button"
                        className={`move-cell ${
                          isBlackActive ? "move-cell--active" : ""
                        }`}
                        data-testid={`move-cell-${pair.blackPlyIndex}`}
                        data-ply={pair.blackPlyIndex}
                        data-active={isBlackActive}
                        onClick={() =>
                          pair.blackPlyIndex !== undefined &&
                          onSelectMove?.(pair.blackPlyIndex)
                        }
                        aria-label={`Move ${pair.moveNumber}, Black, ${pair.black.san}`}
                      >
                        {pair.black.san}
                      </button>
                    ) : (
                      <span
                        className="move-cell move-cell--empty"
                        data-testid={`move-cell-empty-${pair.moveNumber}`}
                        role="cell"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
