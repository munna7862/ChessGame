import type {
  EngineWorkerBridge,
  EngineWorkerMessageHandler,
  EngineWorkerErrorHandler,
} from "./workerBridge";
import type {
  EngineWorkerRequest,
  EngineWorkerResponse,
  EngineConfig,
} from "./types";
import {
  formatUci,
  formatIsReady,
  formatUciNewGame,
  formatSetOption,
  formatPosition,
  formatGo,
  formatStop,
  formatQuit,
  parseUciLine,
} from "./uciProtocol";

/**
 * Minimal WebWorker contract required by StockfishWorkerBridge.
 */
export interface IWorkerLike {
  postMessage(message: unknown): void;
  addEventListener(
    type: string,
    listener: (event: MessageEvent | ErrorEvent) => void
  ): void;
  removeEventListener(
    type: string,
    listener: (event: MessageEvent | ErrorEvent) => void
  ): void;
  terminate(): void;
}

/**
 * The vendored engine: Stockfish 19 Lite, single-threaded WebAssembly
 * (docs/engine/stockfish_vendor.md). The script fetches the `.wasm` of the
 * same name from the same folder.
 */
export const STOCKFISH_WORKER_SCRIPT =
  "/vendor/stockfish/stockfish-19-lite-single.js";

/**
 * Factory creating default browser Worker loading the vendored Stockfish build.
 */
export function createDefaultStockfishWorker(): IWorkerLike {
  if (typeof Worker === "undefined") {
    throw new Error("WebWorker is not available in current environment");
  }

  return new Worker(STOCKFISH_WORKER_SCRIPT);
}

type HandshakeStage =
  | "UNINITIALIZED"
  | "WAITING_UCIOK"
  | "SETTING_OPTIONS"
  | "WAITING_READYOK"
  | "READY";

/**
 * Concrete EngineWorkerBridge wrapping Stockfish WASM/JS WebWorker with UCI protocol.
 */
export class StockfishWorkerBridge implements EngineWorkerBridge {
  private worker: IWorkerLike | null = null;
  private readonly workerFactory: () => IWorkerLike;
  private readonly messageHandlers = new Set<EngineWorkerMessageHandler>();
  private readonly errorHandlers = new Set<EngineWorkerErrorHandler>();
  private handshakeStage: HandshakeStage = "UNINITIALIZED";
  private pendingInitConfig: EngineConfig | null = null;
  private activeSearchToken: string | null = null;
  private cancelledSearchToken: string | null = null;
  /**
   * Tokens of stopped searches whose `bestmove` the engine has not sent yet,
   * oldest first. UCI answers every `go` with exactly one `bestmove`, so until
   * these drain, worker output belongs to a stopped search even if a new
   * search was already dispatched.
   */
  private stoppedSearchTokens: string[] = [];
  /** MultiPV value the engine currently has, so searches only change it when needed. */
  private currentMultiPv = 1;
  private currentChess960 = false;
  /** UCI_LimitStrength as the engine has it (Stockfish's default is off). */
  private currentLimitStrength = false;
  /** UCI_Elo last sent, or null when none was sent since the engine started. */
  private currentElo: number | null = null;

  private readonly boundOnMessage: (e: MessageEvent | ErrorEvent) => void;
  private readonly boundOnError: (e: MessageEvent | ErrorEvent) => void;
  private readonly boundOnMessageError: (e: MessageEvent | ErrorEvent) => void;

  constructor(workerOrFactory?: IWorkerLike | (() => IWorkerLike)) {
    if (typeof workerOrFactory === "function") {
      this.workerFactory = workerOrFactory;
    } else if (workerOrFactory) {
      this.workerFactory = () => workerOrFactory;
    } else {
      this.workerFactory = createDefaultStockfishWorker;
    }

    this.boundOnMessage = (e) => this.handleWorkerMessage(e as MessageEvent);
    this.boundOnError = (e) => this.handleWorkerError(e as ErrorEvent);
    this.boundOnMessageError = (e) => this.handleWorkerError(e as ErrorEvent);
  }

