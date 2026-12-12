import { useCallback, useState } from "react";

export interface UseBlindfoldReturn {
  /** Pieces are hidden on the main board. */
  readonly enabled: boolean;
  /** The player is holding Peek, so pieces show for now. */
  readonly peeking: boolean;
  /** Pieces are hidden right now (enabled and not peeking). */
  readonly hidden: boolean;
  readonly toggle: () => void;
  readonly disable: () => void;
  readonly setPeeking: (peeking: boolean) => void;
}

/**
 * Blindfold mode for the main board. Session only: it is not saved, so a
 * fresh launch always shows the pieces.
 */
export function useBlindfold(initial = false): UseBlindfoldReturn {
  const [enabled, setEnabled] = useState(initial);
  const [peeking, setPeekingState] = useState(false);

  const toggle = useCallback((): void => {
    setEnabled((prev) => !prev);
    setPeekingState(false);
  }, []);

  const disable = useCallback((): void => {
    setEnabled(false);
    setPeekingState(false);
  }, []);

  const setPeeking = useCallback(
    (next: boolean): void => {
      setPeekingState(enabled && next);
    },
    [enabled]
  );

  return {
    enabled,
    peeking: enabled && peeking,
    hidden: enabled && !peeking,
    toggle,
    disable,
    setPeeking,
  };
}
