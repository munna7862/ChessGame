import { z } from "zod";
import type { PersistenceService } from "../../domain/persistence/PersistenceService";
import type { PuzzleOutcome } from "../../domain/puzzles/puzzleRun";

/**
 * Puzzle results and streaks, kept in the persisted state's metadata record.
 * The stored value is untrusted: it is validated on every read, and an
 * invalid one counts as no progress and is replaced on the next save.
 *
 * Only a puzzle's first result counts: a puzzle played again keeps the
 * result it had, and the streak does not move.
 */

export const PUZZLE_PROGRESS_KEY = "puzzles";

const PuzzleIdListSchema = z.array(z.string().min(1).max(32)).max(10_000);

export const PuzzleProgressSchema = z.object({
  solved: PuzzleIdListSchema,
  failed: PuzzleIdListSchema,
  streak: z.number().int().min(0),
  bestStreak: z.number().int().min(0),
});
export type PuzzleProgress = z.infer<typeof PuzzleProgressSchema>;

export const EMPTY_PUZZLE_PROGRESS: PuzzleProgress = {
  solved: [],
  failed: [],
  streak: 0,
  bestStreak: 0,
};

export function loadPuzzleProgress(
  service: PersistenceService | undefined
): PuzzleProgress {
  if (!service) return EMPTY_PUZZLE_PROGRESS;
  const parsed = PuzzleProgressSchema.safeParse(
    service.loadMetadataEntry(PUZZLE_PROGRESS_KEY)
  );
  return parsed.success ? parsed.data : EMPTY_PUZZLE_PROGRESS;
}

/** The recorded result of a puzzle, or null when it has none. */
export function puzzleResultOf(
  progress: PuzzleProgress,
  puzzleId: string
): PuzzleOutcome | null {
  if (progress.solved.includes(puzzleId)) return "solved";
  if (progress.failed.includes(puzzleId)) return "failed";
  return null;
}

/**
 * Adds a puzzle's first result: solved adds one to the streak, failed sets
 * it to zero. A puzzle that already has a result is left as it is.
 */
export function applyPuzzleResult(
  progress: PuzzleProgress,
  puzzleId: string,
  result: PuzzleOutcome
): PuzzleProgress {
  if (puzzleResultOf(progress, puzzleId) !== null) return progress;
  if (result === "solved") {
    const streak = progress.streak + 1;
    return {
      ...progress,
      solved: [...progress.solved, puzzleId],
      streak,
      bestStreak: Math.max(progress.bestStreak, streak),
    };
  }
  return {
    ...progress,
    failed: [...progress.failed, puzzleId],
    streak: 0,
  };
}

/** Records a puzzle's first result and returns the progress after it. */
export function recordPuzzleResult(
  service: PersistenceService | undefined,
  puzzleId: string,
  result: PuzzleOutcome
): PuzzleProgress {
  const progress = loadPuzzleProgress(service);
  const next = applyPuzzleResult(progress, puzzleId, result);
  if (service && next !== progress) {
    service.saveMetadataEntry(PUZZLE_PROGRESS_KEY, next);
  }
  return next;
}
