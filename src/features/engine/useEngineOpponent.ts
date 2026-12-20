import { useState, useEffect, useRef, useCallback } from "react";
import type { EngineService, EngineLifecycleState } from "./types";
import { EngineSearchCancelledError } from "./types";
import { StockfishWorkerBridge } from "./StockfishWorkerBridge";
import { EngineServiceImpl } from "./EngineServiceImpl";
import {
  ELO_MIN_REPLY_MS,
  buildEngineStrengthSearchOptions,
  engineStrengthOf,
  getEngineDifficultyConfig,
} from "./difficulty";
import { parseUciMoveToInput } from "./uciProtocol";
import { engineDiagnostics } from "./engineDiagnostics";
import type { IGameSessionController, GameSessionState } from "../game/types";
import type { MoveInput } from "../../domain/chess/types";

let sharedEngineService: EngineService | null = null;

/**
 * Returns the default shared EngineService singleton.
 */
export function getSharedEngineService(): EngineService {
  if (!sharedEngineService) {
    sharedEngineService = new EngineServiceImpl(
      () => new StockfishWorkerBridge()
    );
  }
  return sharedEngineService;
}

/**
 * Overrides the shared EngineService singleton (useful for deterministic testing).
 */
export function setSharedEngineService(service: EngineService | null): void {
  sharedEngineService = service;
}

export interface UseEngineOpponentOptions {
  readonly sessionController: IGameSessionController;
  readonly sessionState: GameSessionState;
  readonly engineService?: EngineService | undefined;
  readonly enabled?: boolean | undefined;
  readonly onEngineError?: ((error: Error) => void) | undefined;
  readonly clockRemainingMs?: number | undefined;
  readonly clockIncrementMs?: number | undefined;
  /**
   * While true, no search starts, a running search is cancelled and its
   * result is never played. Used to pause a Computer vs Computer game.
   */
  readonly paused?: boolean | undefined;
  /**
   * Shortest gap, in ms, between an engine's turn starting and its search
   * starting, so the moves of a Computer vs Computer game can be followed.
   * Read when a turn starts: a change applies from the next move. 0 (the
   * default) searches at once, as in Human vs Computer.
   */
  readonly moveDelayMs?: number | undefined;
  /**
   * Source of numbers in [0, 1) for a level's random moves. Defaults to
   * Math.random; tests pass a fixed sequence.
   */
  readonly random?: (() => number) | undefined;
}

/**
 * The move a level plays: with its preset's chance a random legal move,
 * otherwise Stockfish's (P13-S37, CHK-04). Elo opponents always play
 * Stockfish's move.
 */
export function chooseLevelMove(
  engineMove: MoveInput | null,
  randomMoveRate: number,
  legalMoves: readonly MoveInput[],
  random: () => number
): MoveInput | null {
  if (randomMoveRate <= 0 || legalMoves.length === 0) return engineMove;
  if (random() >= randomMoveRate) return engineMove;
  const index = Math.min(
    legalMoves.length - 1,
    Math.floor(random() * legalMoves.length)
  );
  return legalMoves[index] ?? engineMove;
}

export interface UseEngineOpponentReturn {
  readonly isEngineThinking: boolean;
  readonly isEngineTurn: boolean;
  readonly engineState: EngineLifecycleState;
  readonly engineError: Error | null;
  readonly cancelThinking: () => Promise<void>;
  /**
   * Looks at the turn again, as after a move: an engine to move gets a new
   * search after its delay. Call it when the game was replaced by one that
   * may look the same, such as a FEN reloaded as it was, since a cancelled
   * search is not restarted while the game has not changed.
   */
  readonly restartTurn: () => void;
  readonly restartEngine: () => Promise<void>;
  readonly continueAsTwoPlayers: () => void;
  readonly clearError: () => void;
}

/**
 * React hook coordinating the automated engine opponent lifecycle in Human vs Computer games.
 * Adheres strictly to INV-HVC-01 through INV-HVC-09 and INV-EFR-01 through INV-EFR-06.
 */
