import type { ChessVariant } from "../chess960";
import type { ChessAdapterPort } from "../ports";
import {
  Chess960Adapter,
  requiresChess960Castling,
  toStandardCastlingFen,
} from "./chess960Adapter";
import { createChessAdapter } from "./chessJsAdapter";

/**
 * Creates the adapter for a game played under `variant`, starting from `fen`
 * when given (a Chess960 game with no FEN starts from position 518, the
 * standard set-up).
 */
export function createVariantAdapter(
  variant: ChessVariant,
  fen?: string
): ChessAdapterPort {
  if (variant === "chess960") {
    return new Chess960Adapter(fen);
  }
  return createChessAdapter(fen);
}

/**
 * Creates an adapter that plays a single position correctly whichever variant
 * it came from: the Chess960 adapter when its castling rights need Chess960
 * rules, otherwise the standard adapter. Used for one-off work on a position,
 * such as checking whether it is over or turning an engine move into SAN.
 * Throws like the standard adapter when the FEN is invalid.
 */
export function createAdapterForFen(fen?: string): ChessAdapterPort {
  if (fen === undefined || fen.trim() === "") {
    return createChessAdapter(fen);
  }
  if (requiresChess960Castling(fen)) {
    return new Chess960Adapter(fen);
  }
  return createChessAdapter(toStandardCastlingFen(fen) ?? fen);
}
