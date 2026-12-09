import { createChessAdapter } from "../../domain/chess/adapters/chessJsAdapter";
import { FEN_START_POSITION, validateFen } from "../../domain/chess/fen";
import type { ChessGame } from "../../domain/chess/ports";
import type {
  Move,
  PieceType,
  Position,
  Square,
} from "../../domain/chess/types";
import type { LastMoveState } from "../board/types";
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

export interface PlySnapshot {
  readonly plyIndex: number;
  readonly position: Position;
  readonly lastMove: LastMoveState | null;
  readonly checkSquare: Square | null;
  readonly isCheckmate: boolean;
}

function findCheckKingSquare(position: Position): Square | null {
  if (!position.isCheck) {
    return null;
  }
  for (let rankIdx = 0; rankIdx < 8; rankIdx += 1) {
    for (let fileIdx = 0; fileIdx < 8; fileIdx += 1) {
      const piece = position.board[rankIdx]?.[fileIdx];
      if (piece && piece.type === "k" && piece.color === position.turn) {
        const fileChar = String.fromCharCode(97 + fileIdx);
        const rankChar = String(8 - rankIdx);
        return `${fileChar}${rankChar}` as Square;
      }
    }
  }
  return null;
}

function createSafeChessAdapter(fen: string): ChessGame {
  const trimmed = fen.trim();
  if (trimmed && validateFen(trimmed).isValid) {
    try {
      return createChessAdapter(trimmed);
    } catch {
      return createChessAdapter(FEN_START_POSITION);
    }
  }
  return createChessAdapter(FEN_START_POSITION);
}

function buildSnapshotFromAdapter(
  adapter: ChessGame,
  plyIndex: number,
  lastMove: LastMoveState | null
): PlySnapshot {
  const position = adapter.getPosition();
  const status = adapter.getStatus();
  return {
    plyIndex,
    position,
    lastMove,
    checkSquare: findCheckKingSquare(position),
    isCheckmate: status.state === "checkmate",
  };
}

/**
 * Reconstructs a read-only board Position and LastMoveState snapshot for any historical ply
 * (-1 = initial position, 0..N-1 = state after move[plyIndex]) via the domain ChessGame adapter.
 */
export function derivePositionAtPly(
  moveHistory: readonly Move[],
  initialFen: string | undefined,
  plyIndex: number
): PlySnapshot {
  const resolvedStartFen =
    initialFen?.trim() || moveHistory[0]?.beforeFen || FEN_START_POSITION;

  if (moveHistory.length === 0) {
    const adapter = createSafeChessAdapter(resolvedStartFen);
    return buildSnapshotFromAdapter(adapter, -1, null);
  }

  const normalizedInput = Number.isFinite(plyIndex)
    ? Math.trunc(plyIndex)
    : moveHistory.length - 1;
  const effectivePly = Math.max(
    -1,
    Math.min(moveHistory.length - 1, normalizedInput)
  );

  if (effectivePly === -1) {
    const adapter = createSafeChessAdapter(resolvedStartFen);
    return buildSnapshotFromAdapter(adapter, -1, null);
  }

  const targetMove = moveHistory[effectivePly]!;
  const lastMove: LastMoveState = {
    from: targetMove.from,
    to: targetMove.to,
    isCapture: Boolean(targetMove.captured || targetMove.isEnPassant),
    san: targetMove.san,
  };

  if (targetMove.afterFen && validateFen(targetMove.afterFen).isValid) {
    try {
      const adapter = createChessAdapter(targetMove.afterFen);
      return buildSnapshotFromAdapter(adapter, effectivePly, lastMove);
    } catch {
      // Fallback to sequential replay if afterFen fails adapter initialization
    }
  }

  const replayAdapter = createSafeChessAdapter(resolvedStartFen);
  for (let i = 0; i <= effectivePly; i += 1) {
    const move = moveHistory[i];
    if (!move) break;
    replayAdapter.makeMove({
      from: move.from,
      to: move.to,
      promotion: move.promotion,
    });
  }

  return buildSnapshotFromAdapter(replayAdapter, effectivePly, lastMove);
}
