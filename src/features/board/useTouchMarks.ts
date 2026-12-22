import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { Square } from "../../domain/chess/types";

/** How long a finger rests on a square before it draws. */
export const LONG_PRESS_MS = 400;
/** A resting finger trembles; past this it is dragging a piece. */
export const LONG_PRESS_SLOP_PX = 8;

export interface TouchMark {
  readonly from: Square;
  /** The square under the finger; the same as `from` marks that square. */
  readonly to: Square;
}

export interface UseTouchMarksOptions {
  readonly squareAt: (
    event: ReactPointerEvent<HTMLDivElement>
  ) => Square | null;
  /** The press became a mark: the piece under it is not picked up. */
  readonly onStart: () => void;
  readonly onFinish: (mark: TouchMark) => void;
  /** The finger came and went without a mark or a drag. */
  readonly onTap: () => void;
}

interface Press {
  readonly pointerId: number;
  readonly square: Square;
  readonly x: number;
  readonly y: number;
  readonly timer: ReturnType<typeof setTimeout>;
}

type Handler = (event: ReactPointerEvent<HTMLDivElement>) => void;

export interface UseTouchMarksResult {
  /** The mark being drawn, for the board to show under the finger. */
  readonly mark: TouchMark | null;
  readonly onPointerDown: Handler;
  readonly onPointerMove: Handler;
  readonly onPointerUp: Handler;
  readonly onPointerCancel: Handler;
}

/**
 * Arrows and marks by touch (P14-S03), which the mouse draws with its right
 * button: rest a finger on a square, then lift it to mark the square or move
 * it to another one for an arrow. A second finger ends the press
 * and never starts one.
 */
export function useTouchMarks({
  squareAt,
  onStart,
  onFinish,
  onTap,
}: UseTouchMarksOptions): UseTouchMarksResult {
  const [mark, setMark] = useState<TouchMark | null>(null);
  const markRef = useRef<TouchMark | null>(null);
  const pressRef = useRef<Press | null>(null);

  const show = useCallback((next: TouchMark | null) => {
    markRef.current = next;
    setMark(next);
  }, []);

  const stop = useCallback(() => {
    if (pressRef.current) clearTimeout(pressRef.current.timer);
    pressRef.current = null;
    if (markRef.current) show(null);
  }, [show]);

  useEffect(
    () => () => {
      if (pressRef.current) clearTimeout(pressRef.current.timer);
    },
    []
  );

  const onPointerDown = useCallback<Handler>(
    (event) => {
      stop();
      // Not the first finger down: the other one may be dragging a piece.
      if (!event.isPrimary) return;
      const square = squareAt(event);
      if (!square) return;
      pressRef.current = {
        pointerId: event.pointerId,
        square,
        x: event.clientX,
        y: event.clientY,
        timer: setTimeout(() => {
          onStart();
          show({ from: square, to: square });
        }, LONG_PRESS_MS),
      };
    },
    [onStart, show, squareAt, stop]
  );

  const onPointerMove = useCallback<Handler>(
    (event) => {
      const press = pressRef.current;
      if (!press || press.pointerId !== event.pointerId) return;
      const current = markRef.current;
      if (current) {
        const to = squareAt(event);
        if (to && to !== current.to) show({ from: current.from, to });
        return;
      }
      const moved = Math.hypot(
        event.clientX - press.x,
        event.clientY - press.y
      );
      if (moved > LONG_PRESS_SLOP_PX) stop();
    },
    [show, squareAt, stop]
  );

  const onPointerUp = useCallback<Handler>(
    (event) => {
      const press = pressRef.current;
      if (!press || press.pointerId !== event.pointerId) return;
      const from = markRef.current?.from;
      stop();
      if (from === undefined) {
        onTap();
        return;
      }
      // Lifted beside the board, the mark is not made.
      const to = squareAt(event);
      if (to) onFinish({ from, to });
    },
    [onFinish, onTap, squareAt, stop]
  );

  return {
    mark,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel: stop,
  };
}
