import { z } from "zod";

/**
 * Lifecycle states of the chess engine subsystem.
 */
export type EngineLifecycleState =
  | "idle"
  | "starting"
  | "ready"
  | "thinking"
  | "stopping"
  | "error"
  | "disposed";

/**
 * Standard configuration options for the chess engine.
 */
export interface EngineConfig {
  readonly threads: number;
  readonly hashSizeMb: number;
  readonly skillLevel: number;
  readonly multiPv?: number | undefined;
}

export const DEFAULT_ENGINE_CONFIG: EngineConfig = {
  threads: 1,
  hashSizeMb: 16,
  skillLevel: 10,
  multiPv: 1,
};

/**
 * Options provided when requesting a best-move search.
 */
export interface EngineSearchOptions {
  readonly fen: string;
  readonly depth?: number | undefined;
  readonly movetimeMs?: number | undefined;
  readonly skillLevel?: number | undefined;
  /**
   * Plays at this Stockfish Elo (UCI_LimitStrength on) instead of a skill
   * level. Searches without it run at full strength or their skill level,
   * with UCI_LimitStrength off (P13-S37).
   */
  readonly elo?: number | undefined;
  /**
   * Bounds the search by `depth` as well as `movetimeMs`, whichever comes
   * first. Without it a search with a move time ignores its depth, as the
   * levels always have. Elo searches are always bounded (P13-S38).
   */
  readonly capDepth?: boolean | undefined;
  readonly sessionId?: string | undefined;
  /** Number of lines to search (UCI MultiPV). Defaults to 1. */
  readonly multiPv?: number | undefined;
  /**
   * Search under Chess960 castling rules (UCI_Chess960). When left out, the
   * engine service turns it on for positions whose castling rights need it.
   */
  readonly chess960?: boolean | undefined;
}

/**
 * Real-time evaluation info streamed during engine thinking.
 */
export interface EngineSearchInfo {
  readonly searchToken: string;
  readonly depth: number;
  readonly scoreCp?: number | undefined;
  readonly mate?: number | undefined;
  readonly nodes?: number | undefined;
  readonly nps?: number | undefined;
  readonly timeMs?: number | undefined;
  readonly pv?: readonly string[] | undefined;
  /** 1-based line number when several lines are searched (MultiPV). */
  readonly multipv?: number | undefined;
}

/**
 * Final evaluation and best-move result returned when search completes.
 */
export interface EngineEvaluationResult {
  readonly searchToken: string;
  readonly bestMoveUci: string;
  readonly ponderMoveUci?: string | undefined;
  readonly depth?: number | undefined;
  readonly scoreCp?: number | undefined;
  readonly mateIn?: number | undefined;
}

// ---------------------------------------------------------------------------
// Worker Request & Response Zod Schemas
// ---------------------------------------------------------------------------

/** Most engine lines a single search may request. */
export const MAX_MULTI_PV = 5;

/** Stockfish 19's UCI_Elo range (`src/search.h`, `Skill::LowestElo`/`HighestElo`). */
export const ENGINE_ELO_MIN = 1320;
export const ENGINE_ELO_MAX = 3190;

/** A `bestmove` with no move, sent for a mated or stalemated side. */
export const NO_BEST_MOVE = "(none)";

export const EngineWorkerRequestSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("INIT"),
    config: z
      .object({
        threads: z.number().int().min(1).optional(),
        hashSizeMb: z.number().int().min(1).max(1024).optional(),
        skillLevel: z.number().int().min(0).max(20).optional(),
        multiPv: z.number().int().min(1).optional(),
      })
      .optional(),
  }),
  z.object({
    type: z.literal("SET_OPTION"),
    name: z.string().min(1),
    value: z.union([z.string(), z.number(), z.boolean()]),
  }),
  z.object({
    type: z.literal("NEW_GAME"),
  }),
  z.object({
    type: z.literal("SEARCH"),
    request: z.object({
      searchToken: z.string().min(1),
      sessionId: z.string().optional(),
      fen: z.string().min(1),
      depth: z.number().int().min(1).optional(),
      movetimeMs: z.number().int().min(1).optional(),
      skillLevel: z.number().int().min(0).max(20).optional(),
      elo: z.number().int().min(ENGINE_ELO_MIN).max(ENGINE_ELO_MAX).optional(),
      capDepth: z.boolean().optional(),
      multiPv: z.number().int().min(1).max(MAX_MULTI_PV).optional(),
      chess960: z.boolean().optional(),
    }),
  }),
  z.object({
    type: z.literal("STOP"),
  }),
  z.object({
    type: z.literal("TERMINATE"),
  }),
]);

export type EngineWorkerRequest = z.infer<typeof EngineWorkerRequestSchema>;

export const EngineWorkerResponseSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("READY"),
    engineName: z.string().optional(),
  }),
  z.object({
    type: z.literal("SEARCH_INFO"),
    searchToken: z.string().min(1),
    depth: z.number().int().min(0),
    scoreCp: z.number().int().optional(),
    mate: z.number().int().optional(),
    nodes: z.number().int().min(0).optional(),
    nps: z.number().int().min(0).optional(),
    timeMs: z.number().int().min(0).optional(),
    pv: z.array(z.string()).optional(),
    multipv: z.number().int().min(1).optional(),
  }),
  z.object({
    type: z.literal("BEST_MOVE"),
    searchToken: z.string().min(1),
    // "(none)" when the side to move is mated or stalemated.
    uciMove: z.union([z.string().min(4).max(5), z.literal(NO_BEST_MOVE)]),
    ponderMove: z.string().min(4).max(5).optional(),
  }),
  z.object({
    type: z.literal("STOPPED"),
    searchToken: z.string().min(1),
  }),
  z.object({
    type: z.literal("ERROR"),
    message: z.string(),
    fatal: z.boolean().optional(),
  }),
]);