export function useEngineOpponent({
  sessionController,
  sessionState,
  engineService: customEngineService,
  enabled = true,
  onEngineError,
  clockRemainingMs,
  clockIncrementMs,
  paused = false,
  moveDelayMs = 0,
  random = Math.random,
}: UseEngineOpponentOptions): UseEngineOpponentReturn {
  const engineService = customEngineService ?? getSharedEngineService();

  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [engineState, setEngineState] = useState<EngineLifecycleState>(
    engineService.state
  );
  const [engineError, setEngineError] = useState<Error | null>(null);
  // Changing it makes the turn effect run again for an unchanged game.
  const [turnRevision, setTurnRevision] = useState<number>(0);

  const isMountedRef = useRef<boolean>(true);

  // Subscribe to engine lifecycle state changes
  useEffect(() => {
    isMountedRef.current = true;
    const unsubscribe = engineService.onStateChange((state) => {
      if (isMountedRef.current) {
        setEngineState(state);
        if (state === "error") {
          setIsSearching(false);
          const err = new Error(
            "The chess engine encountered an unexpected error and stopped responding."
          );
          setEngineError((prev) => prev ?? err);
        } else if (state === "ready" || state === "idle") {
          setEngineError(null);
        }
      }
    });

    return () => {
      isMountedRef.current = false;
      unsubscribe();
    };
  }, [engineService]);

  const activePlayer = sessionState.players[sessionState.turn];
  const isEngineTurn =
    !sessionState.isGameOver && activePlayer.type === "engine";

  const isEngineThinking =
    isSearching && !paused && isEngineTurn && engineState !== "error";

  const moveDelayMsRef = useRef(moveDelayMs);
  useEffect(() => {
    moveDelayMsRef.current = moveDelayMs;
  }, [moveDelayMs]);

  const randomRef = useRef(random);
  useEffect(() => {
    randomRef.current = random;
  }, [random]);

  // Pausing stops a running search at once, so the engine frees the CPU.
  // The ref holds the id of the turn whose search is running, if any.
  const searchInFlightRef = useRef<number | null>(null);
  const turnRunIdRef = useRef<number>(0);
  useEffect(() => {
    if (paused && searchInFlightRef.current !== null) {
      void engineService.cancelSearch();
    }
  }, [paused, engineService]);

  // Stops the opponent's own search only. The engine is shared, so when the
  // opponent is not searching, the running search belongs to the
  // evaluation bar or engine lines, which must keep it (P13-S37: a New Game
  // from the same position otherwise left the bar analysing forever).
  const cancelThinking = useCallback(async () => {
    if (isMountedRef.current) {
      setIsSearching(false);
    }
    if (searchInFlightRef.current === null) {
      return;
    }
    await engineService.cancelSearch();
  }, [engineService]);

  const restartTurn = useCallback(() => {
    if (isMountedRef.current) {
      setTurnRevision((prev) => prev + 1);
    }
  }, []);

  const restartEngine = useCallback(async () => {
    if (isMountedRef.current) {
      setEngineError(null);
      setIsSearching(false);
    }
    try {
      await engineService.reset();
      if (isMountedRef.current) {
        setTurnRevision((prev) => prev + 1);
      }
    } catch (err) {
      const errorObj =
        err instanceof Error ? err : new Error("Failed to restart engine");
      if (isMountedRef.current) {
        setEngineError(errorObj);
      }
      if (onEngineError) {
        onEngineError(errorObj);
      }
    }
  }, [engineService, onEngineError]);

  const continueAsTwoPlayers = useCallback(() => {
    if (isMountedRef.current) {
      setEngineError(null);
      setIsSearching(false);
    }
    void engineService.cancelSearch();

    engineDiagnostics.log(
      "FALLBACK_2P",
      "User opted to continue game in two-player mode after engine error",
      { sessionId: sessionState.id }
    );

    const currentPlayers = sessionState.players;
    const updatedW =
      currentPlayers.w.type === "engine"
        ? { ...currentPlayers.w, type: "human" as const }
        : currentPlayers.w;
    const updatedB =
      currentPlayers.b.type === "engine"
        ? { ...currentPlayers.b, type: "human" as const }
        : currentPlayers.b;

    sessionController.updateGameMode("human_vs_human", {
      w: updatedW,
      b: updatedB,
    });
  }, [engineService, sessionController, sessionState.id, sessionState.players]);

  const clearError = useCallback(() => {
    setEngineError(null);
  }, []);

  const clockRemainingMsRef = useRef(clockRemainingMs);
  useEffect(() => {
    clockRemainingMsRef.current = clockRemainingMs;
  }, [clockRemainingMs]);

  const clockIncrementMsRef = useRef(clockIncrementMs);
  useEffect(() => {
    clockIncrementMsRef.current = clockIncrementMs;
  }, [clockIncrementMs]);

  // Main turn-triggering effect
  useEffect(() => {
    if (!enabled || !isEngineTurn || paused) {
      return;
    }

    let isCancelled = false;
    let delayTimer: ReturnType<typeof setTimeout> | null = null;
    turnRunIdRef.current += 1;
    const runId = turnRunIdRef.current;

    const executeEngineTurn = async () => {
      try {
        if (!isMountedRef.current || isCancelled) {
          return;
        }

        setIsSearching(true);
        searchInFlightRef.current = runId;

        if (engineService.state !== "ready") {
          await engineService.init();
        }

        if (!isMountedRef.current || isCancelled) {
          return;
        }

        // The player's strength: an Elo when it has one, otherwise its
        // level. An Elo player never falls back to a level (P13-S37).
        const strength = engineStrengthOf({
          difficulty: activePlayer.difficulty,
          elo: activePlayer.elo,
        });

        const isTimed = Boolean(
          sessionState.timeControl && sessionState.timeControl.type !== "none"
        );
        const currentFen = sessionController.exportFen();
        const sessionId = sessionState.id;
        const searchOptions = buildEngineStrengthSearchOptions({
          strength,
          fen: currentFen,
          sessionId,
          remainingMs: clockRemainingMsRef.current,
          incrementMs:
            clockIncrementMsRef.current ??
            sessionState.timeControl?.incrementMs ??
            0,
          isTimedGame: isTimed,
        });

        const searchStartedAt = Date.now();
        const result = await engineService.searchBestMove(searchOptions);

        if (!isMountedRef.current || isCancelled) {
          return;
        }

        // A low Elo finds its move almost at once; in an untimed game with
        // no playback delay it waits as long as Level 1 would (P13-S37).
        if (
          strength.kind === "elo" &&
          !isTimed &&
          moveDelayMsRef.current <= 0
        ) {
          const waitMs = ELO_MIN_REPLY_MS - (Date.now() - searchStartedAt);
          if (waitMs > 0) {
            await new Promise<void>((resolve) => {
              setTimeout(resolve, waitMs);
            });
            if (!isMountedRef.current || isCancelled) {
              return;
            }
          }
        }

        // Verify session is still active and valid before committing move (REQ-AI-CLK-04)
        const currentSession = sessionController.getState();
        if (
          !currentSession.isGameOver &&
          currentSession.id === sessionId &&
          currentSession.turn === sessionState.turn
        ) {
          const engineMove = parseUciMoveToInput(result.bestMoveUci);
          const moveInput =
            strength.kind === "level"
              ? chooseLevelMove(
                  engineMove,
                  getEngineDifficultyConfig(strength.level).randomMoveRate,
                  sessionController.getLegalMoves().map((move) => ({
                    from: move.from,
                    to: move.to,
                    ...(move.promotion ? { promotion: move.promotion } : {}),
                  })),
                  randomRef.current
                )
              : engineMove;
          if (moveInput) {
            sessionController.makeMove(moveInput);
          }
        }
      } catch (err) {
        if (err instanceof EngineSearchCancelledError) {
          return;
        }

        if (isMountedRef.current && !isCancelled) {
          const errorObj = err instanceof Error ? err : new Error(String(err));
          setEngineError(errorObj);
          if (onEngineError) {
            onEngineError(errorObj);
          }
        }
      } finally {
        // The run that started a search clears the flag when that search
        // ends, even once a pause or a new turn has cancelled the run, so a
        // cancelled search never shows as thinking. A newer run's search
        // keeps it.
        if (searchInFlightRef.current === runId) {
          searchInFlightRef.current = null;
          if (isMountedRef.current) {
            setIsSearching(false);
          }
        }
      }
    };

    const delayMs = moveDelayMsRef.current;
    if (delayMs > 0) {
      delayTimer = setTimeout(() => {
        delayTimer = null;
        void executeEngineTurn();
      }, delayMs);
    } else {
      void executeEngineTurn();
    }

    return () => {
      isCancelled = true;
      if (delayTimer !== null) {
        clearTimeout(delayTimer);
      }
    };
  }, [
    enabled,
    paused,
    isEngineTurn,
    sessionState.id,
    sessionState.position.fen,
    sessionState.turn,
    sessionState.timeControl,
    activePlayer.difficulty,
    activePlayer.elo,
    turnRevision,
    engineService,
    sessionController,
    onEngineError,
  ]);

  return {
    isEngineThinking,
    isEngineTurn,
    engineState,
    engineError,
    cancelThinking,
    restartTurn,
    restartEngine,
    continueAsTwoPlayers,
    clearError,
  };
}
