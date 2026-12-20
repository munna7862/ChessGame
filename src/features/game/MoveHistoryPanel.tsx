import React, { useCallback, useEffect, useRef } from "react";
import type { Move } from "../../domain/chess/types";
import type { PieceSet } from "../../domain/persistence/schema";
import type { BookMove, OpeningInfo } from "../../domain/openings";
import type { CapturedPieces, PlayerConfig } from "./types";
import {
  groupMovesIntoPairs,
  calculateMaterialAdvantage,
} from "./moveHistoryUtils";
import { CapturedPiecesView } from "./CapturedPiecesView";
import type { CheckedPgnMoveNode } from "../../domain/chess/pgnTree";
import { nagText, type PlyAnnotation } from "./pgnAnnotations";
import {
  pgnCommentClock,
  pgnCommentText,
} from "../../domain/chess/pgnCommentCommands";
import { SideLineView } from "./SideLineView";
import { scrollRowIntoContainer } from "./scrollRowIntoContainer";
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
  /**
   * Ply currently previewed on the board while reviewing history.
   * `undefined` means the live position; `-1` means the starting position.
   */
  readonly activePlyIndex?: number | undefined;
  /** Requests a historical preview of the given ply (-1 = starting position). */
  readonly onSelectMove?: ((plyIndex: number) => void) | undefined;
  /** Returns the board to the live, authoritative position. */
  readonly onJumpToLive?: (() => void) | undefined;
  /** Opening of the displayed position, shown under the title when known. */
  readonly opening?: OpeningInfo | null | undefined;
  /** Moves from the displayed position that lead to a named opening. */
  readonly bookMoves?: readonly BookMove[] | undefined;
  /** Quality marks from a game analysis, by ply; good moves are absent. */
  readonly moveMarks?: ReadonlyMap<number, MoveMark> | undefined;
  /** Comments, NAGs and side lines from an imported PGN, by ply. */
  readonly annotations?: ReadonlyMap<number, PlyAnnotation> | undefined;
  /** Id of the side-line move shown on the board, if any. */
  readonly activeSideLine?: string | undefined;
  /** Shows a side-line move's position on the board. */
  readonly onSelectSideLineMove?:
    | ((path: string, node: CheckedPgnMoveNode, label: string) => void)
    | undefined;
  /**
   * While a side line is shown: steps back (-1) or forward (1) through it,
   * in place of the main-line Previous and Next.
   */
  readonly onSideLineStep?: ((direction: -1 | 1) => void) | undefined;
  /** Whether the shown side line has a next move. */
  readonly canStepSideLineForward?: boolean | undefined;
  readonly className?: string | undefined;
  /** Scroll the list instantly instead of smoothly (reduced motion). */
  readonly reducedMotion?: boolean | undefined;
}

export type MoveMark = "inaccuracy" | "mistake" | "blunder";

const MARK_SYMBOL: Readonly<Record<MoveMark, string>> = {
  inaccuracy: "?!",
  mistake: "?",
  blunder: "??",
};

function renderMark(
  marks: ReadonlyMap<number, MoveMark> | undefined,
  plyIndex: number | undefined
): React.ReactNode {
  const mark = plyIndex === undefined ? undefined : marks?.get(plyIndex);
  if (!mark) return null;
  return (
    <span
      className={`move-cell__mark move-cell__mark--${mark}`}
      data-testid={`move-mark-${plyIndex}`}
      data-quality={mark}
      aria-hidden="true"
    >
      {MARK_SYMBOL[mark]}
    </span>
  );
}

function renderNags(
  annotations: ReadonlyMap<number, PlyAnnotation> | undefined,
  plyIndex: number | undefined
): React.ReactNode {
  const nags =
    plyIndex === undefined ? undefined : annotations?.get(plyIndex)?.nags;
  if (!nags || nags.length === 0) return null;
  return (
    <span
      className="move-cell__nags"
      data-testid={`move-nags-${plyIndex}`}
      aria-hidden="true"
    >
      {nagText(nags)}
    </span>
  );
}

