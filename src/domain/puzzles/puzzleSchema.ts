import { z } from "zod";
import { createChessAdapter } from "../chess/adapters/chessJsAdapter";
import { validateFen } from "../chess/fen";
import { isOk } from "../chess/errors";
import type { Color, PromotionPieceType, Square } from "../chess/types";

/**
 * Tactics puzzles from the Lichess puzzle database (CC0), bundled in
 * `puzzles.json` by `scripts/build_puzzle_set.mjs`. As in the database, the
 * FEN is the position before the opponent's move, the first move of the line
 * is the opponent's, and the solver's moves alternate with the replies.
 */

export const PUZZLE_THEMES = [
  { id: "mateIn1", label: "Mate in 1" },
  { id: "mateIn2", label: "Mate in 2" },
  { id: "fork", label: "Fork" },
  { id: "pin", label: "Pin" },
  { id: "skewer", label: "Skewer" },
  { id: "discoveredAttack", label: "Discovered attack" },
  { id: "hangingPiece", label: "Hanging piece" },
  { id: "backRankMate", label: "Back-rank mate" },
  { id: "sacrifice", label: "Sacrifice" },
  { id: "endgame", label: "Endgame" },
] as const;
export type PuzzleThemeId = (typeof PUZZLE_THEMES)[number]["id"];

export const PUZZLE_DIFFICULTIES = [
  { id: "easy", label: "Easy", minRating: 0, maxRating: 1299 },
  { id: "medium", label: "Medium", minRating: 1300, maxRating: 1799 },
  { id: "hard", label: "Hard", minRating: 1800, maxRating: Infinity },
] as const;
export type PuzzleDifficulty = (typeof PUZZLE_DIFFICULTIES)[number]["id"];

const UCI_MOVE = /^[a-h][1-8][a-h][1-8][qrbn]?$/;

export const PuzzleSchema = z.object({
  id: z.string().regex(/^[A-Za-z0-9]{1,16}$/),
  fen: z.string().min(1).max(100),
  moves: z.array(z.string().regex(UCI_MOVE)).min(2).max(8),
  rating: z.number().int().min(0).max(4000),
  themes: z.array(z.string().regex(/^[A-Za-z0-9]{1,40}$/)).max(30),
});
export type Puzzle = z.infer<typeof PuzzleSchema>;

export const PuzzleFileSchema = z.object({
  source: z.string(),
  license: z.string(),
  databaseDate: z.string(),
  puzzles: z.array(z.unknown()),
});

/** The from-square, to-square and promotion piece of a UCI move. */
export function parseUciMove(uci: string): {
  from: Square;
  to: Square;
  promotion?: PromotionPieceType;
} {
  const from = uci.slice(0, 2) as Square;
  const to = uci.slice(2, 4) as Square;
  const promotion = uci.length === 5 ? uci[4] : undefined;
  return promotion === undefined
    ? { from, to }
    : { from, to, promotion: promotion as PromotionPieceType };
}

/** True when the FEN is valid and every move of the line is legal from it. */
export function isPuzzleLineLegal(fen: string, moves: readonly string[]) {
  if (!validateFen(fen).isValid) return false;
  const game = createChessAdapter(fen);
  return moves.every((move) => isOk(game.makeMove(parseUciMove(move))));
}

export interface ParsePuzzleOptions {
  /**
   * Replays every line with the chess rules (the default). Replaying 600
   * lines takes about half a second, so the app's loader leaves it out and
   * checks a puzzle's line when the puzzle starts; the bundled set is checked
   * when it is built and in its test.
   */
  readonly checkLines?: boolean;
}

/**
 * The valid puzzles of an untrusted list: an entry that fails the schema,
 * whose line has an odd length or is not legal, or whose id repeats is left
 * out.
 */
export function parsePuzzleList(
  entries: readonly unknown[],
  { checkLines = true }: ParsePuzzleOptions = {}
): Puzzle[] {
  const seen = new Set<string>();
  const puzzles: Puzzle[] = [];
  for (const entry of entries) {
    const parsed = PuzzleSchema.safeParse(entry);
    if (!parsed.success || seen.has(parsed.data.id)) continue;
    if (parsed.data.moves.length % 2 !== 0) continue;
    if (checkLines && !isPuzzleLineLegal(parsed.data.fen, parsed.data.moves)) {
      continue;
    }
    seen.add(parsed.data.id);
    puzzles.push(parsed.data);
  }
  return puzzles;
}

/** The puzzles of an untrusted file, or none when its shape is wrong. */
export function parsePuzzleFile(
  raw: unknown,
  options: ParsePuzzleOptions = {}
): Puzzle[] {
  const parsed = PuzzleFileSchema.safeParse(raw);
  return parsed.success ? parsePuzzleList(parsed.data.puzzles, options) : [];
}

export function difficultyOf(rating: number): PuzzleDifficulty {
  const band = PUZZLE_DIFFICULTIES.find(
    (entry) => rating >= entry.minRating && rating <= entry.maxRating
  );
  return band?.id ?? "hard";
}

/** Lichess themes whose names do not read right when split into words. */
const THEME_LABEL_OVERRIDES: Readonly<Record<string, string>> = {
  anastasiaMate: "Anastasia's mate",
  attackingF2F7: "Attacking f2 or f7",
  bodenMate: "Boden's mate",
  masterVsMaster: "Master vs master game",
  morphysMate: "Morphy's mate",
  pillsburysMate: "Pillsbury's mate",
  queenRookEndgame: "Queen and rook endgame",
  superGM: "Super GM game",
  swallowstailMate: "Swallow's tail mate",
  xRayAttack: "X-ray attack",
};

export function themeLabel(themeId: string): string {
  const known = PUZZLE_THEMES.find((theme) => theme.id === themeId);
  if (known) return known.label;
  const override = THEME_LABEL_OVERRIDES[themeId];
  if (override !== undefined) return override;
  const words = themeId.replace(/([a-z])([A-Z0-9])/g, "$1 $2").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** The side that solves: the side not to move in the puzzle's FEN. */
export function solverColor(puzzle: Puzzle): Color {
  return puzzle.fen.split(" ")[1] === "w" ? "b" : "w";
}
