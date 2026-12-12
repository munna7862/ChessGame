import type { Square } from "../../domain/chess/types";

export const TRAINER_FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;
export const TRAINER_RANKS = ["1", "2", "3", "4", "5", "6", "7", "8"] as const;

/** Length of one timed round. */
export const TRAINER_ROUND_MS = 30_000;

/** All 64 squares, a1 to h8. */
export const ALL_SQUARES: readonly Square[] = TRAINER_RANKS.flatMap((rank) =>
  TRAINER_FILES.map((file) => `${file}${rank}` as Square)
);

/**
 * Picks a square uniformly at random, never repeating `previous`.
 * `random` returns a number in [0, 1), like Math.random.
 */
export function pickTargetSquare(
  random: () => number,
  previous?: Square | null
): Square {
  const pool = previous
    ? ALL_SQUARES.filter((square) => square !== previous)
    : ALL_SQUARES;
  const index = Math.min(pool.length - 1, Math.floor(random() * pool.length));
  return pool[Math.max(0, index)] as Square;
}

/**
 * Squares in display order (top-left first) for the given side at the bottom.
 */
export function boardSquares(orientation: "w" | "b"): readonly Square[] {
  const ranks =
    orientation === "w" ? [...TRAINER_RANKS].reverse() : [...TRAINER_RANKS];
  const files =
    orientation === "w" ? [...TRAINER_FILES] : [...TRAINER_FILES].reverse();
  return ranks.flatMap((rank) =>
    files.map((file) => `${file}${rank}` as Square)
  );
}

export function isLightSquare(square: Square): boolean {
  const file = square.charCodeAt(0) - "a".charCodeAt(0);
  const rank = Number(square[1]) - 1;
  return (file + rank) % 2 === 1;
}

/** Share of correct answers, as a whole percentage, or null with none. */
export function trainerAccuracy(
  correct: number,
  misses: number
): number | null {
  const total = correct + misses;
  return total === 0 ? null : Math.round((correct / total) * 100);
}