function nagLabel(
  annotations: ReadonlyMap<number, PlyAnnotation> | undefined,
  plyIndex: number | undefined
): string {
  const nags =
    plyIndex === undefined ? undefined : annotations?.get(plyIndex)?.nags;
  return nags && nags.length > 0 ? ` ${nagText(nags)}` : "";
}

function moveClock(
  annotations: ReadonlyMap<number, PlyAnnotation> | undefined,
  plyIndex: number | undefined
): string | undefined {
  return plyIndex === undefined
    ? undefined
    : pgnCommentClock(annotations?.get(plyIndex)?.comment);
}

function renderClock(
  annotations: ReadonlyMap<number, PlyAnnotation> | undefined,
  plyIndex: number | undefined
): React.ReactNode {
  const clock = moveClock(annotations, plyIndex);
  if (clock === undefined) return null;
  return (
    <span
      className="move-cell__clock"
      data-testid={`move-clock-${plyIndex}`}
      aria-hidden="true"
    >
      {clock}
    </span>
  );
}

function clockLabel(
  annotations: ReadonlyMap<number, PlyAnnotation> | undefined,
  plyIndex: number | undefined
): string {
  const clock = moveClock(annotations, plyIndex);
  return clock === undefined ? "" : `, ${clock} left`;
}

function markLabel(
  marks: ReadonlyMap<number, MoveMark> | undefined,
  plyIndex: number | undefined
): string {
  const mark = plyIndex === undefined ? undefined : marks?.get(plyIndex);
  return mark ? `, ${mark}` : "";
}

