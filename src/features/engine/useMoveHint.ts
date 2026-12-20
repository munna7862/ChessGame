import { useCallback, useEffect, useRef, useState } from "react";
import type { EngineSearchInfo, EngineService } from "./types";
import { EngineSearchCancelledError } from "./types";
import { getSharedEngineService } from "./useEngineOpponent";
import type { ExplanationLine } from "../../domain/chess/moveExplanation";

/** A hint searches at full strength, up to this long and this deep (P13-S38). */
export const HINT_MOVETIME_MS = 1000;
export const HINT_DEPTH = 18;
export const HINT_MULTI_PV = 2;
export const HINT_SKILL_LEVEL = 20;

/** The engine's answer for one position. */
export interface MoveHintResult {
  readonly fen: string;
  /** The game and position it was asked for (`sessionId|fen`). */
  readonly key: string;
  readonly moveUci: string;
  /** Best first: the hinted line and, when there is one, the next best. */
  readonly lines: readonly ExplanationLine[];
}

export interface UseMoveHintOptions {
  /** The live position; a hint is only ever shown for this position. */
  readonly fen: string;
  /**
   * The game the position belongs to: a new game from the same position
   * drops the old game's hint.
   */
  readonly sessionId?: string | undefined;
  /** False clears any hint and cancels a search (game over, review, …). */
  readonly available: boolean;
  readonly engineService?: EngineService | undefined;
  /** Called once each time a hint is shown, before it renders. */
  readonly onShown?: ((result: MoveHintResult) => void) | undefined;
  /** Called when a requested hint could not be found (engine error). */
  readonly onFailed?: (() => void) | undefined;
}

export interface UseMoveHintReturn {
  /** The hint for the live position, or null. */
  readonly hint: MoveHintResult | null;
  /** True while the engine searches a requested hint. */
  readonly searching: boolean;
  /** Asks for a hint; pressed again while one shows, it clears it. */
  readonly toggleHint: () => void;
  readonly clearHint: () => void;
}

interface HintRequest {
  readonly fen: string;
  readonly key: string;
  readonly id: number;
}

/**
 * One-off hint search for the live position (P13-S38). It uses the shared
 * engine: callers pause the evaluation while `searching` is true, and only
 * ask while the engine opponent is not thinking. A hint asked for one
 * position is dropped when the position changes before the answer.
 */
export function useMoveHint({
  fen,
  sessionId = "",
  available,
  engineService: customEngineService,
  onShown,
  onFailed,
}: UseMoveHintOptions): UseMoveHintReturn {
  const engineService = customEngineService ?? getSharedEngineService();
  const [request, setRequest] = useState<HintRequest | null>(null);
  const [hint, setHint] = useState<MoveHintResult | null>(null);
  const nextId = useRef(0);
  const onShownRef = useRef(onShown);
  const onFailedRef = useRef(onFailed);
  useEffect(() => {
    onShownRef.current = onShown;
    onFailedRef.current = onFailed;
  }, [onShown, onFailed]);

  // A request or a hint for another position, or with hints unavailable, is
  // dropped (adjusting state during render, not in an effect).
  const key = `${sessionId}|${fen}`;
  const [seenKey, setSeenKey] = useState(key);
  const [seenAvailable, setSeenAvailable] = useState(available);
  if (seenKey !== key || seenAvailable !== available) {
    setSeenKey(key);
    setSeenAvailable(available);
    if (request !== null && (request.key !== key || !available)) {
      setRequest(null);
    }
    if (hint !== null && (hint.key !== key || !available)) {
      setHint(null);
    }
  }

  useEffect(() => {
    if (request === null) return;
    let cancelled = false;
    let ownsSearch = false;
    const latest = new Map<number, EngineSearchInfo>();
    let unsubscribe: (() => void) | null = null;

    const run = async (): Promise<void> => {
      try {
        // A hint asked while the engine is still starting waits for it.
        if (
          engineService.state === "idle" ||
          engineService.state === "starting"
        ) {
          await engineService.init();
        }
        if (cancelled || engineService.state !== "ready") {
          if (!cancelled) {
            setRequest(null);
            onFailedRef.current?.();
          }
          return;
        }
        ownsSearch = true;
        unsubscribe = engineService.onEvaluationInfo((info) => {
          if (cancelled || !info.pv || info.pv.length === 0) return;
          latest.set(info.multipv ?? 1, info);
        });
        const result = await engineService.searchBestMove({
          fen: request.fen,
          skillLevel: HINT_SKILL_LEVEL,
          multiPv: HINT_MULTI_PV,
          movetimeMs: HINT_MOVETIME_MS,
          depth: HINT_DEPTH,
          capDepth: true,
        });
        ownsSearch = false;
        if (cancelled) return;
        const lines: ExplanationLine[] = [];
        for (const rank of [1, 2]) {
          const info = latest.get(rank);
          if (info?.pv) {
            lines.push({
              pv: [...info.pv],
              ...(info.scoreCp !== undefined ? { scoreCp: info.scoreCp } : {}),
              ...(info.mate !== undefined ? { mate: info.mate } : {}),
            });
          }
        }
        // The best move is the hint, even if the line info is missing.
        if (lines.length === 0 || lines[0]!.pv[0] !== result.bestMoveUci) {
          lines.unshift({
            pv: [result.bestMoveUci],
            ...(result.scoreCp !== undefined
              ? { scoreCp: result.scoreCp }
              : {}),
            ...(result.mateIn !== undefined ? { mate: result.mateIn } : {}),
          });
        }
        setRequest(null);
        if (result.bestMoveUci === "(none)") return;
        const shown: MoveHintResult = {
          fen: request.fen,
          key: request.key,
          moveUci: result.bestMoveUci,
          lines: lines.slice(0, 2),
        };
        onShownRef.current?.(shown);
        setHint(shown);
      } catch (err) {
        ownsSearch = false;
        // This effect was replaced (new position, hint cleared, …): the
        // newer state owns the request.
        if (cancelled) return;
        // Still the live request: drop it so Hint and the evaluation are
        // free again. A search the engine cancelled itself (another caller
        // took the engine) is no failure to report (Kira's review of #115).
        setRequest((current) => (current?.id === request.id ? null : current));
        if (err instanceof EngineSearchCancelledError) return;
        onFailedRef.current?.();
      } finally {
        if (unsubscribe) {
          unsubscribe();
          unsubscribe = null;
        }
      }
    };

    void run();

    return () => {
      cancelled = true;
      if (unsubscribe) {
        unsubscribe();
        unsubscribe = null;
      }
      if (ownsSearch) {
        ownsSearch = false;
        // Synchronous inside cancelSearch: the engine is ready again before
        // the next effect of the same commit runs.
        void engineService.cancelSearch();
      }
    };
  }, [request, engineService]);

  const toggleHint = useCallback(() => {
    if (!available) return;
    if (hint !== null && hint.key === key) {
      setHint(null);
      return;
    }
    if (request !== null) return;
    nextId.current += 1;
    setRequest({ fen, key, id: nextId.current });
  }, [available, hint, fen, key, request]);

  const clearHint = useCallback(() => {
    setHint(null);
    setRequest(null);
  }, []);

  return {
    hint: hint !== null && hint.key === key && available ? hint : null,
    searching: request !== null && request.key === key && available,
    toggleHint,
    clearHint,
  };
}
