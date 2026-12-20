import { parsePuzzleFile, type Puzzle } from "./puzzleSchema";

let puzzlesPromise: Promise<readonly Puzzle[]> | null = null;

/**
 * Loads and validates the bundled puzzle set once, on first use; later calls
 * share the same promise. A failed load is not cached, so it can be retried.
 */
export function loadPuzzles(): Promise<readonly Puzzle[]> {
  if (!puzzlesPromise) {
    puzzlesPromise = import("./puzzles.json")
      .then((module) => parsePuzzleFile(module.default))
      .catch((error: unknown) => {
        puzzlesPromise = null;
        throw error;
      });
  }
  return puzzlesPromise;
}
