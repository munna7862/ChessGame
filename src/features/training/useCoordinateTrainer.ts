import { useCallback, useEffect, useRef, useState } from "react";
import type { Square } from "../../domain/chess/types";
import { pickTargetSquare, TRAINER_ROUND_MS } from "./coordinateTrainer";

export type TrainerPhase = "ready" | "running" | "paused" | "finished";

export interface TrainerFeedback {
  readonly square: Square;
  readonly correct: boolean;
  /** Increments on every answer so repeated feedback on one square re-renders. */
  readonly id: number;
}

export interface UseCoordinateTrainerOptions {
  readonly durationMs?: number | undefined;
  readonly random?: (() => number) | undefined;
  /** The app is behind another one: a running round stops and waits. */
  readonly away?: boolean | undefined;
}

export interface UseCoordinateTrainerReturn {
  readonly phase: TrainerPhase;
  readonly target: Square | null;
  readonly correct: number;
  readonly misses: number;
  readonly remainingMs: number;
  /** Best score this session. */
  readonly best: number;
  readonly feedback: TrainerFeedback | null;
  readonly start: () => void;
  readonly answer: (square: Square) => void;
  readonly stop: () => void;
  /** Goes on with a round that stopped while the app was away. */
  readonly resume: () => void;
}

const TICK_MS = 100;

/**
 * Timed "find the square" drill: a target square is named, the player
 * clicks it, and every correct answer names a new one until time runs out.
 */
export function useCoordinateTrainer({
  durationMs = TRAINER_ROUND_MS,
  random = Math.random,
  away = false,
}: UseCoordinateTrainerOptions = {}): UseCoordinateTrainerReturn {
  const [phase, setPhase] = useState<TrainerPhase>("ready");
  const [target, setTarget] = useState<Square | null>(null);
  const [correct, setCorrect] = useState(0);
  const [misses, setMisses] = useState(0);
  const [remainingMs, setRemainingMs] = useState(durationMs);
  const [best, setBest] = useState(0);
  const [feedback, setFeedback] = useState<TrainerFeedback | null>(null);
  const endsAtRef = useRef(0);
  const correctRef = useRef(0);
  const feedbackIdRef = useRef(0);

  useEffect(() => {
    if (phase !== "running") return;
    const tick = setInterval(() => {
      const left = Math.max(0, endsAtRef.current - Date.now());
      setRemainingMs(left);
      if (left === 0) {
        setPhase("finished");
        setTarget(null);
        setBest((prev) => Math.max(prev, correctRef.current));
      }
    }, TICK_MS);
    return () => clearInterval(tick);
  }, [phase]);

  // While drawing, so that no tick comes between leaving and stopping.
  if (away && phase === "running") setPhase("paused");

  const resume = useCallback((): void => {
    if (phase !== "paused") return;
    endsAtRef.current = Date.now() + remainingMs;
    setPhase("running");
  }, [phase, remainingMs]);

  const start = useCallback((): void => {
    endsAtRef.current = Date.now() + durationMs;
    correctRef.current = 0;
    setCorrect(0);
    setMisses(0);
    setFeedback(null);
    setRemainingMs(durationMs);
    setTarget(pickTargetSquare(random));
    setPhase("running");
  }, [durationMs, random]);

  const answer = useCallback(
    (square: Square): void => {
      if (phase !== "running" || target === null) return;
      feedbackIdRef.current += 1;
      const isCorrect = square === target;
      setFeedback({ square, correct: isCorrect, id: feedbackIdRef.current });
      if (isCorrect) {
        correctRef.current += 1;
        setCorrect(correctRef.current);
        setTarget(pickTargetSquare(random, target));
      } else {
        setMisses((prev) => prev + 1);
      }
    },
    [phase, target, random]
  );

  const stop = useCallback((): void => {
    setPhase("ready");
    setTarget(null);
    setFeedback(null);
    setRemainingMs(durationMs);
  }, [durationMs]);

  return {
    phase,
    target,
    correct,
    misses,
    remainingMs,
    best,
    feedback,
    start,
    answer,
    stop,
    resume,
  };
}
