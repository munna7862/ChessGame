import { describe, it, expect, beforeEach } from "vitest";
import {
  DEFAULT_STORAGE_KEY,
  PersistenceService,
} from "../../../domain/persistence/PersistenceService";
import {
  EMPTY_PUZZLE_PROGRESS,
  PUZZLE_PROGRESS_KEY,
  applyPuzzleResult,
  loadPuzzleProgress,
  puzzleResultOf,
  recordPuzzleResult,
} from "../puzzleProgress";

/**
 * Phase 13 · Sprint 34, TC-P13S34-06: puzzle progress in metadata.puzzles.
 * Reference: docs/testing/test_cases_catalog_P13_S34.md
 */
describe("Puzzle progress (TC-P13S34-06)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  function stored(): unknown {
    const raw = window.localStorage.getItem(DEFAULT_STORAGE_KEY);
    if (raw === null) return undefined;
    return (JSON.parse(raw) as { metadata?: Record<string, unknown> })
      .metadata?.[PUZZLE_PROGRESS_KEY];
  }

  it("starts empty and round-trips through storage", () => {
    const service = new PersistenceService();
    expect(loadPuzzleProgress(service)).toEqual(EMPTY_PUZZLE_PROGRESS);
    expect(loadPuzzleProgress(undefined)).toEqual(EMPTY_PUZZLE_PROGRESS);
    recordPuzzleResult(service, "p1", "solved");
    recordPuzzleResult(service, "p2", "failed");
    expect(loadPuzzleProgress(new PersistenceService())).toEqual({
      solved: ["p1"],
      failed: ["p2"],
      streak: 0,
      bestStreak: 1,
    });
  });

  it("solving adds one to the streak and can raise the best; failing sets it to zero", () => {
    let progress = applyPuzzleResult(EMPTY_PUZZLE_PROGRESS, "p1", "solved");
    expect(progress).toMatchObject({ streak: 1, bestStreak: 1 });
    progress = applyPuzzleResult(progress, "p2", "solved");
    expect(progress).toMatchObject({ streak: 2, bestStreak: 2 });
    progress = applyPuzzleResult(progress, "p3", "failed");
    expect(progress).toMatchObject({ streak: 0, bestStreak: 2 });
    progress = applyPuzzleResult(progress, "p4", "solved");
    expect(progress).toMatchObject({ streak: 1, bestStreak: 2 });
    expect(puzzleResultOf(progress, "p1")).toBe("solved");
    expect(puzzleResultOf(progress, "p3")).toBe("failed");
    expect(puzzleResultOf(progress, "p9")).toBeNull();
  });

  it("only the first result of a puzzle counts", () => {
    let progress = applyPuzzleResult(EMPTY_PUZZLE_PROGRESS, "p1", "solved");
    progress = applyPuzzleResult(progress, "p2", "failed");
    progress = applyPuzzleResult(progress, "p3", "solved");
    expect(applyPuzzleResult(progress, "p1", "failed")).toBe(progress);
    expect(applyPuzzleResult(progress, "p2", "solved")).toBe(progress);

    const service = new PersistenceService();
    recordPuzzleResult(service, "p1", "solved");
    const after = recordPuzzleResult(service, "p1", "failed");
    expect(after).toEqual({
      solved: ["p1"],
      failed: [],
      streak: 1,
      bestStreak: 1,
    });
  });

  it.each([
    ["an object of the wrong shape", { solved: 5 }],
    ["a string", "progress"],
    [
      "a negative streak",
      { solved: [], failed: [], streak: -1, bestStreak: 0 },
    ],
  ])("reads %s as no progress, and the next save replaces it", (_, value) => {
    const service = new PersistenceService();
    expect(service.saveMetadataEntry(PUZZLE_PROGRESS_KEY, value).success).toBe(
      true
    );
    expect(loadPuzzleProgress(service)).toEqual(EMPTY_PUZZLE_PROGRESS);
    recordPuzzleResult(service, "p1", "solved");
    expect(stored()).toEqual({
      solved: ["p1"],
      failed: [],
      streak: 1,
      bestStreak: 1,
    });
  });
});
