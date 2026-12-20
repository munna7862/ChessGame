import { parsePuzzleFile, type Puzzle } from "./puzzleSchema";

let puzzlesPromise: Promise<readonly Puzzle[]> | null = null;

/**
 * Loads and validates the bundled puzzle set once, on first use; later calls
 * share the same promise. A failed load is not cached, so it can be retried.
 */
export function loadPuzzles(): Promise<readonly Puzzle[]> {
  if (!puzzlesPromise) {
    puzzlesPromise = import("./puzzles.json")
      // Lines are checked when a puzzle starts, so loading does not block
      // the UI for the whole set.
      .then((module) => parsePuzzleFile(module.default, { checkLines: false }))
      .catch((error: unknown) => {
        puzzlesPromise = null;
        throw error;
      });
  }
  return puzzlesPromise;
}