  public postMessage(request: EngineWorkerRequest): void {
    this.ensureWorker();

    switch (request.type) {
      case "INIT": {
        this.handshakeStage = "WAITING_UCIOK";
        this.pendingInitConfig = request.config
          ? {
              threads: request.config.threads ?? 1,
              hashSizeMb: request.config.hashSizeMb ?? 16,
              skillLevel: request.config.skillLevel ?? 10,
              ...(request.config.multiPv !== undefined
                ? { multiPv: request.config.multiPv }
                : {}),
            }
          : null;
        this.currentMultiPv = request.config?.multiPv ?? 1;
        this.sendToWorker(formatUci());
        break;
      }

      case "SET_OPTION": {
        if (request.name === "MultiPV" && typeof request.value === "number") {
          this.currentMultiPv = request.value;
        }
        this.sendToWorker(formatSetOption(request.name, request.value));
        break;
      }

      case "NEW_GAME": {
        this.sendToWorker(formatUciNewGame());
        this.sendToWorker(formatIsReady());
        break;
      }

      case "SEARCH": {
        this.activeSearchToken = request.request.searchToken;
        if (request.request.skillLevel !== undefined) {
          this.sendToWorker(
            formatSetOption("Skill Level", request.request.skillLevel)
          );
        }
        // MultiPV is engine-wide: set it for every search that needs a
        // different value, so an analysis search never leaves the opponent
        // searching several lines.
        const multiPv = request.request.multiPv ?? 1;
        if (multiPv !== this.currentMultiPv) {
          this.sendToWorker(formatSetOption("MultiPV", multiPv));
          this.currentMultiPv = multiPv;
        }
        // Strength is engine-wide too: each search states its own, so a
        // search after an Elo search never runs at the limited strength
        // (P13-S37). UCI_Elo is sent before UCI_LimitStrength is turned on.
        const elo = request.request.elo;
        if (elo !== undefined && elo !== this.currentElo) {
          this.sendToWorker(formatSetOption("UCI_Elo", elo));
          this.currentElo = elo;
        }
        const limitStrength = elo !== undefined;
        if (limitStrength !== this.currentLimitStrength) {
          this.sendToWorker(
            formatSetOption("UCI_LimitStrength", limitStrength)
          );
          this.currentLimitStrength = limitStrength;
        }
        // UCI_Chess960 is engine-wide too: switch it only when it changes.
        const chess960 = request.request.chess960 ?? false;
        if (chess960 !== this.currentChess960) {
          this.sendToWorker(formatSetOption("UCI_Chess960", chess960));
          this.currentChess960 = chess960;
        }
        this.sendToWorker(formatPosition(request.request.fen));
        this.sendToWorker(
          formatGo({
            ...(request.request.depth !== undefined
              ? { depth: request.request.depth }
              : {}),
            ...(request.request.movetimeMs !== undefined
              ? { movetimeMs: request.request.movetimeMs }
              : {}),
            // An Elo search fixes its move at a known depth, so that depth
            // bounds the search together with the move time; so does a
            // search that asks for it (a hint, P13-S38).
            ...((elo !== undefined || request.request.capDepth === true) &&
            request.request.depth !== undefined
              ? { maxDepth: request.request.depth }
              : {}),
          })
        );
        break;
      }

      case "STOP": {
        const token = this.activeSearchToken ?? this.cancelledSearchToken ?? "";
        this.sendToWorker(formatStop());
        if (this.activeSearchToken) {
          this.stoppedSearchTokens.push(this.activeSearchToken);
          this.cancelledSearchToken = this.activeSearchToken;
        }
        this.activeSearchToken = null;
        this.emitMessage({ type: "STOPPED", searchToken: token });
        break;
      }

      case "TERMINATE": {
        this.terminate();
        break;
      }
    }
  }

  public onMessage(handler: EngineWorkerMessageHandler): () => void {
    this.messageHandlers.add(handler);
    return () => {
      this.messageHandlers.delete(handler);
    };
  }

  public onError(handler: EngineWorkerErrorHandler): () => void {
    this.errorHandlers.add(handler);
    return () => {
      this.errorHandlers.delete(handler);
    };
  }

  public terminate(): void {
    if (this.worker) {
      try {
        this.sendToWorker(formatQuit());
      } catch {
        // Worker may already be terminated
      }
      this.worker.removeEventListener("message", this.boundOnMessage);
      this.worker.removeEventListener("error", this.boundOnError);
      this.worker.removeEventListener("messageerror", this.boundOnMessageError);
      this.worker.terminate();
      this.worker = null;
    }
    this.handshakeStage = "UNINITIALIZED";
    this.activeSearchToken = null;
    this.cancelledSearchToken = null;
    this.stoppedSearchTokens = [];
    this.currentMultiPv = 1;
    this.currentChess960 = false;
    this.currentLimitStrength = false;
    this.currentElo = null;
  }

  // ---------------------------------------------------------------------------
  // Internal Worker Communication & UCI Parsing
  // ---------------------------------------------------------------------------

  private ensureWorker(): void {
    if (!this.worker) {
      this.worker = this.workerFactory();
      this.worker.addEventListener("message", this.boundOnMessage);
      this.worker.addEventListener("error", this.boundOnError);
      this.worker.addEventListener("messageerror", this.boundOnMessageError);
    }
  }

