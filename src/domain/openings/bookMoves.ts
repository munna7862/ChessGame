/**
 * Book moves: the legal moves from a position that lead to a position named
 * in the ECO table. There is no game statistics data, so the list puts
 * openings with more named lines in the table first (the Sicilian before the
 * Amar Opening), then orders by ECO code and SAN.
 */

import { createAdapterForFen } from "../chess/adapters/variantAdapter";
import { requiresChess960Castling } from "../chess/adapters/chess960Adapter";
import type { Move } from "../chess/types";
import {
  openingPositionKey,
  parseEcoEntry,
  type EcoTable,
  type OpeningInfo,
} from "./ecoClassifier";

export interface BookMove {
  readonly san: string;
  readonly from: Move["from"];
  readonly to: Move["to"];
  readonly promotion?: Move["promotion"];
  /** The named opening of the position the move leads to. */
  readonly opening: OpeningInfo;
}

export type BookMoveCandidate = Pick<
  Move,
  "san" | "from" | "to" | "promotion" | "afterFen"
>;

function lookup(table: EcoTable, fen: string): OpeningInfo | null {
  const key = openingPositionKey(fen);
  if (key === null) return null;
  const value = Object.prototype.hasOwnProperty.call(table, key)
    ? table[key]
    : undefined;
  return value === undefined ? null : parseEcoEntry(value);
}

const familySizes = new WeakMap<EcoTable, ReadonlyMap<string, number>>();

/** How many table positions carry each opening family name. */
export function openingFamilySizes(
  table: EcoTable
): ReadonlyMap<string, number> {
  const cached = familySizes.get(table);
  if (cached) return cached;
  const sizes = new Map<string, number>();
  for (const value of Object.values(table)) {
    const info = parseEcoEntry(value);
    if (info) sizes.set(info.family, (sizes.get(info.family) ?? 0) + 1);
  }
  familySizes.set(table, sizes);
  return sizes;
}

/** Keeps the candidate moves whose resulting position the table names. */
export function findBookMoves(
  table: EcoTable,
  candidates: readonly BookMoveCandidate[]
): BookMove[] {
  const found: BookMove[] = [];
  for (const move of candidates) {
    const opening = lookup(table, move.afterFen);
    if (!opening) continue;
    found.push({
      san: move.san,
      from: move.from,
      to: move.to,
      ...(move.promotion ? { promotion: move.promotion } : {}),
      opening,
    });
  }
  const sizes = openingFamilySizes(table);
  const size = (move: BookMove) => sizes.get(move.opening.family) ?? 0;
  return found.sort(
    (a, b) =>
      size(b) - size(a) ||
      a.opening.eco.localeCompare(b.opening.eco) ||
      a.san.localeCompare(b.san)
  );
}

/**
 * Book moves from `fen`. Chess960 positions and invalid FENs have none: the
 * table only holds standard chess openings.
 */
export function bookMovesForFen(table: EcoTable, fen: string): BookMove[] {
  if (requiresChess960Castling(fen)) return [];
  try {
    return findBookMoves(table, createAdapterForFen(fen).getLegalMoves());
  } catch {
    return [];
  }
}