export const MoveHistoryPanel: React.FC<MoveHistoryPanelProps> = ({
  moveHistory,
  capturedPieces,
  pieceSet = "standard",
  players,
  activePlyIndex,
  onSelectMove,
  onJumpToLive,
  opening = null,
  bookMoves,
  moveMarks,
  annotations,
  activeSideLine,
  onSelectSideLineMove,
  onSideLineStep,
  canStepSideLineForward = false,
  className = "",
  reducedMotion = false,
}) => {
  const renderNotes = (plyIndex: number | undefined): React.ReactNode => {
    const note =
      plyIndex === undefined ? undefined : annotations?.get(plyIndex);
    const commentBefore = pgnCommentText(note?.commentBefore);
    const comment = pgnCommentText(note?.comment);
    if (
      !note ||
      (commentBefore === undefined &&
        comment === undefined &&
        note.variations.length === 0)
    ) {
      return null;
    }
    return (
      <div
        className="move-notes"
        data-testid={`move-notes-${plyIndex}`}
        role="row"
      >
        <span className="move-notes__body" role="cell">
          {commentBefore !== undefined && (
            <span className="move-notes__comment">{commentBefore}</span>
          )}
          {comment !== undefined && (
            <span
              className="move-notes__comment"
              data-testid={`move-comment-${plyIndex}`}
            >
              {comment}
            </span>
          )}
          {note.variations.map((line, k) => (
            <SideLineView
              key={`p${plyIndex}v${k}`}
              line={line}
              path={`p${plyIndex}v${k}`}
              activePath={activeSideLine}
              onSelectMove={onSelectSideLineMove}
            />
          ))}
        </span>
      </div>
    );
  };

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const activeRowRef = useRef<HTMLDivElement>(null);

  const movePairs = groupMovesIntoPairs(moveHistory);
  const totalMoves = moveHistory.length;
  const currentPly = activePlyIndex ?? (totalMoves > 0 ? totalMoves - 1 : -1);
  const isReviewing = activePlyIndex !== undefined;
  const canNavigate = Boolean(onSelectMove) && totalMoves > 0;
  const canGoBack = canNavigate && currentPly > -1;
  const canGoForward = canNavigate && isReviewing;
  // While a side line is shown, Previous and Next step through it.
  const inSideLine =
    activeSideLine !== undefined && onSideLineStep !== undefined;
  const canStepBack = inSideLine ? canNavigate : canGoBack;
  const canStepForward = inSideLine
    ? canNavigate && canStepSideLineForward
    : canGoForward;
  const canGoToStart = canGoBack || (inSideLine && canNavigate);
  const canGoLive = canGoForward || (inSideLine && canNavigate);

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

  const stepBack = () => {
    if (inSideLine) onSideLineStep(-1);
    else goToPly(currentPly - 1);
  };
  const stepForward = () => {
    if (inSideLine) onSideLineStep(1);
    else goToPly(currentPly + 1);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (!canNavigate) return;
    const target = event.target as HTMLElement;
    if (
      target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA" ||
      target.isContentEditable
    ) {
      return;
    }
    switch (event.key) {
      case "ArrowLeft":
        event.preventDefault();
        if (canStepBack) stepBack();
        break;
      case "ArrowRight":
        event.preventDefault();
        if (canStepForward) stepForward();
        break;
      case "Home":
        event.preventDefault();
        if (canGoToStart) goToPly(-1);
        break;
      case "End":
        event.preventDefault();
        if (canGoLive) goToPly(totalMoves - 1);
        break;
      default:
        break;
    }
  };

  const materialBalance = capturedPieces
    ? calculateMaterialAdvantage(capturedPieces)
    : null;

  // Keep the latest or selected move row in view. Only the list's own scroll
  // area moves: `scrollIntoView` would also scroll the page (P13-S35).
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const behavior: ScrollBehavior = reducedMotion ? "auto" : "smooth";
    if (activeRowRef.current) {
      scrollRowIntoContainer(container, activeRowRef.current, behavior);
    } else {
      container.scrollTop = container.scrollHeight;
    }
  }, [totalMoves, currentPly, reducedMotion]);

  const whiteName = players?.w.name ?? "White";
  const blackName = players?.b.name ?? "Black";

  return (
    <section
      className={`move-history-panel ${className}`}
      data-testid="move-history-panel"
      role="region"
      aria-label="Move history and game review"
      data-reviewing={isReviewing}
      onKeyDown={handleKeyDown}
    >
      <div className="move-history-panel__header">
        <div className="move-history-panel__title-row">
          <h2 className="move-history-panel__title">Move History</h2>
          <span
            className="move-history-panel__count-badge"
            data-testid="move-count-badge"
          >
            {totalMoves} {totalMoves === 1 ? "ply" : "plies"}
          </span>
        </div>

        {opening && (
          <p
            className="move-history-panel__opening"
            data-testid="opening-label"
            data-eco={opening.eco}
            title={`${opening.eco} ${opening.name}`}
          >
            <span
              className="move-history-panel__opening-eco"
              data-testid="opening-eco"
            >
              {opening.eco}
            </span>
            <span
              className="move-history-panel__opening-name"
              data-testid="opening-name"
            >
              <span className="move-history-panel__sr-only">Opening: </span>
              {opening.name}
            </span>
          </p>
        )}

        {bookMoves && bookMoves.length > 0 && (
          <details
            className="move-history-panel__book"
            data-testid="book-moves"
          >
            <summary
              className="move-history-panel__book-summary"
              data-testid="book-moves-summary"
            >
              Book moves ({bookMoves.length})
            </summary>
            <ul
              className="move-history-panel__book-list"
              aria-label="Book moves from this position"
            >
              {bookMoves.map((move) => (
                <li
                  key={`${move.from}${move.to}${move.promotion ?? ""}`}
                  className="move-history-panel__book-move"
                  data-testid={`book-move-${move.san}`}
                  title={`${move.san}: ${move.opening.eco} ${move.opening.name}`}
                >
                  <span className="move-history-panel__book-san">
                    {move.san}
                  </span>
                  <span className="move-history-panel__opening-eco">
                    {move.opening.eco}
                  </span>
                  <span className="move-history-panel__book-name">
                    {move.opening.name}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        )}

        {onSelectMove && (
          <div
            className="move-history-panel__transport"
            role="toolbar"
            aria-label="Move review controls"
            data-testid="move-history-transport"
          >
            <button
              type="button"
              className="move-history-panel__transport-btn"
              data-testid="history-btn-start"
              aria-label="Go to starting position"
              title="Start (Home)"
              disabled={!canGoToStart}
              onClick={() => goToPly(-1)}
            >
              |&lt;
            </button>
            <button
              type="button"
              className="move-history-panel__transport-btn"
              data-testid="history-btn-prev"
              aria-label="Previous move"
              title="Previous (Left arrow)"
              disabled={!canStepBack}
              onClick={stepBack}
            >
              &lt;
            </button>
            <button
              type="button"
              className="move-history-panel__transport-btn"
              data-testid="history-btn-next"
              aria-label="Next move"
              title="Next (Right arrow)"
              disabled={!canStepForward}
              onClick={stepForward}
            >
              &gt;
            </button>
            <button
              type="button"
              className="move-history-panel__transport-btn"
              data-testid="history-btn-live"
              aria-label="Jump to live position"
              title="Live (End)"
              disabled={!canGoLive}
              onClick={() => goToPly(totalMoves - 1)}
            >
              &gt;|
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
                const isWhiteActive =
                  pair.whitePlyIndex !== undefined &&
                  currentPly === pair.whitePlyIndex;
                const isBlackActive =
                  pair.blackPlyIndex !== undefined &&
                  currentPly === pair.blackPlyIndex;
                const isRowActive = isWhiteActive || isBlackActive;

                return (
                  <React.Fragment key={`move-pair-${pair.moveNumber}`}>
                    <div
                      ref={isRowActive ? activeRowRef : undefined}
                      className={`move-row ${isRowActive ? "move-row--active" : ""}`}
                      data-testid={`move-row-${pair.moveNumber}`}
                      role="row"
                    >
                      <span className="move-row__num" role="cell">
                        {pair.moveNumber}.
                      </span>

                      {pair.white && pair.whitePlyIndex !== undefined ? (
                        <button
                          type="button"
                          className={`move-cell ${
                            isWhiteActive ? "move-cell--active" : ""
                          }`}
                          data-testid={`move-cell-${pair.whitePlyIndex}`}
                          data-ply={pair.whitePlyIndex}
                          data-active={isWhiteActive}
                          aria-current={isWhiteActive ? "step" : undefined}
                          onClick={() =>
                            pair.whitePlyIndex !== undefined &&
                            onSelectMove?.(pair.whitePlyIndex)
                          }
                          aria-label={`Move ${pair.moveNumber}, White, ${pair.white.san}${nagLabel(annotations, pair.whitePlyIndex)}${markLabel(moveMarks, pair.whitePlyIndex)}${clockLabel(annotations, pair.whitePlyIndex)}`}
                        >
                          {pair.white.san}
                          {renderNags(annotations, pair.whitePlyIndex)}
                          {renderMark(moveMarks, pair.whitePlyIndex)}
                          {renderClock(annotations, pair.whitePlyIndex)}
                        </button>
                      ) : (
                        <span
                          className="move-cell move-cell--empty"
                          data-testid={`move-cell-empty-white-${pair.moveNumber}`}
                          role="cell"
                        />
                      )}

                      {pair.black ? (
                        <button
                          type="button"
                          className={`move-cell ${
                            isBlackActive ? "move-cell--active" : ""
                          }`}
                          data-testid={`move-cell-${pair.blackPlyIndex}`}
                          data-ply={pair.blackPlyIndex}
                          data-active={isBlackActive}
                          aria-current={isBlackActive ? "step" : undefined}
                          onClick={() =>
                            pair.blackPlyIndex !== undefined &&
                            onSelectMove?.(pair.blackPlyIndex)
                          }
                          aria-label={`Move ${pair.moveNumber}, Black, ${pair.black.san}${nagLabel(annotations, pair.blackPlyIndex)}${markLabel(moveMarks, pair.blackPlyIndex)}${clockLabel(annotations, pair.blackPlyIndex)}`}
                        >
                          {pair.black.san}
                          {renderNags(annotations, pair.blackPlyIndex)}
                          {renderMark(moveMarks, pair.blackPlyIndex)}
                          {renderClock(annotations, pair.blackPlyIndex)}
                        </button>
                      ) : (
                        <span
                          className="move-cell move-cell--empty"
                          data-testid={`move-cell-empty-${pair.moveNumber}`}
                          role="cell"
                        />
                      )}
                    </div>
                    {renderNotes(pair.whitePlyIndex)}
                    {renderNotes(pair.blackPlyIndex)}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
