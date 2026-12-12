import type {
  Color,
  Move,
  PieceType,
  Position,
  Square,
} from "../../domain/chess/types";
import { SQUARES } from "../../domain/chess/types";
import { FEN_START_POSITION } from "../../domain/chess/fen";
import { createAdapterForFen } from "../../domain/chess/adapters/variantAdapter";
import type { CapturedPieces } from "./types";

export const PIECE_VALUES: Record<PieceType, number> = Object.freeze({
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
});

export const PIECE_DISPLAY_ORDER: readonly PieceType[] = Object.freeze([
  "q",
  "r",
  "b",
  "n",
  "p",
]);

export interface MovePair {
  readonly moveNumber: number;
  readonly white: Move;
  readonly black?: Move | undefined;
  readonly whitePlyIndex: number;
  readonly blackPlyIndex?: number | undefined;
}

export interface MaterialBalance {
  readonly whiteScore: number;
  readonly blackScore: number;
  readonly leader: "w" | "b" | null;
  readonly diff: number;
}

/**
 * Calculates the total material value for an array of captured pieces.
 */
export function calculateMaterialScore(
  pieces: readonly PieceType[] | undefined
): number {
  if (!pieces || pieces.length === 0) return 0;
  return pieces.reduce((total, piece) => total + (PIECE_VALUES[piece] ?? 0), 0);
}

/**
 * Calculates the net material advantage between White and Black captured pieces.
 */
export function calculateMaterialAdvantage(
  captured: CapturedPieces
): MaterialBalance {
  const whiteScore = calculateMaterialScore(captured.white);
  const blackScore = calculateMaterialScore(captured.black);

  if (whiteScore > blackScore) {
    return {
      whiteScore,
      blackScore,
      leader: "w",
      diff: whiteScore - blackScore,
    };
  }
  if (blackScore > whiteScore) {
    return {
      whiteScore,
      blackScore,
      leader: "b",
      diff: blackScore - whiteScore,
    };
  }

  return {
    whiteScore,
    blackScore,
    leader: null,
    diff: 0,
  };
}

/**
 * Sorts captured pieces by standard material value descending (Queen, Rook, Bishop, Knight, Pawn).
 */
export function sortCapturedPieces(
  pieces: readonly PieceType[]
): readonly PieceType[] {
  return [...pieces].sort((a, b) => {
    const valA = PIECE_VALUES[a] ?? 0;
    const valB = PIECE_VALUES[b] ?? 0;
    if (valB !== valA) {
      return valB - valA;
    }
    return a.localeCompare(b);
  });
}

/**
 * Groups a linear array of domain moves into paired full moves (White ply and optional Black ply).
 */
export function groupMovesIntoPairs(history: readonly Move[]): MovePair[] {
  const pairs: MovePair[] = [];
  const len = history.length;

  for (let i = 0; i < len; i += 2) {
    const moveNumber = Math.floor(i / 2) + 1;
    const whiteMove = history[i];
    if (!whiteMove) break;
    const blackMove = i + 1 < len ? history[i + 1] : undefined;

    pairs.push({
      moveNumber,
      white: whiteMove,
      black: blackMove,
      whitePlyIndex: i,
      blackPlyIndex: blackMove ? i + 1 : undefined,
    });
  }

  return pairs;
}

/**
 * Read-only snapshot of the board at a historical ply, used for move review.
 */
export interface HistoricalPlySnapshot {
  /** Ply index the snapshot represents (-1 = initial position before any move). */
  readonly plyIndex: number;
  /** Immutable position reconstructed through the domain chess adapter. */
  readonly position: Position;
  /** The move that produced this position, or null for the initial position. */
  readonly lastMove: {
    readonly from: Square;
    readonly to: Square;
    readonly isCapture: boolean;
    readonly san: string;
  } | null;
  /** Square of the side-to-move king when it is in check, otherwise null. */
  readonly checkSquare: Square | null;
}

/**
 * Clamps a requested review ply into the valid range [-1, moveHistory.length - 1].
 */
export function clampPlyIndex(
  moveHistory: readonly Move[],
  plyIndex: number
): number {
  if (!Number.isFinite(plyIndex)) return moveHistory.length - 1;
  const truncated = Math.trunc(plyIndex);
  return Math.min(Math.max(truncated, -1), moveHistory.length - 1);
}

export function findKingSquare(
  position: Position,
  color: Color
): Square | null {
  for (let rank = 0; rank < 8; rank++) {
    const row = position.board[rank];
    if (!row) continue;
    for (let file = 0; file < 8; file++) {
      const piece = row[file];
      if (piece && piece.type === "k" && piece.color === color) {
        return SQUARES[rank * 8 + file] ?? null;
      }
    }
  }
  return null;
}

/**
 * Reconstructs a read-only position (plus last-move highlight) for any historical ply
 * without touching the live GameSessionController.
 *
 * - `plyIndex = -1` yields the game's starting position (custom FEN games included).
 * - Out-of-range indices are clamped to the nearest valid ply.
 * - The position is parsed by the domain chess adapter, so no chess rules live in the UI.
 */
export function derivePositionAtPly(
  moveHistory: readonly Move[],
  initialFen: string | undefined,
  plyIndex: number
): HistoricalPlySnapshot {
  const ply = clampPlyIndex(moveHistory, plyIndex);
  const move = ply >= 0 ? moveHistory[ply] : undefined;
  const startFen =
    moveHistory[0]?.beforeFen ?? initialFen?.trim() ?? FEN_START_POSITION;
  const fen = move ? move.afterFen : startFen || FEN_START_POSITION;

  const position = createAdapterForFen(fen).getPosition();

  return {
    plyIndex: move ? ply : -1,
    position,
    lastMove: move
      ? {
          from: move.from,
          to: move.to,
          isCapture: Boolean(move.captured || move.isEnPassant),
          san: move.san,
        }
      : null,
    checkSquare: position.isCheck
      ? findKingSquare(position, position.turn)
      : null,
  };
}
