import type { Move } from "../../domain/chess/types";
import { getPieceAriaLabel } from "./pieceUtils";

/** A move as a screen reader says it. */
export function describeMove(move: Move): string {
  const piece = move.piece ? getPieceAriaLabel(move.piece) : "Piece";
  const capture = move.captured
    ? `, captured ${getPieceAriaLabel(move.captured)} on ${move.to}`
    : "";
  const check = move.isCheckmate
    ? ", checkmate"
    : move.isCheck
      ? ", check"
      : "";
  return `${piece} moved from ${move.from} to ${move.to}${capture}${check}.`;
}
