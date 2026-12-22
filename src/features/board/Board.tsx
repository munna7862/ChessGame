import React, {
  useMemo,
  useState,
  useCallback,
  useRef,
  useEffect,
} from "react";
import clsx from "clsx";
import {
  isValidSquare,
  type Square,
  type Piece,
} from "../../domain/chess/types";
import {
  getGridSquares,
  getRanksForOrientation,
  getFilesForOrientation,
  getPieceFromMatrix,
  getNextSquare,
  getMoveDeltaInSquares,
  getSquareFromPoint,
} from "./coordinates";
import { Square as SquareComponent } from "./Square";
import { Piece as PieceComponent } from "./Piece";
import { PromotionDialog } from "./PromotionDialog";
import { BoardAnnotationOverlay } from "./BoardAnnotationOverlay";
import { useBoardAnnotations } from "./useBoardAnnotations";
import { LONG_PRESS_SLOP_PX, useTouchMarks } from "./useTouchMarks";
import { withMark } from "./annotations";
import type {
  BoardProps,
  BoardSquareData,
  LegalDestination,
  LastMoveState,
} from "./types";
import "./Board.css";

const DRAG_THRESHOLD_PX = 4;

/** A finger, or a pen without its side button, which acts as the right one. */
const isTouch = (e: React.PointerEvent | PointerEvent) =>
  e.pointerType === "touch" || (e.pointerType === "pen" && e.button !== 2);

interface DragCandidate {
  readonly from: Square;
  readonly piece: Piece;
  readonly startX: number;
  readonly startY: number;
  readonly pointerId: number;
}

interface ActiveDragState {
  readonly from: Square;
  readonly piece: Piece;
  readonly clientX: number;
  readonly clientY: number;
  readonly hoveredSquare: Square | null;
  readonly squareSizePx: number;
  readonly pointerId: number;
}

