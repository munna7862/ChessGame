/**
 * Chess960 (Fischer Random) starting positions.
 *
 * Positions are numbered 0–959 with the Scharnagl scheme, so position 518 is
 * the standard `RNBQKBNR` set-up. Every position keeps the bishops on opposite
 * colours and the king between the two rooks.
 */

export const CHESS960_POSITION_COUNT = 960;

/** Scharnagl number of the standard chess set-up (RNBQKBNR). */
export const CHESS960_STANDARD_ID = 518;

/** Knight placements among the five squares left after bishops and queen. */
const KNIGHT_TABLE: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [0, 2],
  [0, 3],
  [0, 4],
  [1, 2],
  [1, 3],
  [1, 4],
  [2, 3],
  [2, 4],
  [3, 4],
];

/** Back-rank piece letters (uppercase), indexed from file a to file h. */
export type Chess960BackRank = string;

export function isValidChess960Id(id: number): boolean {
  return Number.isInteger(id) && id >= 0 && id < CHESS960_POSITION_COUNT;
}

/**
 * Returns the back rank for a Chess960 position number, as eight uppercase
 * letters from file a to file h (for example `RNBQKBNR` for 518).
 */
export function chess960BackRank(id: number): Chess960BackRank {
  if (!isValidChess960Id(id)) {
    throw new RangeError(
      `Chess960 position number must be an integer from 0 to 959, received ${String(id)}.`
    );
  }

  const rank: (string | null)[] = Array.from({ length: 8 }, () => null);
  let n = id;

  const lightBishop = n % 4;
  n = Math.floor(n / 4);
  rank[lightBishop * 2 + 1] = "B";

  const darkBishop = n % 4;
  n = Math.floor(n / 4);
  rank[darkBishop * 2] = "B";

  const queenSlot = n % 6;
  n = Math.floor(n / 6);
  placeInEmptySlot(rank, queenSlot, "Q");

  const knights = KNIGHT_TABLE[n]!;
  // Place the later knight first so the earlier slot index stays valid.
  placeInEmptySlot(rank, knights[1], "N");
  placeInEmptySlot(rank, knights[0], "N");

  placeInEmptySlot(rank, 0, "R");
  placeInEmptySlot(rank, 0, "K");
  placeInEmptySlot(rank, 0, "R");

  return rank.join("");
}

/**
 * Returns the starting FEN for a Chess960 position number. Castling rights are
 * written as `KQkq`, which is unambiguous because each side has exactly two
 * rooks at the start.
 */
export function chess960StartFen(id: number): string {
  const back = chess960BackRank(id);
  return `${back.toLowerCase()}/pppppppp/8/8/8/8/PPPPPPPP/${back} w KQkq - 0 1`;
}

/**
 * Returns the Scharnagl number for a back rank, or null when the rank is not a
 * legal Chess960 set-up.
 */
export function chess960IdFromBackRank(backRank: string): number | null {
  const normalized = backRank.toUpperCase();
  for (let id = 0; id < CHESS960_POSITION_COUNT; id++) {
    if (chess960BackRank(id) === normalized) {
      return id;
    }
  }
  return null;
}

/** Rule sets a game can be played under. */
export const CHESS_VARIANTS = ["standard", "chess960"] as const;
export type ChessVariant = (typeof CHESS_VARIANTS)[number];

/**
 * Picks a random Chess960 position number. `random` must return a number in
 * [0, 1), like `Math.random`, and can be replaced in tests.
 */
export function randomChess960Id(random: () => number = Math.random): number {
  const value = Math.floor(random() * CHESS960_POSITION_COUNT);
  return Math.min(Math.max(value, 0), CHESS960_POSITION_COUNT - 1);
}

function placeInEmptySlot(
  rank: (string | null)[],
  slot: number,
  piece: string
): void {
  let seen = 0;
  for (let file = 0; file < rank.length; file++) {
    if (rank[file] === null) {
      if (seen === slot) {
        rank[file] = piece;
        return;
      }
      seen++;
    }
  }
  throw new Error(`No empty slot ${slot} for piece ${piece}.`);
}
