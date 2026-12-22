import type { Move } from "../../domain/chess/types";
import { getPieceAriaLabel } from "./pieceUtils";

const PROMOTED_TO = {
  q: "Queen",
  r: "Rook",
  b: "Bishop",
  n: "Knight",
} as const;

/** A move as a screen reader says it, the player's own or the computer's. */
export function describeMove(move: Move): string {
  const piece = getPieceAriaLabel(move.piece);
  const check = move.isCheckmate
    ? ", checkmate"
    : move.isCheck
      ? ", check"
      : "";
  if (move.isCastling) return `${piece} castled ${move.isCastling}${check}.`;
  const capture = move.captured
    ? `, captured ${getPieceAriaLabel(move.captured)} on ${move.to}`
    : "";
  const promotion = move.promotion
    ? `, promoted to ${PROMOTED_TO[move.promotion]}`
    : "";
  return `${piece} moved from ${move.from} to ${move.to}${capture}${promotion}${check}.`;
}
