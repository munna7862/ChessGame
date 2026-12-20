import type {
  MoveInput,
  Square,
  PromotionPieceType,
} from "../../domain/chess/types";
import { SQUARES } from "../../domain/chess/types";

/**
 * Universal Chess Interface (UCI) protocol serializer and parser.
 * Encapsulates all raw string formatting and regex parsing for Stockfish.
 */

// ---------------------------------------------------------------------------
// UCI Command Formatting (Application -> Engine)
// ---------------------------------------------------------------------------

export function formatUci(): string {
  return "uci";
}

export function formatIsReady(): string {
  return "isready";
}

export function formatUciNewGame(): string {
  return "ucinewgame";
}

export function formatSetOption(
  name: string,
  value: string | number | boolean
): string {
  return `setoption name ${name} value ${value}`;
}

export function formatPosition(fen: string, moves?: readonly string[]): string {
  if (moves && moves.length > 0) {
    return `position fen ${fen} moves ${moves.join(" ")}`;
  }
  return `position fen ${fen}`;
}

export interface GoOptions {
  /** Depth limit; used only when no move time is given. */
  depth?: number;
  movetimeMs?: number;
  /**
   * Depth limit sent together with the move time, so the search ends at
   * whichever comes first (`go depth N movetime T`). Used by Elo searches,
   * which fix their move at a known depth (P13-S37).
   */
  maxDepth?: number;
  nodes?: number;
  infinite?: boolean;
}

export function formatGo(options?: GoOptions): string {
  if (!options) {
    return "go depth 12";
  }

  if (options.movetimeMs !== undefined && options.movetimeMs > 0) {
    if (options.maxDepth !== undefined && options.maxDepth > 0) {
      return `go depth ${options.maxDepth} movetime ${options.movetimeMs}`;
    }
    return `go movetime ${options.movetimeMs}`;
  }

  if (options.depth !== undefined && options.depth > 0) {
    return `go depth ${options.depth}`;
  }

  if (options.nodes !== undefined && options.nodes > 0) {
    return `go nodes ${options.nodes}`;
  }

  if (options.infinite) {
    return "go infinite";
  }

  return "go depth 12";
}

export function formatStop(): string {
  return "stop";
}

export function formatQuit(): string {
  return "quit";
}

// ---------------------------------------------------------------------------
// UCI Output Parsing (Engine -> Application)
// ---------------------------------------------------------------------------

export interface UciOkMessage {
  type: "UCIOK";
}

export interface ReadyOkMessage {
  type: "READYOK";
}

export interface UciInfoMessage {
  type: "INFO";
  depth?: number;
  seldepth?: number;
  scoreCp?: number;
  mate?: number;
  nodes?: number;
  nps?: number;
  timeMs?: number;
  /** 1-based line number when the engine reports several lines (MultiPV). */
  multipv?: number;
  pv?: string[];
  raw: string;
}

export interface UciBestMoveMessage {
  type: "BEST_MOVE";
  uciMove: string;
  ponderMove?: string;
}

export interface UciIgnoredMessage {
  type: "IGNORED";
  raw: string;
}

export type ParsedUciMessage =
  | UciOkMessage
  | ReadyOkMessage
  | UciInfoMessage
  | UciBestMoveMessage
  | UciIgnoredMessage;

/**
 * Parses a single line of UCI output from Stockfish.
 * Returns a typed ParsedUciMessage or null if line is empty.
 */
export function parseUciLine(rawLine: string): ParsedUciMessage | null {
  const line = rawLine.trim();
  if (!line) {
    return null;
  }

  if (line === "uciok") {
    return { type: "UCIOK" };
  }

  if (line === "readyok") {
    return { type: "READYOK" };
  }

  if (line.startsWith("bestmove")) {
    return parseBestMoveLine(line);
  }

  // Stockfish 19 prints notes such as "info string Network replica 1: ..."
  // before a search. They carry no search progress (P13-S37).
  if (line.startsWith("info string")) {
    return { type: "IGNORED", raw: line };
  }

  if (line.startsWith("info")) {
    return parseInfoLine(line);
  }

  return { type: "IGNORED", raw: line };
}