export const Board: React.FC<BoardProps> = ({
  id,
  orientation = "w",
  board,
  position,
  pieces,
  selectedSquare = null,
  focusedSquare = null,
  legalDestinations = null,
  lastMove = null,
  checkSquare = null,
  isCheckmate = false,
  pendingPromotion = null,
  onPromotionSelect,
  onPromotionCancel,
  disabled = false,
  showCoordinates = true,
  coordinateStyle = "inside",
  showLegalMoves = true,
  showLastMove = true,
  theme = "classic",
  pieceSet = "standard",
  reducedMotion = false,
  onSquareClick,
  onPieceDrop,
  onSquareFocus,
  onClearSelection,
  announcement = null,
  moveDrawings = null,
  hintArrow = null,
  renderSquare,
  renderPiece,
  className,
  ariaLabel = "Chessboard",
}) => {
  const [internalFocusedSquare, setInternalFocusedSquare] =
    useState<Square | null>(null);
  const [activeDrag, setActiveDrag] = useState<ActiveDragState | null>(null);
  const [isPointerTracking, setIsPointerTracking] = useState<boolean>(false);

  const boardGridRef = useRef<HTMLDivElement | null>(null);
  const dragCandidateRef = useRef<DragCandidate | null>(null);
  const activeDragRef = useRef<ActiveDragState | null>(null);
  const suppressNextClickRef = useRef<boolean>(false);

  const annotationPositionKey =
    position?.fen ?? (board || pieces ? "static-board" : "empty-board");
  const {
    annotations,
    hasAnnotations: hasBoardAnnotations,
    beginGesture,
    endGesture,
    cancelGesture,
    drawMark,
    clearAnnotations,
  } = useBoardAnnotations(annotationPositionKey);

  const effectiveFocusedSquare: Square = useMemo(() => {
    if (focusedSquare && isValidSquare(focusedSquare)) {
      return focusedSquare;
    }
    if (internalFocusedSquare && isValidSquare(internalFocusedSquare)) {
      return internalFocusedSquare;
    }
    if (selectedSquare && isValidSquare(selectedSquare)) {
      return selectedSquare;
    }
    if (lastMove && "to" in lastMove && isValidSquare(lastMove.to)) {
      return lastMove.to;
    }
    return orientation === "w" ? "e2" : "e7";
  }, [
    focusedSquare,
    internalFocusedSquare,
    selectedSquare,
    lastMove,
    orientation,
  ]);

  const pieceResolver = useMemo(() => {
    if (position?.board) {
      return (sq: Square): Piece | null =>
        getPieceFromMatrix(sq, position.board);
    }
    if (board) {
      return (sq: Square): Piece | null => getPieceFromMatrix(sq, board);
    }
    if (pieces) {
      if (pieces instanceof Map) {
        return (sq: Square): Piece | null => pieces.get(sq) ?? null;
      }
      return (sq: Square): Piece | null =>
        (pieces as Partial<Record<Square, Piece>>)[sq] ?? null;
    }
    return null;
  }, [position, board, pieces]);

  const legalDestMap = useMemo(() => {
    if (!showLegalMoves || !legalDestinations) {
      return new Map<Square, LegalDestination>();
    }
    if (legalDestinations instanceof Map) {
      return legalDestinations;
    }
    const map = new Map<Square, LegalDestination>();
    if (Array.isArray(legalDestinations)) {
      for (const item of legalDestinations) {
        if (typeof item === "string" && isValidSquare(item)) {
          map.set(item, { square: item, targetType: "move" });
        } else if (item && typeof item === "object" && "square" in item) {
          map.set(item.square, item);
        }
      }
    }
    return map;
  }, [showLegalMoves, legalDestinations]);

  // Keep latest props in refs so window pointer listeners stay stable during drag
  const selectedSquareRef = useRef(selectedSquare);
  const legalDestMapRef = useRef(legalDestMap);
  const orientationRef = useRef(orientation);
  const onSquareClickRef = useRef(onSquareClick);
  const onPieceDropRef = useRef(onPieceDrop);
  const onClearSelectionRef = useRef(onClearSelection);

  useEffect(() => {
    selectedSquareRef.current = selectedSquare;
    legalDestMapRef.current = legalDestMap;
    orientationRef.current = orientation;
    onSquareClickRef.current = onSquareClick;
    onPieceDropRef.current = onPieceDrop;
    onClearSelectionRef.current = onClearSelection;
  }, [
    selectedSquare,
    legalDestMap,
    orientation,
    onSquareClick,
    onPieceDrop,
    onClearSelection,
  ]);

  const resolveSquareAtPoint = useCallback(
    (clientX: number, clientY: number): Square | null => {
      const gridEl = boardGridRef.current;
      if (gridEl) {
        const rect = gridEl.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          return getSquareFromPoint(
            clientX,
            clientY,
            rect,
            orientationRef.current
          );
        }
      }
      if (typeof document.elementFromPoint === "function") {
        const target = document.elementFromPoint(clientX, clientY);
        const sqAttr = target
          ?.closest("[data-square]")
          ?.getAttribute("data-square");
        if (sqAttr && isValidSquare(sqAttr)) {
          return sqAttr;
        }
      }
      return null;
    },
    []
  );

  const resolveAnnotationSquare = useCallback(
    (e: React.PointerEvent<HTMLDivElement>): Square | null => {
      const fromTarget = (e.target as Element | null)
        ?.closest?.("[data-square]")
        ?.getAttribute("data-square");
      if (e.type === "pointerdown" && fromTarget && isValidSquare(fromTarget)) {
        return fromTarget;
      }
      if (Number.isFinite(e.clientX) && Number.isFinite(e.clientY)) {
        const atPoint = resolveSquareAtPoint(e.clientX, e.clientY);
        if (atPoint) return atPoint;
      }
      return fromTarget && isValidSquare(fromTarget) ? fromTarget : null;
    },
    [resolveSquareAtPoint]
  );

  const touchMarks = useTouchMarks({
    squareAt: useCallback(
      (e: React.PointerEvent<HTMLDivElement>) =>
        e.type === "pointerdown"
          ? resolveAnnotationSquare(e)
          : resolveSquareAtPoint(e.clientX, e.clientY),
      [resolveAnnotationSquare, resolveSquareAtPoint]
    ),
    onStart: useCallback(() => {
      // The finger draws now, so the piece under it stays where it is.
      dragCandidateRef.current = null;
      activeDragRef.current = null;
      setActiveDrag(null);
      setIsPointerTracking(false);
      suppressNextClickRef.current = true;
    }, []),
    onFinish: drawMark,
    onTap: clearAnnotations,
  });

  const handleGridPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (isTouch(e)) {
        // The promotion choice stands inside the board, over its squares.
        if (pendingPromotion) return;
        // Marks are cleared when a tap ends, not when a finger lands: it may
        // be about to draw the next one.
        touchMarks.onPointerDown(e);
        return;
      }
      if (e.button === 2) {
        beginGesture(resolveAnnotationSquare(e));
        return;
      }
      if (e.button === 0) {
        cancelGesture();
        if (hasBoardAnnotations) {
          clearAnnotations();
        }
      }
    },
    [
      beginGesture,
      cancelGesture,
      clearAnnotations,
      hasBoardAnnotations,
      pendingPromotion,
      resolveAnnotationSquare,
      touchMarks,
    ]
  );

  const handleGridPointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (isTouch(e)) {
        touchMarks.onPointerUp(e);
        // The click of this touch, if any, comes at once. A later one is new.
        setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 100);
        return;
      }
      if (e.button !== 2) return;
      endGesture(resolveAnnotationSquare(e), {
        shiftKey: e.shiftKey,
        altKey: e.altKey,
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
      });
    },
    [endGesture, resolveAnnotationSquare, touchMarks]
  );

  // Escape clears annotations wherever focus is, but only while some exist.
  useEffect(() => {
    if (!hasBoardAnnotations) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        clearAnnotations();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [hasBoardAnnotations, clearAnnotations]);

  const handleGridContextMenu = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      e.preventDefault();
    },
    []
  );

  useEffect(() => {
    if (!isPointerTracking) return;

    const handlePointerMove = (e: PointerEvent) => {
      const cand = dragCandidateRef.current;
      if (!cand || e.pointerId !== cand.pointerId) return;

      const currentDrag = activeDragRef.current;
      if (!currentDrag) {
        if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) {
          return;
        }
        const dist = Math.hypot(
          e.clientX - cand.startX,
          e.clientY - cand.startY
        );
        // A finger trembles more than a mouse, also while it rests to draw.
        const threshold = isTouch(e) ? LONG_PRESS_SLOP_PX : DRAG_THRESHOLD_PX;
        if (!(dist > threshold)) {
          return;
        }

        const rect = boardGridRef.current?.getBoundingClientRect();
        const squareSizePx =
          rect && rect.width > 0 ? Math.round(rect.width / 8) : 64;
        const hoveredSquare = resolveSquareAtPoint(e.clientX, e.clientY);

        const nextDrag: ActiveDragState = {
          from: cand.from,
          piece: cand.piece,
          clientX: e.clientX,
          clientY: e.clientY,
          hoveredSquare,
          squareSizePx,
          pointerId: cand.pointerId,
        };
        activeDragRef.current = nextDrag;
        setActiveDrag(nextDrag);

        if (selectedSquareRef.current !== cand.from) {
          onSquareClickRef.current?.(cand.from);
        }
        return;
      }

      const hoveredSquare = resolveSquareAtPoint(e.clientX, e.clientY);
      const updatedDrag: ActiveDragState = {
        ...currentDrag,
        clientX: e.clientX,
        clientY: e.clientY,
        hoveredSquare,
      };
      activeDragRef.current = updatedDrag;
      setActiveDrag(updatedDrag);
    };

    const finishDrag = (e: PointerEvent, isCancel: boolean) => {
      const cand = dragCandidateRef.current;
      if (!cand || e.pointerId !== cand.pointerId) return;

      const currentDrag = activeDragRef.current;
      dragCandidateRef.current = null;
      activeDragRef.current = null;
      setActiveDrag(null);
      setIsPointerTracking(false);

      if (!currentDrag || isCancel) {
        return;
      }

      const dropSquare = resolveSquareAtPoint(e.clientX, e.clientY);
      suppressNextClickRef.current = dropSquare === currentDrag.from;

      if (
        dropSquare &&
        dropSquare !== currentDrag.from &&
        legalDestMapRef.current.has(dropSquare)
      ) {
        if (onPieceDropRef.current) {
          onPieceDropRef.current(currentDrag.from, dropSquare);
        } else if (onSquareClickRef.current) {
          if (selectedSquareRef.current !== currentDrag.from) {
            onSquareClickRef.current(currentDrag.from);
          }
          onSquareClickRef.current(dropSquare);
        }
        return;
      }

      if (
        dropSquare !== currentDrag.from &&
        selectedSquareRef.current === currentDrag.from
      ) {
        onClearSelectionRef.current?.();
      }
    };

    const handlePointerUp = (e: PointerEvent) => finishDrag(e, false);
    const handlePointerCancel = (e: PointerEvent) => finishDrag(e, true);

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerCancel);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerCancel);
    };
  }, [isPointerTracking, resolveSquareAtPoint]);

  const handleSquarePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>, sq: Square) => {
      suppressNextClickRef.current = false;
      if (disabled || pendingPromotion) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;

      const piece = pieceResolver?.(sq) ?? null;
      if (!piece) return;

      dragCandidateRef.current = {
        from: sq,
        piece,
        startX: Number.isFinite(e.clientX) ? e.clientX : 0,
        startY: Number.isFinite(e.clientY) ? e.clientY : 0,
        pointerId: e.pointerId ?? 0,
      };
      setIsPointerTracking(true);
    },
    [disabled, pendingPromotion, pieceResolver]
  );

  const handleSquareClickWrapped = useCallback(
    (sq: Square) => {
      if (suppressNextClickRef.current) {
        suppressNextClickRef.current = false;
        return;
      }
      onSquareClick?.(sq);
    },
    [onSquareClick]
  );

  const gridSquares = useMemo(
    () => getGridSquares(orientation, pieceResolver),
    [orientation, pieceResolver]
  );

  const ranks = useMemo(
    () => getRanksForOrientation(orientation),
    [orientation]
  );
  const files = useMemo(
    () => getFilesForOrientation(orientation),
    [orientation]
  );

  const moveArrivalDelta = useMemo(() => {
    if (!lastMove || reducedMotion) return null;
    if ("viaDrag" in lastMove && lastMove.viaDrag) return null;
    if (!isValidSquare(lastMove.from) || !isValidSquare(lastMove.to)) {
      return null;
    }
    return getMoveDeltaInSquares(lastMove.from, lastMove.to, orientation);
  }, [lastMove, reducedMotion, orientation]);

  const handleSquareKeyDown = useCallback(
    (e: React.KeyboardEvent, sq: Square) => {
      if (disabled) return;

      const navKeys = [
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
        "Home",
        "End",
        "PageUp",
        "PageDown",
      ];

      if (navKeys.includes(e.key)) {
        e.preventDefault();
        const nextSq = getNextSquare(sq, e.key, orientation);
        setInternalFocusedSquare(nextSq);
        onSquareFocus?.(nextSq);
        const el = document.querySelector<HTMLElement>(
          `[data-square="${nextSq}"]`
        );
        el?.focus();
        return;
      }

      if (e.key === "Escape") {
        e.preventDefault();
        if (pendingPromotion) {
          onPromotionCancel?.();
        } else if (selectedSquare) {
          if (onClearSelection) {
            onClearSelection();
          } else if (onSquareClick) {
            onSquareClick(selectedSquare);
          }
        }
        return;
      }

      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onSquareClick?.(sq);
      }
    },
    [
      disabled,
      orientation,
      pendingPromotion,
      selectedSquare,
      onSquareFocus,
      onPromotionCancel,
      onClearSelection,
      onSquareClick,
    ]
  );

  const handleSquareFocus = useCallback(
    (sq: Square) => {
      setInternalFocusedSquare(sq);
      onSquareFocus?.(sq);
    },
    [onSquareFocus]
  );

  const isFramedCoordinates = showCoordinates && coordinateStyle === "framed";

  const boardGridElement = (
    <div
      ref={boardGridRef}
      role="grid"
      aria-label={ariaLabel}
      aria-disabled={disabled ? "true" : "false"}
      data-testid="chess-board"
      data-orientation={orientation}
      data-board-theme={theme}
      data-piece-set={pieceSet}
      data-coordinate-style={coordinateStyle}
      data-reduced-motion={reducedMotion ? "true" : undefined}
      onPointerDown={handleGridPointerDown}
      onPointerUp={handleGridPointerUp}
      onPointerMove={touchMarks.onPointerMove}
      onPointerCancel={touchMarks.onPointerCancel}
      onContextMenu={handleGridContextMenu}
      className={clsx(
        "chess-board-grid",
        `orientation-${orientation}`,
        `board-theme-${theme}`,
        `piece-set-${pieceSet}`,
        {
          "is-board-disabled": disabled,
          "is-dragging": Boolean(activeDrag),
          "reduced-motion": reducedMotion,
        }
      )}
    >
      {gridSquares.map((squareData: BoardSquareData) => {
        const isSelected = selectedSquare === squareData.square;
        const isFocused = effectiveFocusedSquare === squareData.square;
        const legalDest = legalDestMap.get(squareData.square);
        const isLegalTarget = Boolean(legalDest);
        const legalTargetType = legalDest?.targetType ?? "move";
        const isLastMoveFrom =
          showLastMove && lastMove?.from === squareData.square;
        const isLastMoveTo = showLastMove && lastMove?.to === squareData.square;
        const isLastMove = Boolean(isLastMoveFrom || isLastMoveTo);
        const isCaptureEffect = Boolean(
          showLastMove &&
          isLastMoveTo &&
          lastMove &&
          "isCapture" in lastMove &&
          (lastMove as LastMoveState).isCapture
        );
        const isSquareCheck = checkSquare === squareData.square;
        const isSquareCheckmate = isSquareCheck && isCheckmate;
        const isDragOrigin = activeDrag?.from === squareData.square;
        const isDragHover =
          Boolean(activeDrag) &&
          activeDrag?.hoveredSquare === squareData.square &&
          activeDrag?.from !== squareData.square;

        const moveOffsetX =
          isLastMoveTo && moveArrivalDelta
            ? `${moveArrivalDelta.dx * 100}%`
            : undefined;
        const moveOffsetY =
          isLastMoveTo && moveArrivalDelta
            ? `${moveArrivalDelta.dy * 100}%`
            : undefined;

        const enhancedSquareData: BoardSquareData = {
          ...squareData,
          isSelected,
          isLegalTarget,
          legalTargetType,
          isLastMove,
          isLastMoveFrom,
          isLastMoveTo,
          isCaptureEffect,
          isCheck: isSquareCheck,
          isCheckmate: isSquareCheckmate,
        };

        if (renderSquare) {
          return (
            <React.Fragment key={squareData.square}>
              {renderSquare(enhancedSquareData)}
            </React.Fragment>
          );
        }

        const renderedPieceChild =
          renderPiece && squareData.piece
            ? renderPiece(squareData.piece, squareData.square)
            : undefined;

        return (
          <SquareComponent
            key={squareData.square}
            square={squareData.square}
            piece={renderedPieceChild ? undefined : squareData.piece}
            pieceSet={pieceSet}
            color={squareData.color}
            tabIndex={disabled ? -1 : isFocused ? 0 : -1}
            isSelected={isSelected}
            isLegalTarget={isLegalTarget}
            legalTargetType={legalTargetType}
            isLastMove={isLastMove}
            isLastMoveFrom={isLastMoveFrom}
            isLastMoveTo={isLastMoveTo}
            isCaptureEffect={isCaptureEffect}
            isCheck={isSquareCheck}
            isCheckmate={isSquareCheckmate}
            isDragOrigin={isDragOrigin}
            isDragHover={isDragHover}
            moveOffsetX={moveOffsetX}
            moveOffsetY={moveOffsetY}
            disabled={disabled}
            onClick={onSquareClick ? handleSquareClickWrapped : undefined}
            onPointerDown={handleSquarePointerDown}
            onKeyDown={handleSquareKeyDown}
            onFocus={handleSquareFocus}
          >
            {renderedPieceChild}
          </SquareComponent>
        );
      })}

      {showCoordinates && coordinateStyle === "inside" && (
        <>
          <div
            className="board-coordinates-ranks"
            data-testid="board-coordinates-ranks"
            aria-hidden="true"
          >
            {ranks.map((rank) => (
              <span
                key={rank}
                data-testid={`coordinate-rank-${rank}`}
                className="coordinate-label coordinate-rank"
              >
                {rank}
              </span>
            ))}
          </div>
          <div
            className="board-coordinates-files"
            data-testid="board-coordinates-files"
            aria-hidden="true"
          >
            {files.map((file) => (
              <span
                key={file}
                data-testid={`coordinate-file-${file}`}
                className="coordinate-label coordinate-file"
              >
                {file}
              </span>
            ))}
          </div>
        </>
      )}

      <BoardAnnotationOverlay
        annotations={
          touchMarks.mark
            ? withMark(annotations, touchMarks.mark)
            : !hasBoardAnnotations && moveDrawings !== null
              ? moveDrawings
              : annotations
        }
        orientation={orientation}
        hintArrow={hintArrow}
      />

      {pendingPromotion && (
        <PromotionDialog
          color={pendingPromotion.color}
          pieceSet={pieceSet}
          targetSquare={pendingPromotion.to}
          orientation={orientation}
          disabled={disabled}
          onSelect={(pieceType) => onPromotionSelect?.(pieceType)}
          onCancel={() => onPromotionCancel?.()}
        />
      )}
    </div>
  );

  return (
    <div
      id={id}
      className={clsx(
        "chess-board-wrapper",
        `board-theme-${theme}`,
        `piece-set-${pieceSet}`,
        className,
        {
          "chess-board-wrapper--framed": isFramedCoordinates,
          "reduced-motion": reducedMotion,
        }
      )}
      data-testid="chess-board-wrapper"
      data-board-theme={theme}
      data-piece-set={pieceSet}
      data-coordinate-style={coordinateStyle}
      data-reduced-motion={reducedMotion ? "true" : undefined}
    >
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
        data-testid="board-live-announcer"
      >
        {announcement}
      </div>

      {isFramedCoordinates ? (
        <div
          className="chess-board-frame"
          data-testid="chess-board-framed-bezel"
        >
          <div
            className="board-coordinates-ranks board-coordinates-ranks--framed"
            data-testid="board-coordinates-ranks"
            aria-hidden="true"
          >
            {ranks.map((rank) => (
              <span
                key={rank}
                data-testid={`coordinate-rank-${rank}`}
                className="coordinate-label coordinate-rank--framed"
              >
                {rank}
              </span>
            ))}
          </div>
          {boardGridElement}
          <div
            className="board-coordinates-files board-coordinates-files--framed"
            data-testid="board-coordinates-files"
            aria-hidden="true"
          >
            {files.map((file) => (
              <span
                key={file}
                data-testid={`coordinate-file-${file}`}
                className="coordinate-label coordinate-file--framed"
              >
                {file}
              </span>
            ))}
          </div>
        </div>
      ) : (
        boardGridElement
      )}

      {activeDrag && (
        <div
          className="board-drag-ghost"
          data-testid="board-drag-ghost"
          aria-hidden="true"
          style={{
            left: `${activeDrag.clientX}px`,
            top: `${activeDrag.clientY}px`,
            width: `${activeDrag.squareSizePx}px`,
            height: `${activeDrag.squareSizePx}px`,
          }}
        >
          <PieceComponent piece={activeDrag.piece} pieceSet={pieceSet} />
        </div>
      )}
    </div>
  );
};

export default Board;
