import { z } from "zod";
import { CHESS_VARIANTS } from "../chess/chess960";

/**
 * Game library (P13-S39): the user's finished games, kept under their own
 * storage key so the per-move auto-save never rewrites them.
 */

/** The library's own storage key, apart from `chessforge_state_v1`. */
export const LIBRARY_STORAGE_KEY = "chessforge_library_v1";

/** At most this many games (decision 1). */
export const LIBRARY_MAX_GAMES = 500;
/** At most this many characters for the whole stored library (decision 1). */
export const LIBRARY_MAX_CHARS = 1_500_000;
/** A single game's PGN longer than this is not saved. */
export const LIBRARY_MAX_GAME_CHARS = 100_000;

export const LIBRARY_MODES = [
  "human_vs_human",
  "human_vs_engine",
  "engine_vs_engine",
] as const;
export type LibraryMode = (typeof LIBRARY_MODES)[number];

/** How a finished game ended: the domain's game states except "active". */
export const LIBRARY_TERMINATIONS = [
  "checkmate",
  "stalemate",
  "draw_fifty_moves",
  "draw_threefold_repetition",
  "draw_insufficient_material",
  "draw_agreement",
  "resigned",
  "timeout",
] as const;
export type LibraryTermination = (typeof LIBRARY_TERMINATIONS)[number];

export const LIBRARY_RESULTS = ["1-0", "0-1", "1/2-1/2"] as const;
export type LibraryResult = (typeof LIBRARY_RESULTS)[number];

export const LibraryPlayerSchema = z.object({
  name: z.string(),
  type: z.enum(["human", "engine"]),
  /** The computer's level, 1 to 8, when it played at a level. */
  difficulty: z.number().int().min(1).max(8).optional(),
  /** The computer's Elo, when it played at an Elo (P13-S37). */
  elo: z.number().int().min(1320).max(3190).optional(),
});
export type LibraryPlayer = z.infer<typeof LibraryPlayerSchema>;

export const LibraryEntrySchema = z.object({
  /** The game's session id: one entry per game. */
  id: z.string().min(1),
  savedAt: z.number().nonnegative(),
  startedAt: z.number().nonnegative(),
  endedAt: z.number().nonnegative(),
  mode: z.enum(LIBRARY_MODES),
  variant: z.enum(CHESS_VARIANTS),
  players: z.object({ w: LibraryPlayerSchema, b: LibraryPlayerSchema }),
  result: z.enum(LIBRARY_RESULTS),
  termination: z.enum(LIBRARY_TERMINATIONS),
  plies: z.number().int().nonnegative(),
  eco: z.string().optional(),
  opening: z.string().optional(),
  /** The time control's label, e.g. "Blitz 5+0"; missing when untimed. */
  timeControl: z.string().optional(),
  hintsUsed: z.object({
    w: z.number().int().nonnegative(),
    b: z.number().int().nonnegative(),
  }),
  starred: z.boolean(),
  /** The whole game, side lines and comments included. */
  pgn: z.string().min(1),
});
export type LibraryEntry = z.infer<typeof LibraryEntrySchema>;

export const GameLibraryV1Schema = z.object({
  version: z.literal(1),
  /** Newest first, by `savedAt`. */
  entries: z.array(LibraryEntrySchema),
});
export type GameLibrary = z.infer<typeof GameLibraryV1Schema>;

export function emptyLibrary(): GameLibrary {
  return { version: 1, entries: [] };
}
