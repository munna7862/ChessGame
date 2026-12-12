import { useEffect, useMemo, useState } from "react";
import { createChessAdapter } from "../../domain/chess/adapters/chessJsAdapter";
import type { EngineService } from "./types";
import { EngineSearchCancelledError } from "./types";
import {
  type EvaluationScore,
  normalizeEngineScore,
  sideToMoveFromFen,
} from "./evaluationScore";
import { getSharedEngineService } from "./useEngineOpponent";

export type PositionEvaluationStatus =
  "off" | "paused" | "analyzing" | "ready" | "terminal" | "error";

export const EVAL_DEBOUNCE_MS = 300;
export const EVAL_MOVETIME_MS = 700;
export const EVAL_DEPTH = 14;
export const EVAL_SKILL_LEVEL = 20;
/** Extra time after the move-time budget before a silent search is stopped. */
export const EVAL_WATCHDOG_GRACE_MS = 2500;

export interface UsePositionEvaluationOptions {
  readonly fen: string;
  readonly enabled: boolean;
  /**
   * True while the engine opponent owns the engine (its turn or its search).
   * The evaluation never starts a search while paused, and cancels its own
   * search as soon as it becomes paused, so the opponent always finds the
   * engine ready.
   */
  readonly paused: boolean;
  readonly engineService?: EngineService | undefined;
  readonly debounceMs?: number | undefined;
  readonly movetimeMs?: number | undefined;
  readonly depth?: number | undefined;
}

export interface UsePositionEvaluationReturn {
  readonly score: EvaluationScore | null;
  readonly depth: number | null;
  readonly status: PositionEvaluationStatus;
}

interface EvaluationSnapshot {
  readonly fen: string;
  readonly score: EvaluationScore | null;
  readonly depth: number | null;
  readonly done: boolean;
  readonly failed: boolean;
}

const EMPTY_SNAPSHOT: EvaluationSnapshot = {
  fen: "",
  score: null,
  depth: null,
  done: false,
  failed: false,
};

/**
 * Score for a position with no legal moves (checkmate or stalemate), which the
 * engine is never asked to search. Returns null when moves remain.
 */
export function getTerminalScore(fen: string): EvaluationScore | null {
  try {
    const adapter = createChessAdapter(fen);
    if (adapter.getLegalMoves().length > 0) {
      return null;
    }
    const position = adapter.getPosition();
    if (position.isCheck) {
      return {
        kind: "mate",
        winner: position.turn === "w" ? "b" : "w",
        moves: 0,
      };
    }
    return { kind: "cp", value: 0 };
  } catch {
    return null;
  }
}

/**
 * Background evaluation of the displayed position for the evaluation bar.
 * Debounced so rapid scrubbing only searches the position the user settles on,
 * cancels its own search on every position change, and yields to the engine
 * opponent. It reuses the shared engine service (one worker).
 */
export function usePositionEvaluation({
  fen,
  enabled,
  paused,
  engineService: customEngineService,
  debounceMs = EVAL_DEBOUNCE_MS,
  movetimeMs = EVAL_MOVETIME_MS,
  depth = EVAL_DEPTH,
}: UsePositionEvaluationOptions): UsePositionEvaluationReturn {
  const engineService = customEngineService ?? getSharedEngineService();
  const [snapshot, setSnapshot] = useState<EvaluationSnapshot>(EMPTY_SNAPSHOT);

  const terminalScore = useMemo(
    () => (enabled && fen ? getTerminalScore(fen) : null),
    [enabled, fen]
  );
  const terminal = terminalScore !== null;

  useEffect(() => {
    if (!enabled || paused || !fen || terminal) {
      return;
    }

    const sideToMove = sideToMoveFromFen(fen);
    let cancelled = false;
    let ownsSearch = false;
    let timedOut = false;
    let unsubscribeInfo: (() => void) | null = null;
    let watchdog: ReturnType<typeof setTimeout> | null = null;

    const releaseSearch = (): void => {
      ownsSearch = false;
      if (unsubscribeInfo) {
        unsubscribeInfo();
        unsubscribeInfo = null;
      }
      if (watchdog !== null) {
        clearTimeout(watchdog);
        watchdog = null;
      }
    };

    const run = async (): Promise<void> => {
      try {
        if (engineService.state === "idle") {
          await engineService.init();
        }
        if (cancelled || engineService.state !== "ready") {
          return;
        }

        ownsSearch = true;
        unsubscribeInfo = engineService.onEvaluationInfo((info) => {
          if (cancelled || !ownsSearch) {
            return;
          }
          const score = normalizeEngineScore(info, sideToMove);
          if (!score) {
            return;
          }
          setSnapshot({
            fen,
            score,
            depth: info.depth,
            done: false,
            failed: false,
          });
        });
        watchdog = setTimeout(() => {
          if (ownsSearch && !cancelled) {
            timedOut = true;
            void engineService.cancelSearch();
          }
        }, movetimeMs + EVAL_WATCHDOG_GRACE_MS);

        const result = await engineService.searchBestMove({
          fen,
          depth,
          movetimeMs,
          skillLevel: EVAL_SKILL_LEVEL,
        });
        releaseSearch();
        if (cancelled) {
          return;
        }

        const finalScore = normalizeEngineScore(
          { scoreCp: result.scoreCp, mate: result.mateIn },
          sideToMove
        );
        setSnapshot((prev) => ({
          fen,
          score: finalScore ?? (prev.fen === fen ? prev.score : null),
          depth: result.depth ?? (prev.fen === fen ? prev.depth : null),
          done: true,
          failed: false,
        }));
      } catch (err) {
        releaseSearch();
        if (cancelled) {
          return;
        }
        if (err instanceof EngineSearchCancelledError) {
          if (timedOut) {
            // The engine went quiet: keep whatever depth it reached.
            setSnapshot((prev) => ({
              ...prev,
              fen,
              done: true,
              failed: prev.fen !== fen || prev.score === null,
            }));
          }
          return;
        }
        setSnapshot((prev) => ({ ...prev, fen, done: true, failed: true }));
      }
    };

    const timer = setTimeout(() => {
      void run();
    }, debounceMs);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      const hadSearch = ownsSearch;
      releaseSearch();
      if (hadSearch) {
        // Synchronous inside cancelSearch: the engine is "ready" again before
        // any effect of the same commit (e.g. the opponent's turn) runs.
        void engineService.cancelSearch();
      }
    };
  }, [
    enabled,
    paused,
    fen,
    terminal,
    engineService,
    debounceMs,
    movetimeMs,
    depth,
  ]);

  let status: PositionEvaluationStatus;
  if (!enabled) {
    status = "off";
  } else if (terminal) {
    status = "terminal";
  } else if (paused) {
    status = "paused";
  } else if (snapshot.fen === fen && snapshot.failed) {
    status = "error";
  } else if (snapshot.fen === fen && snapshot.done) {
    status = "ready";
  } else {
    status = "analyzing";
  }

  return {
    // Keep the last known score while a new position is analysed so the bar
    // glides instead of snapping back to equal.
    score:
      status === "off"
        ? null
        : status === "terminal"
          ? terminalScore
          : snapshot.score,
    depth: snapshot.fen === fen ? snapshot.depth : null,
    status,
  };
}
