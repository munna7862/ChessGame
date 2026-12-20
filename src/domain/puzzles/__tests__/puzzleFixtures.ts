import { createChessAdapter } from "../../chess/adapters/chessJsAdapter";
import { parseUciMove, type Puzzle } from "../puzzleSchema";

/**
 * Golden fixtures, docs/testing/test_cases_catalog_P13_S34.md §2. Each FEN is
 * the position before the other side's first move, as in the Lichess
 * database.
 */
export const FIXTURE_A: Puzzle = {
  id: "fixA",
  fen: "6k1/5ppp/p7/8/8/8/5PPP/3RR1K1 b - - 0 1",
  moves: ["a6a5", "e1e8"],
  rating: 900,
  themes: ["mateIn1", "backRankMate"],
};

export const FIXTURE_B: Puzzle = {
  id: "fixB",
  fen: "r5k1/1p3ppp/8/8/8/8/4RPPP/4R1K1 b - - 0 1",
  moves: ["b7b6", "e2e8", "a8e8", "e1e8"],
  rating: 1500,
  themes: ["mateIn2", "backRankMate"],
};

export const FIXTURE_C: Puzzle = {
  id: "fixC",
  fen: "7k/4P3/8/8/8/8/8/K5r1 b - - 0 1",
  moves: ["g1g2", "e7e8q"],
  rating: 2000,
  themes: ["endgame", "promotion"],
};

export const FIXTURE_D: Puzzle = {
  id: "fixD",
  fen: "6k1/8/6K1/8/8/8/8/4Q3 b - - 0 1",
  moves: ["g8h8", "e1e8"],
  rating: 1400,
  themes: ["mateIn1", "endgame"],
};

export const FIXTURES: readonly Puzzle[] = [
  FIXTURE_A,
  FIXTURE_B,
  FIXTURE_C,
  FIXTURE_D,
];

/** Plays UCI moves from a FEN and reports how the last one left the game. */
export function playLine(
  fen: string,
  moves: readonly string[]
): { readonly isCheckmate: boolean; readonly isStalemate: boolean } {
  const game = createChessAdapter(fen);
  for (const move of moves) {
    const played = game.makeMove(parseUciMove(move));
    if (!played.success) throw new Error(`illegal move ${move} from ${fen}`);
  }
  const status = game.getStatus();
  return {
    isCheckmate: status.state === "checkmate",
    isStalemate: status.state === "stalemate",
  };
}
