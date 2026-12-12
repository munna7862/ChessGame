import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createAdapterForFen } from "../../domain/chess/adapters/variantAdapter";
import type { Move } from "../../domain/chess/types";
import {
  EngineSearchCancelledError,
  type EngineService,
} from "../engine/types";
import {
  normalizeEngineScore,
  sideToMoveFromFen,
} from "../engine/evaluationScore";
import { parseUciMoveToInput } from "../engine/uciProtocol";
import { getSharedEngineService } from "../engine/useEngineOpponent";
import {
  EVAL_SKILL_LEVEL,
  EVAL_WATCHDOG_GRACE_MS,
  getTerminalScore,
} from "../engine/usePositionEvaluation";
import {
  buildGameAnalysis,
  type GameAnalysisReport,
  type PositionAnalysis,
} from "./moveClassification";

/** Search time per position: about 25 seconds for a 40-move game. */
export const ANALYSIS_MOVETIME_MS = 300;
export const ANALYSIS_DEPTH = 14;

export type GameAnalysisStatus = "idle" | "running" | "done" | "error";

export interface UseGameAnalysisOptions {
  readonly moveHistory: readonly Move[];
  /** False while the engine opponent may need the engine; stops a running analysis. */
  readonly available: boolean;
  readonly engineService?: EngineService | undefined;
  readonly movetimeMs?: number | undefined;
  readonly depth?: number | undefined;
}

export interface UseGameAnalysisReturn {
  readonly status: GameAnalysisStatus;
  /** Positions evaluated so far and in total (moves + 1). */
  readonly analysed: number;
  readonly total: number;
  readonly report: GameAnalysisReport | null;
  readonly start: () => void;
  readonly cancel: () => void;
}

interface AnalysisState {
  readonly key: string;
  readonly status: GameAnalysisStatus;
  readonly analysed: number;
  readonly report: GameAnalysisReport | null;
}

interface RunHandle {
  cancelled: boolean;
  searching: boolean;
}

function historyKeyOf(moveHistory: readonly Move[]): string {
  return `${moveHistory[0]?.beforeFen ?? ""}|${moveHistory
    .map((move) => move.lan)
    .join(" ")}`;
}

function bestMoveSan(fen: string, uci: string): string | undefined {
  const input = parseUciMoveToInput(uci);
  if (!input) return undefined;
  try {
    const result = createAdapterForFen(fen).makeMove(input);
    return result.success ? result.data.san : undefined;
  } catch {
    return undefined;
  }
}

/**
 * On-demand analysis of a whole game with the shared engine: every position is
 * searched once, in order, then each move is scored by how much winning
 * chance it gave up. Any change to the game, or the engine opponent needing
 * the engine, stops the run at once.
 */
export function useGameAnalysis({
  moveHistory,
  available,
  engineService: customEngineService,
  movetimeMs = ANALYSIS_MOVETIME_MS,
  depth = ANALYSIS_DEPTH,
}: UseGameAnalysisOptions): UseGameAnalysisReturn {
  const engineService = customEngineService ?? getSharedEngineService();
  const historyKey = useMemo(() => historyKeyOf(moveHistory), [moveHistory]);
  const [state, setState] = useState<AnalysisState>({
    key: "",
    status: "idle",
    analysed: 0,
    report: null,
  });
  const runRef = useRef<RunHandle | null>(null);

  const stopRun = useCallback((): void => {
    const run = runRef.current;
    if (!run) return;
    run.cancelled = true;
    runRef.current = null;
    if (run.searching) {
      run.searching = false;
      // Synchronous inside cancelSearch, so the engine is free again before
      // any effect of the same commit (e.g. the opponent's turn) runs.
      void engineService.cancelSearch();
    }
    setState((prev) =>
      prev.status === "running"
        ? { ...prev, status: "idle", analysed: 0 }
        : prev
    );
  }, [engineService]);

  useEffect(() => stopRun, [historyKey, available, stopRun]);

  const start = useCallback((): void => {
    if (!available || moveHistory.length === 0 || runRef.current) {
      return;
    }
    const key = historyKey;
    const moves = moveHistory;
    const run: RunHandle = { cancelled: false, searching: false };
    runRef.current = run;
    setState({ key, status: "running", analysed: 0, report: null });

    const fens = [
      (moves[0] as Move).beforeFen,
      ...moves.map((move) => move.afterFen),
    ];

    const finish = (next: Omit<AnalysisState, "key">): void => {
      if (run.cancelled) return;
      runRef.current = null;
      setState({ key, ...next });
    };

    const analysePosition = async (
      fen: string
    ): Promise<PositionAnalysis | null> => {
      const terminal = getTerminalScore(fen);
      if (terminal) {
        return { score: terminal };
      }
      if (engineService.state === "idle") {
        await engineService.init();
      }
      if (run.cancelled) return null;
      if (
        engineService.state === "thinking" ||
        engineService.state === "stopping"
      ) {
        // A paused evaluation search may still be finishing; analysis owns
        // the engine while it runs.
        await engineService.cancelSearch();
      }
      if (run.cancelled || engineService.state !== "ready") {
        throw new Error(`engine ${engineService.state}`);
      }

      let timedOut = false;
      run.searching = true;
      const watchdog = setTimeout(() => {
        if (run.searching && !run.cancelled) {
          timedOut = true;
          run.searching = false;
          void engineService.cancelSearch();
        }
      }, movetimeMs + EVAL_WATCHDOG_GRACE_MS);
      try {
        const result = await engineService.searchBestMove({
          fen,
          depth,
          movetimeMs,
          skillLevel: EVAL_SKILL_LEVEL,
        });
        const score = normalizeEngineScore(
          { scoreCp: result.scoreCp, mate: result.mateIn },
          sideToMoveFromFen(fen)
        );
        if (!score) {
          throw new Error("engine returned no score");
        }
        return {
          score,
          bestMoveUci: result.bestMoveUci,
          bestMoveSan: bestMoveSan(fen, result.bestMoveUci),
        };
      } catch (err) {
        if (err instanceof EngineSearchCancelledError && !timedOut) {
          return null;
        }
        throw err;
      } finally {
        clearTimeout(watchdog);
        run.searching = false;
      }
    };

    const runAll = async (): Promise<void> => {
      const positions: PositionAnalysis[] = [];
      try {
        for (const fen of fens) {
          const position = await analysePosition(fen);
          if (run.cancelled || !position) return;
          positions.push(position);
          setState((prev) =>
            prev.key === key && prev.status === "running"
              ? { ...prev, analysed: positions.length }
              : prev
          );
        }
        const report = buildGameAnalysis(moves, positions);
        finish(
          report
            ? { status: "done", analysed: positions.length, report }
            : { status: "error", analysed: positions.length, report: null }
        );
      } catch {
        finish({ status: "error", analysed: positions.length, report: null });
      }
    };

    void runAll();
  }, [available, moveHistory, historyKey, engineService, movetimeMs, depth]);

  const current = state.key === historyKey;
  return {
    status: current ? state.status : "idle",
    analysed: current ? state.analysed : 0,
    total: moveHistory.length + 1,
    report: current ? state.report : null,
    start,
    cancel: stopRun,
  };
}