  private sendToWorker(command: string): void {
    if (!this.worker) {
      throw new Error("Worker is not initialized");
    }
    const cleanCommand = command.trim();
    if (cleanCommand) {
      this.worker.postMessage(cleanCommand);
    }
  }

  private handleWorkerMessage(event: MessageEvent): void {
    const rawData = event.data;
    if (typeof rawData !== "string") {
      return;
    }

    // A single message from Stockfish could contain multiple lines separated by \n
    const lines = rawData.split(/\r?\n/);
    for (const line of lines) {
      const parsed = parseUciLine(line);
      if (!parsed) continue;

      this.handleParsedUciMessage(parsed);
    }
  }

  private handleParsedUciMessage(msg: ReturnType<typeof parseUciLine>): void {
    if (!msg) return;

    switch (msg.type) {
      case "UCIOK": {
        if (this.handshakeStage === "WAITING_UCIOK") {
          this.handshakeStage = "SETTING_OPTIONS";
          const cfg = this.pendingInitConfig;
          if (cfg?.threads && cfg.threads > 1) {
            this.sendToWorker(formatSetOption("Threads", cfg.threads));
          }
          if (cfg?.hashSizeMb !== undefined) {
            this.sendToWorker(formatSetOption("Hash", cfg.hashSizeMb));
          }
          if (cfg?.skillLevel !== undefined) {
            this.sendToWorker(formatSetOption("Skill Level", cfg.skillLevel));
          }
          if (cfg?.multiPv !== undefined) {
            this.sendToWorker(formatSetOption("MultiPV", cfg.multiPv));
          }
          this.handshakeStage = "WAITING_READYOK";
          this.sendToWorker(formatIsReady());
        }
        break;
      }

      case "READYOK": {
        this.handshakeStage = "READY";
        this.emitMessage({ type: "READY" });
        break;
      }

      case "INFO": {
        // Lines still streaming from a stopped search must not be credited to
        // the search that replaced it.
        if (this.activeSearchToken && this.stoppedSearchTokens.length === 0) {
          this.emitMessage({
            type: "SEARCH_INFO",
            searchToken: this.activeSearchToken,
            depth: msg.depth ?? 0,
            ...(msg.scoreCp !== undefined ? { scoreCp: msg.scoreCp } : {}),
            ...(msg.mate !== undefined ? { mate: msg.mate } : {}),
            ...(msg.nodes !== undefined ? { nodes: msg.nodes } : {}),
            ...(msg.nps !== undefined ? { nps: msg.nps } : {}),
            ...(msg.timeMs !== undefined ? { timeMs: msg.timeMs } : {}),
            ...(msg.pv && msg.pv.length > 0 ? { pv: msg.pv } : {}),
            ...(msg.multipv !== undefined ? { multipv: msg.multipv } : {}),
          });
        }
        break;
      }

      case "BEST_MOVE": {
        const stoppedToken = this.stoppedSearchTokens.shift();
        if (stoppedToken !== undefined) {
          // Late answer of a stopped search: report it under its own token so
          // consumers discard it, and keep waiting for the active search.
          if (this.cancelledSearchToken === stoppedToken) {
            this.cancelledSearchToken = null;
          }
          this.emitMessage({
            type: "BEST_MOVE",
            searchToken: stoppedToken,
            uciMove: msg.uciMove,
            ...(msg.ponderMove ? { ponderMove: msg.ponderMove } : {}),
          });
        } else if (this.activeSearchToken) {
          const token = this.activeSearchToken;
          this.activeSearchToken = null;
          this.emitMessage({
            type: "BEST_MOVE",
            searchToken: token,
            uciMove: msg.uciMove,
            ...(msg.ponderMove ? { ponderMove: msg.ponderMove } : {}),
          });
        } else if (this.cancelledSearchToken) {
          const token = this.cancelledSearchToken;
          this.cancelledSearchToken = null;
          this.emitMessage({
            type: "BEST_MOVE",
            searchToken: token,
            uciMove: msg.uciMove,
            ...(msg.ponderMove ? { ponderMove: msg.ponderMove } : {}),
          });
        }
        break;
      }

      case "IGNORED":
        break;
    }
  }

  private handleWorkerError(event: ErrorEvent): void {
    const errorMsg =
      event.message || "Stockfish worker encountered an unknown error";
    const error = new Error(errorMsg);

    for (const handler of this.errorHandlers) {
      handler(error);
    }

    this.emitMessage({
      type: "ERROR",
      message: errorMsg,
      fatal: true,
    });
  }

  private emitMessage(response: EngineWorkerResponse): void {
    for (const handler of this.messageHandlers) {
      handler(response);
    }
  }
}