export type EngineWorkerResponse = z.infer<typeof EngineWorkerResponseSchema>;

// ---------------------------------------------------------------------------
// Error Hierarchy
// ---------------------------------------------------------------------------

export class EngineError extends Error {
  public readonly code: string;

  constructor(message: string, code: string) {
    super(message);
    this.name = "EngineError";
    this.code = code;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class EngineNotReadyError extends EngineError {
  constructor(currentState: EngineLifecycleState) {
    super(
      `Engine is not ready for search. Current state: ${currentState}`,
      "ENGINE_NOT_READY"
    );
    this.name = "EngineNotReadyError";
    Object.setPrototypeOf(this, EngineNotReadyError.prototype);
  }
}

export class EngineSearchCancelledError extends EngineError {
  public readonly searchToken: string;

  constructor(searchToken: string) {
    super(
      `Engine search was cancelled for token: ${searchToken}`,
      "SEARCH_CANCELLED"
    );
    this.name = "EngineSearchCancelledError";
    this.searchToken = searchToken;
    Object.setPrototypeOf(this, EngineSearchCancelledError.prototype);
  }
}

export class EngineFatalError extends EngineError {
  constructor(message: string) {
    super(`Engine fatal error: ${message}`, "ENGINE_FATAL");
    this.name = "EngineFatalError";
    Object.setPrototypeOf(this, EngineFatalError.prototype);
  }
}

export class EngineDisposedError extends EngineError {
  constructor() {
    super(
      "Engine has been disposed and cannot accept requests",
      "ENGINE_DISPOSED"
    );
    this.name = "EngineDisposedError";
    Object.setPrototypeOf(this, EngineDisposedError.prototype);
  }
}

export class EngineTimeoutError extends EngineError {
  constructor(timeoutMs: number) {
    super(`Engine operation timed out after ${timeoutMs}ms`, "ENGINE_TIMEOUT");
    this.name = "EngineTimeoutError";
    Object.setPrototypeOf(this, EngineTimeoutError.prototype);
  }
}

// ---------------------------------------------------------------------------
// Engine Service Interface
// ---------------------------------------------------------------------------

export interface EngineService {
  /**
   * Current lifecycle state of the engine.
   */
  readonly state: EngineLifecycleState;

  /**
   * Returns the current lifecycle state.
   */
  getState(): EngineLifecycleState;

  /**
   * Initializes the engine worker and waits until the engine is in 'ready' state.
   */
  init(config?: Partial<EngineConfig>): Promise<void>;

  /**
   * Applies runtime engine configuration options.
   */
  setOptions(config: Partial<EngineConfig>): Promise<void>;

  /**
   * Dispatches a new game signal to the engine.
   */
  notifyNewGame(): Promise<void>;

  /**
   * Starts a best-move search on the given position.
   */
  searchBestMove(options: EngineSearchOptions): Promise<EngineEvaluationResult>;

  /**
   * Immediately stops any in-progress search calculation and invalidates the active search token.
   */
  cancelSearch(): Promise<void>;

  /**
   * Resets or restarts the engine from an error or uninitialized state.
   */
  reset(config?: Partial<EngineConfig>): Promise<void>;

  /**
   * Ends the worker of an engine that has nothing to do, to free its memory
   * (P14-S04). The next init() starts a new one.
   */
  release?(): void;

  /**
   * Disposes of the engine worker, aborts pending operations, and cleans up all listeners.
   */
  dispose(): void;

  /**
   * Subscribes to engine lifecycle state changes.
   * Returns an unsubscribe function.
   */
  onStateChange(listener: (state: EngineLifecycleState) => void): () => void;

  /**
   * Subscribes to real-time search evaluation info updates.
   * Returns an unsubscribe function.
   */
  onEvaluationInfo(listener: (info: EngineSearchInfo) => void): () => void;
}

// ---------------------------------------------------------------------------
// Engine Position Synchronization Types & Interface
// ---------------------------------------------------------------------------

export type EngineSyncStatus =
  "idle" | "syncing" | "analyzing" | "cancelled" | "error";

export interface PositionSyncOptions {
  readonly depth?: number | undefined;
  readonly movetimeMs?: number | undefined;
  readonly skillLevel?: number | undefined;
  readonly autoAnalyze?: boolean | undefined;
  readonly fen?: string | undefined;
  readonly sessionId?: string | undefined;
}

export interface SynchronizedEvalInfo {
  readonly sessionId: string;
  readonly epoch: number;
  readonly fen: string;
  readonly searchToken: string;
  readonly depth: number;
  readonly scoreCp?: number | undefined;
  readonly mate?: number | undefined;
  readonly nodes?: number | undefined;
  readonly nps?: number | undefined;
  readonly timeMs?: number | undefined;
  readonly pv?: readonly string[] | undefined;
  readonly bestMoveUci?: string | undefined;
}

export interface IEnginePositionSynchronizer {
  readonly status: EngineSyncStatus;
  readonly currentSessionId: string | null;
  readonly currentEpoch: number;
  readonly currentFen: string | null;

  getStatus(): EngineSyncStatus;
  syncPosition(
    options?: PositionSyncOptions
  ): Promise<EngineEvaluationResult | null>;
  cancelActiveSync(): Promise<void>;
  notifyNewGame(sessionId?: string): Promise<void>;
  reset(sessionId?: string, config?: Partial<EngineConfig>): Promise<void>;
  dispose(): void;

  onStatusChange(listener: (status: EngineSyncStatus) => void): () => void;
  onSynchronizedEval(
    listener: (info: SynchronizedEvalInfo) => void
  ): () => void;
  onSynchronizedBestMove(
    listener: (result: EngineEvaluationResult) => void
  ): () => void;
}
