import {
  difficultyOf,
  type Puzzle,
  type PuzzleDifficulty,
  type PuzzleThemeId,
} from "./puzzleSchema";

export type DifficultyFilter = PuzzleDifficulty | "any";
export type ThemeFilter = PuzzleThemeId | "any";

export interface PracticeFilter {
  readonly difficulty: DifficultyFilter;
  readonly theme: ThemeFilter;
}

export const ANY_PRACTICE_FILTER: PracticeFilter = {
  difficulty: "any",
  theme: "any",
};

/** The ids of the puzzles with a recorded result. */
export interface PlayedPuzzles {
  readonly solved: readonly string[];
  readonly failed: readonly string[];
}

export function matchesFilter(puzzle: Puzzle, filter: PracticeFilter): boolean {
  return (
    (filter.difficulty === "any" ||
      difficultyOf(puzzle.rating) === filter.difficulty) &&
    (filter.theme === "any" || puzzle.themes.includes(filter.theme))
  );
}

export function matchingPuzzles(
  puzzles: readonly Puzzle[],
  filter: PracticeFilter
): Puzzle[] {
  return puzzles.filter((puzzle) => matchesFilter(puzzle, filter));
}

/**
 * A practice puzzle that matches the filter: one not played yet if there is
 * one, then one the user failed, then one they solved. `avoidId` (the puzzle
 * just played) is chosen only when nothing else matches. Null when nothing
 * matches.
 */
export function pickPracticePuzzle(
  puzzles: readonly Puzzle[],
  filter: PracticeFilter,
  played: PlayedPuzzles,
  random: () => number = Math.random,
  avoidId?: string
): Puzzle | null {
  const matching = matchingPuzzles(puzzles, filter);
  const solved = new Set(played.solved);
  const failed = new Set(played.failed);
  const others = matching.filter((puzzle) => puzzle.id !== avoidId);
  const pool = others.length > 0 ? others : matching;
  const tiers = [
    pool.filter((puzzle) => !solved.has(puzzle.id) && !failed.has(puzzle.id)),
    pool.filter((puzzle) => failed.has(puzzle.id) && !solved.has(puzzle.id)),
    pool.filter((puzzle) => solved.has(puzzle.id)),
  ];
  const tier = tiers.find((entries) => entries.length > 0);
  if (!tier) return null;
  const index = Math.min(tier.length - 1, Math.floor(random() * tier.length));
  return tier[index] ?? null;
}

const DAILY_EPOCH_UTC = Date.UTC(2026, 0, 1);
const DAY_MS = 86_400_000;

/** Days from 2026-01-01 to the date's local calendar day (negative before). */
export function localDayNumber(date: Date): number {
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.round((day - DAILY_EPOCH_UTC) / DAY_MS);
}

/**
 * The daily puzzle: the Medium puzzles in id order, one per local calendar
 * day, from the date alone. It needs no network and repeats once every
 * Medium puzzle has had its day.
 */
export function dailyPuzzle(
  puzzles: readonly Puzzle[],
  date: Date
): Puzzle | null {
  const medium = puzzles
    .filter((puzzle) => difficultyOf(puzzle.rating) === "medium")
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  if (medium.length === 0) return null;
  const day = localDayNumber(date);
  const index = ((day % medium.length) + medium.length) % medium.length;
  return medium[index] ?? null;
}
