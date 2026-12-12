import type { ChessVariant } from "../chess960";
import { validateFen, type FenValidationResult } from "../fen";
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

/** Whether a FEN can be played, and under which rules. */
export interface PositionFenValidation extends FenValidationResult {
  readonly variant: ChessVariant;
}

/**
 * Validates a FEN for loading or starting a game. A FEN whose castling
 * rights need Chess960 rules (a king off the e-file or a rook off the corner
 * with castling rights, as in `HAha`-style Shredder-FEN or X-FEN) is checked
 * as a Chess960 position; any other FEN with the standard rules.
 */
export function validatePositionFen(fen: string): PositionFenValidation {
  const trimmed = fen.trim();
  if (trimmed !== "" && requiresChess960Castling(trimmed)) {
    try {
      new Chess960Adapter(trimmed);
      return { isValid: true, variant: "chess960" };
    } catch (e: unknown) {
      return {
        isValid: false,
        error:
          e instanceof Error
            ? `Invalid Chess960 FEN: ${e.message}`
            : "Invalid Chess960 FEN.",
        variant: "chess960",
      };
    }
  }
  return { ...validateFen(trimmed), variant: "standard" };
}
