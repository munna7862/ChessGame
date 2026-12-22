import { useCallback, useRef, useState } from "react";
import type { Square } from "../../domain/chess/types";
import {
  EMPTY_ANNOTATIONS,
  annotationColorFromModifiers,
  hasAnnotations,
  toggleMark,
  type AnnotationModifierKeys,
  type BoardAnnotations,
} from "./annotations";

export interface UseBoardAnnotationsResult {
  readonly annotations: BoardAnnotations;
  readonly hasAnnotations: boolean;
  /** Starts a right-button gesture on a square. */
  readonly beginGesture: (square: Square | null) => void;
  /**
   * Completes a right-button gesture: same square toggles a highlight,
   * a different square toggles an arrow. Colour comes from held modifiers.
   */
  readonly endGesture: (
    square: Square | null,
    modifiers: AnnotationModifierKeys
  ) => void;
  readonly cancelGesture: () => void;
  /** Toggles a mark drawn by touch, which has no modifier keys: green. */
  readonly drawMark: (mark: {
    readonly from: Square;
    readonly to: Square;
  }) => void;
  readonly clearAnnotations: () => void;
}

/**
 * Transient board annotation state. Annotations are tied to the position they
 * were drawn on (`positionKey`, normally the FEN), so any move, undo, reset or
 * review step clears them without effects.
 */
export function useBoardAnnotations(
  positionKey: string
): UseBoardAnnotationsResult {
  const [state, setState] = useState<{
    readonly key: string;
    readonly annotations: BoardAnnotations;
  }>({ key: positionKey, annotations: EMPTY_ANNOTATIONS });
  const gestureStartRef = useRef<Square | null>(null);

  const annotations =
    state.key === positionKey ? state.annotations : EMPTY_ANNOTATIONS;

  const update = useCallback(
    (fn: (current: BoardAnnotations) => BoardAnnotations) => {
      setState((prev) => {
        const current =
          prev.key === positionKey ? prev.annotations : EMPTY_ANNOTATIONS;
        const next = fn(current);
        if (prev.key === positionKey && next === current) return prev;
        return { key: positionKey, annotations: next };
      });
    },
    [positionKey]
  );

  const beginGesture = useCallback((square: Square | null) => {
    gestureStartRef.current = square;
  }, []);

  const cancelGesture = useCallback(() => {
    gestureStartRef.current = null;
  }, []);

  const endGesture = useCallback(
    (square: Square | null, modifiers: AnnotationModifierKeys) => {
      const start = gestureStartRef.current;
      gestureStartRef.current = null;
      if (!start || !square) return;
      const color = annotationColorFromModifiers(modifiers);
      update((current) => toggleMark(current, start, square, color));
    },
    [update]
  );

  const drawMark = useCallback(
    ({ from, to }: { readonly from: Square; readonly to: Square }) =>
      update((current) => toggleMark(current, from, to, "green")),
    [update]
  );

  const clearAnnotations = useCallback(() => {
    gestureStartRef.current = null;
    update((current) =>
      hasAnnotations(current) ? EMPTY_ANNOTATIONS : current
    );
  }, [update]);

  return {
    annotations,
    hasAnnotations: hasAnnotations(annotations),
    beginGesture,
    endGesture,
    cancelGesture,
    drawMark,
    clearAnnotations,
  };
}
