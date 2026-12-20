import { describe, it, expect } from "vitest";
import puzzleFile from "../puzzles.json";
import {
  PUZZLE_THEMES,
  PuzzleFileSchema,
  PuzzleSchema,
  difficultyOf,
  isPuzzleLineLegal,
  parsePuzzleFile,
  themeLabel,
} from "../puzzleSchema";

/**
 * Phase 13 · Sprint 34, TC-P13S34-01: the bundled puzzle set.
 * Reference: docs/testing/test_cases_catalog_P13_S34.md
 */
describe("Bundled puzzle set (TC-P13S34-01)", () => {
  const file = PuzzleFileSchema.parse(puzzleFile);
  const entries = file.puzzles.map((entry) => PuzzleSchema.parse(entry));

  it("records its source, licence, database date and selection settings", () => {
    expect(file.source).toContain("database.lichess.org");
    expect(file.license).toContain("CC0");
    expect(file.databaseDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(puzzleFile.selection).toMatchObject({
      perBand: 200,
      minPerTheme: 20,
      minPopularity: 90,
      minPlays: 1000,
      maxRatingDeviation: 80,
    });
    expect(puzzleFile.selection.themes).toEqual(
      PUZZLE_THEMES.map((theme) => theme.id)
    );
  });

  it("holds 600 puzzles with unique ids, every one valid and kept by the loader", () => {
    expect(entries).toHaveLength(600);
    expect(new Set(entries.map((p) => p.id)).size).toBe(600);
    expect(parsePuzzleFile(puzzleFile)).toHaveLength(600);
  });

  it("has 200 puzzles in each difficulty band", () => {
    const counts = { easy: 0, medium: 0, hard: 0 };
    for (const puzzle of entries) counts[difficultyOf(puzzle.rating)] += 1;
    expect(counts).toEqual({ easy: 200, medium: 200, hard: 200 });
  });

  it("has at least 20 puzzles for every theme in the filter", () => {
    for (const theme of PUZZLE_THEMES) {
      const count = entries.filter((p) => p.themes.includes(theme.id)).length;
      expect(count, theme.id).toBeGreaterThanOrEqual(20);
    }
  });

  it("plays every line legally from its FEN, with 2 to 8 moves, the last one the solver's", () => {
    for (const puzzle of entries) {
      expect(puzzle.moves.length, puzzle.id).toBeGreaterThanOrEqual(2);
      expect(puzzle.moves.length, puzzle.id).toBeLessThanOrEqual(8);
      expect(puzzle.moves.length % 2, puzzle.id).toBe(0);
      expect(isPuzzleLineLegal(puzzle.fen, puzzle.moves), puzzle.id).toBe(true);
    }
  });

  it("leaves out an entry that fails the schema, repeats an id, or has an illegal or odd-length line", () => {
    const [first] = entries;
    const long = entries.find((entry) => entry.moves.length >= 4);
    if (!first || !long) throw new Error("empty set");
    // The first three moves of a legal line are legal, but the line would
    // end on the other side's move.
    expect(isPuzzleLineLegal(long.fen, long.moves.slice(0, 3))).toBe(true);
    const raw = {
      ...puzzleFile,
      puzzles: [
        first,
        { ...first },
        { ...first, id: "bad1", moves: ["e2e4"] },
        { ...first, id: "bad2", moves: ["a1a1", "a2a2"] },
        { ...first, id: "bad3", rating: "1500" },
        { ...long, id: "odd3", moves: long.moves.slice(0, 3) },
        "not a puzzle",
      ],
    };
    expect(parsePuzzleFile(raw).map((p) => p.id)).toEqual([first.id]);
    expect(parsePuzzleFile({ puzzles: "none" })).toEqual([]);

    // The app's loader skips the replay, which takes about half a second for
    // the whole set, and checks a line when its puzzle starts instead.
    expect(
      parsePuzzleFile(raw, { checkLines: false }).map((p) => p.id)
    ).toEqual([first.id, "bad2"]);
  });

  it("gives every theme in the set a readable label", () => {
    const themes = new Set(entries.flatMap((entry) => entry.themes));
    for (const theme of themes) {
      const label = themeLabel(theme);
      expect(label).toMatch(/^[A-Z]/);
      expect(label).not.toMatch(/[a-z][A-Z]/);
    }
    expect(themeLabel("backRankMate")).toBe("Back-rank mate");
    expect(themeLabel("mateIn3")).toBe("Mate in 3");
    expect(themeLabel("morphysMate")).toBe("Morphy's mate");
    expect(themeLabel("attackingF2F7")).toBe("Attacking f2 or f7");
    expect(themeLabel("xRayAttack")).toBe("X-ray attack");
    expect(themeLabel("someNewTheme")).toBe("Some new theme");
  });
});
