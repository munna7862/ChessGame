import { describe, it, expect } from "vitest";
import fc from "fast-check";
import puzzleFile from "../puzzles.json";
import { difficultyOf, parsePuzzleFile, type Puzzle } from "../puzzleSchema";
import {
  dailyPuzzle,
  localDayNumber,
  matchingPuzzles,
  pickPracticePuzzle,
} from "../puzzleSelection";
import { FIXTURE_B } from "./puzzleFixtures";

/**
 * Phase 13 · Sprint 34, TC-P13S34-04: daily puzzle and practice selection.
 * Reference: docs/testing/test_cases_catalog_P13_S34.md
 */

const BUNDLED = parsePuzzleFile(puzzleFile);

function puzzle(id: string, rating: number, themes: string[]): Puzzle {
  return { ...FIXTURE_B, id, rating, themes };
}

const LIST: readonly Puzzle[] = [
  puzzle("e1", 900, ["fork"]),
  puzzle("e2", 1000, ["pin"]),
  puzzle("m1", 1400, ["fork", "mateIn2"]),
  puzzle("m2", 1600, ["fork"]),
  puzzle("m3", 1700, ["skewer"]),
  puzzle("h1", 2100, ["endgame"]),
];

describe("Daily puzzle (TC-P13S34-04)", () => {
  it("depends on the local date only, comes from the Medium band, and changes the next day", () => {
    const morning = new Date(2026, 11, 19, 0, 5);
    const night = new Date(2026, 11, 19, 23, 55);
    const first = dailyPuzzle(BUNDLED, morning);
    expect(first).not.toBeNull();
    expect(dailyPuzzle(BUNDLED, night)?.id).toBe(first?.id);
    expect(difficultyOf(first?.rating ?? 0)).toBe("medium");
    expect(dailyPuzzle(BUNDLED, new Date(2026, 11, 20, 12))?.id).not.toBe(
      first?.id
    );
  });

  it("repeats after 200 days, once every Medium puzzle has had its day", () => {
    const day = new Date(2026, 11, 19, 12);
    const later = new Date(2026, 11, 19 + 200, 12);
    expect(localDayNumber(later) - localDayNumber(day)).toBe(200);
    expect(dailyPuzzle(BUNDLED, later)?.id).toBe(dailyPuzzle(BUNDLED, day)?.id);
  });

  it("counts local calendar days from 2026-01-01", () => {
    expect(localDayNumber(new Date(2026, 0, 1, 23, 59))).toBe(0);
    expect(localDayNumber(new Date(2026, 0, 2, 0, 1))).toBe(1);
    expect(localDayNumber(new Date(2025, 11, 31, 12))).toBe(-1);
  });

  it("is a valid Medium puzzle on each of 365 days, and none without Medium puzzles", () => {
    fc.assert(
      fc.property(fc.integer({ min: -400, max: 1200 }), (offset) => {
        const date = new Date(2026, 0, 1 + offset, 12);
        const pick = dailyPuzzle(BUNDLED, date);
        return (
          pick !== null &&
          BUNDLED.includes(pick) &&
          difficultyOf(pick.rating) === "medium"
        );
      }),
      { numRuns: 365 }
    );
    expect(dailyPuzzle([LIST[0]!, LIST[5]!], new Date())).toBeNull();
  });
});

describe("Practice (TC-P13S34-04)", () => {
  const none = { solved: [], failed: [] };

  it("matches difficulty and theme", () => {
    const ids = (filter: Parameters<typeof matchingPuzzles>[1]) =>
      matchingPuzzles(LIST, filter).map((p) => p.id);
    expect(ids({ difficulty: "any", theme: "any" })).toHaveLength(6);
    expect(ids({ difficulty: "medium", theme: "any" })).toEqual([
      "m1",
      "m2",
      "m3",
    ]);
    expect(ids({ difficulty: "any", theme: "fork" })).toEqual([
      "e1",
      "m1",
      "m2",
    ]);
    expect(ids({ difficulty: "medium", theme: "fork" })).toEqual(["m1", "m2"]);
    expect(ids({ difficulty: "hard", theme: "fork" })).toEqual([]);
  });

  it("picks a puzzle not played yet first, then a failed one, then a solved one", () => {
    const filter = { difficulty: "medium", theme: "any" } as const;
    expect(
      pickPracticePuzzle(
        LIST,
        filter,
        { solved: ["m1"], failed: ["m2"] },
        () => 0
      )?.id
    ).toBe("m3");
    expect(
      pickPracticePuzzle(
        LIST,
        filter,
        { solved: ["m1", "m3"], failed: ["m2"] },
        () => 0
      )?.id
    ).toBe("m2");
    expect(
      pickPracticePuzzle(
        LIST,
        filter,
        { solved: ["m1", "m2", "m3"], failed: [] },
        () => 0.99
      )?.id
    ).toBe("m3");
  });

  it("uses the random source within the tier", () => {
    const filter = { difficulty: "medium", theme: "any" } as const;
    expect(pickPracticePuzzle(LIST, filter, none, () => 0)?.id).toBe("m1");
    expect(pickPracticePuzzle(LIST, filter, none, () => 0.5)?.id).toBe("m2");
    expect(pickPracticePuzzle(LIST, filter, none, () => 0.999)?.id).toBe("m3");
  });

  it("avoids the puzzle just played unless it is the only match", () => {
    const fork = { difficulty: "medium", theme: "fork" } as const;
    expect(pickPracticePuzzle(LIST, fork, none, () => 0, "m1")?.id).toBe("m2");
    const hard = { difficulty: "hard", theme: "any" } as const;
    expect(pickPracticePuzzle(LIST, hard, none, () => 0, "h1")?.id).toBe("h1");
  });

  it("returns none when nothing matches", () => {
    expect(
      pickPracticePuzzle(LIST, { difficulty: "hard", theme: "fork" }, none)
    ).toBeNull();
  });
});