function parseBestMoveLine(line: string): UciBestMoveMessage {
  const tokens = line.split(/\s+/);
  const uciMove = tokens[1] ?? "(none)";
  let ponderMove: string | undefined;

  const ponderIdx = tokens.indexOf("ponder");
  if (ponderIdx !== -1 && tokens.length > ponderIdx + 1) {
    ponderMove = tokens[ponderIdx + 1];
  }

  return {
    type: "BEST_MOVE",
    uciMove,
    ...(ponderMove ? { ponderMove } : {}),
  };
}

function parseInfoLine(line: string): UciInfoMessage {
  const tokens = line.split(/\s+/);
  const result: UciInfoMessage = {
    type: "INFO",
    raw: line,
  };

  for (let i = 1; i < tokens.length; i++) {
    const token = tokens[i];

    if (token === "depth" && i + 1 < tokens.length) {
      const valStr = tokens[++i];
      if (valStr !== undefined) {
        const val = parseInt(valStr, 10);
        if (!isNaN(val)) result.depth = val;
      }
    } else if (token === "multipv" && i + 1 < tokens.length) {
      const valStr = tokens[++i];
      if (valStr !== undefined) {
        const val = parseInt(valStr, 10);
        if (!isNaN(val) && val >= 1) result.multipv = val;
      }
    } else if (token === "seldepth" && i + 1 < tokens.length) {
      const valStr = tokens[++i];
      if (valStr !== undefined) {
        const val = parseInt(valStr, 10);
        if (!isNaN(val)) result.seldepth = val;
      }
    } else if (token === "score" && i + 2 < tokens.length) {
      const scoreType = tokens[++i];
      const scoreValStr = tokens[++i];
      if (scoreType !== undefined && scoreValStr !== undefined) {
        const scoreVal = parseInt(scoreValStr, 10);
        if (scoreType === "cp" && !isNaN(scoreVal)) {
          result.scoreCp = scoreVal;
        } else if (scoreType === "mate" && !isNaN(scoreVal)) {
          result.mate = scoreVal;
        }
      }
    } else if (token === "nodes" && i + 1 < tokens.length) {
      const valStr = tokens[++i];
      if (valStr !== undefined) {
        const val = parseInt(valStr, 10);
        if (!isNaN(val)) result.nodes = val;
      }
    } else if (token === "nps" && i + 1 < tokens.length) {
      const valStr = tokens[++i];
      if (valStr !== undefined) {
        const val = parseInt(valStr, 10);
        if (!isNaN(val)) result.nps = val;
      }
    } else if (token === "time" && i + 1 < tokens.length) {
      const valStr = tokens[++i];
      if (valStr !== undefined) {
        const val = parseInt(valStr, 10);
        if (!isNaN(val)) result.timeMs = val;
      }
    } else if (token === "pv" && i + 1 < tokens.length) {
      // All subsequent tokens form the principal variation move sequence
      result.pv = tokens.slice(i + 1);
      break;
    }
  }

  return result;
}

/**
 * Parses a UCI bestmove string (e.g. "e2e4", "e7e8q") into a domain MoveInput.
 * Returns null if the move format or squares are invalid.
 */
export function parseUciMoveToInput(uciMove: string): MoveInput | null {
  if (!uciMove || typeof uciMove !== "string") return null;
  const trimmed = uciMove.trim().toLowerCase();
  if (
    trimmed === "(none)" ||
    trimmed === "0000" ||
    trimmed.length < 4 ||
    trimmed.length > 5
  ) {
    return null;
  }

  const from = trimmed.slice(0, 2) as Square;
  const to = trimmed.slice(2, 4) as Square;

  if (!SQUARES.includes(from) || !SQUARES.includes(to)) {
    return null;
  }

  let promotion: PromotionPieceType | undefined;
  if (trimmed.length === 5) {
    const promoChar = trimmed.charAt(4);
    if (["q", "r", "b", "n"].includes(promoChar)) {
      promotion = promoChar as PromotionPieceType;
    } else {
      return null;
    }
  }

  return {
    from,
    to,
    ...(promotion ? { promotion } : {}),
  };
}
