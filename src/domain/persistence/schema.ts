import { z } from "zod";
import { CHESS_VARIANTS } from "../chess/chess960";

/**
 * Current authoritative persistence schema version.
 */
export const CURRENT_SCHEMA_VERSION = 1;

/**
 * Board visual themes supported by ChessForge.
 */
export const BoardThemeSchema = z.enum([
  "classic",
  "wood",
  "slate",
  "ocean",
  "emerald",
  "midnight",
]);
export type BoardTheme = z.infer<typeof BoardThemeSchema>;

/**
 * UI surface themes supported by ChessForge.
 */
export const UiThemeSchema = z.enum([
  "midnight-slate",
  "walnut-study",
  "obsidian-dark",
  "daylight-paper",
]);
export type UiTheme = z.infer<typeof UiThemeSchema>;

/**
 * Coordinate label placement styles supported by ChessForge.
 */
export const CoordinateStyleSchema = z.enum(["inside", "framed"]);
export type CoordinateStyle = z.infer<typeof CoordinateStyleSchema>;

/**
 * Piece visual sets supported by ChessForge.
 */
export const PieceSetSchema = z.enum(["standard", "classic", "modern"]);
export type PieceSet = z.infer<typeof PieceSetSchema>;

/**
 * Persisted application settings and preferences.
 */
export const PersistedSettingsSchema = z.object({
  boardTheme: BoardThemeSchema.default("classic"),
  uiTheme: UiThemeSchema.default("midnight-slate"),
  pieceSet: PieceSetSchema.default("standard"),
  showCoordinates: z.boolean().default(true),
  coordinateStyle: CoordinateStyleSchema.default("inside"),
  showLegalMoves: z.boolean().default(true),
  showLastMove: z.boolean().default(true),
  showEvalBar: z.boolean().default(false),
  /** Move hints in games (P13-S38). */
  hints: z.boolean().default(true),
  /** Explanation of a hint on hover or focus (P13-S38). */
  explainHints: z.boolean().default(true),
  /** Save finished games to the game library (P13-S39). */
  saveToLibrary: z.boolean().default(true),
  /** Also save Computer vs Computer games (P13-S39, decision 2). */
  libraryIncludeCvC: z.boolean().default(false),
  /** Engine analysis lines to show (0 = off). */
  engineLines: z.number().int().min(0).max(5).default(0),
  soundEnabled: z.boolean().default(true),
  autoQueen: z.boolean().default(false),
  engineDifficulty: z.number().int().min(1).max(8).default(3),
  reducedMotion: z.boolean().default(false),
  volume: z.number().min(0).max(100).default(80),
});
export type PersistedSettings = z.infer<typeof PersistedSettingsSchema>;

/**
 * Schema for validating partial settings updates.
 */
export const PartialPersistedSettingsSchema = PersistedSettingsSchema.partial();
export type PartialPersistedSettings = z.infer<
  typeof PartialPersistedSettingsSchema
>;

/**
 * Player configuration schema for saved active games.
 */
export const PersistedPlayerConfigSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(32),
  color: z.enum(["w", "b"]),
  type: z.enum(["human", "engine"]),
  rating: z.number().optional(),
  difficulty: z.number().int().min(1).max(8).optional(),
  /** Engine players at a Stockfish Elo (P13-S37); absent in v1.3.0 saves. */
  elo: z.number().int().min(1320).max(3190).optional(),
});
export type PersistedPlayerConfig = z.infer<typeof PersistedPlayerConfigSchema>;

/**
 * Time control schema for clocks in saved games.
 */
export const PersistedTimeControlSchema = z.object({
  type: z.enum(["none", "bullet", "blitz", "rapid", "classical", "custom"]),
  initialMs: z.number().nonnegative(),
  incrementMs: z.number().nonnegative(),
  label: z.string().optional(),
});
export type PersistedTimeControl = z.infer<typeof PersistedTimeControlSchema>;

/**
 * Clock state balance snapshot for saved active games.
 */
export const PersistedClockStateSchema = z.object({
  whiteMs: z.number().nonnegative(),
  blackMs: z.number().nonnegative(),
  timeControl: PersistedTimeControlSchema,
});
export type PersistedClockState = z.infer<typeof PersistedClockStateSchema>;

/**
 * Active game session snapshot schema.
 */
/** Longest annotated PGN kept in a saved game; longer ones are not saved. */
export const MAX_SAVED_PGN_ANNOTATIONS_LENGTH = 200_000;

export const PersistedActiveGameSchema = z.object({
  id: z.string(),
  mode: z.enum(["human_vs_human", "human_vs_engine", "engine_vs_engine"]),
  fen: z.string().min(1),
  moveHistorySan: z.array(z.string()),
  players: z.object({
    w: PersistedPlayerConfigSchema,
    b: PersistedPlayerConfigSchema,
  }),
  clock: PersistedClockStateSchema.optional(),
  userOrientation: z.enum(["w", "b"]),
  startedAt: z.number().nonnegative(),
  updatedAt: z.number().nonnegative(),
  /** Hints shown, per side (P13-S38); missing in v1.3.0 saves and when none. */
  hintsUsed: z
    .object({
      w: z.number().int().nonnegative(),
      b: z.number().int().nonnegative(),
    })
    .optional(),
  /** From an imported PGN: not added to the game library (P13-S39). */
  imported: z.literal(true).optional(),
  /** Rule set; missing in saves from before Chess960, which are standard. */
  variant: z.enum(CHESS_VARIANTS).optional(),
  /**
   * Start position used to replay the moves: a Chess960 game's, or a standard
   * game's custom start. Missing for a standard game from the initial position.
   */
  startFen: z.string().min(1).optional(),
  /**
   * Side lines, comments and NAGs of an imported PGN, as annotated PGN; kept
   * only while the game follows its main line.
   */
  pgnAnnotations: z
    .string()
    .min(1)
    .max(MAX_SAVED_PGN_ANNOTATIONS_LENGTH)
    .optional(),
});
export type PersistedActiveGame = z.infer<typeof PersistedActiveGameSchema>;

/**
 * Root versioned state schema (Version 1).
 */
export const PersistedStateV1Schema = z.object({
  version: z.literal(1),
  updatedAt: z.number().nonnegative(),
  settings: PersistedSettingsSchema,
  activeGame: PersistedActiveGameSchema.nullable().optional(),
  metadata: z.record(z.unknown()).optional(),
});
export type PersistedStateV1 = z.infer<typeof PersistedStateV1Schema>;

/**
 * Generic version header schema to inspect data version before parsing/migrating.
 */
export const VersionHeaderSchema = z.object({
  version: z.number().int().positive(),
});
export type VersionHeader = z.infer<typeof VersionHeaderSchema>;

/**
 * Default settings values.
 */
export const DEFAULT_PERSISTED_SETTINGS: Readonly<PersistedSettings> =
  Object.freeze({
    boardTheme: "classic",
    uiTheme: "midnight-slate",
    pieceSet: "standard",
    showCoordinates: true,
    coordinateStyle: "inside",
    showLegalMoves: true,
    showLastMove: true,
    showEvalBar: false,
    hints: true,
    explainHints: true,
    saveToLibrary: true,
    libraryIncludeCvC: false,
    engineLines: 0,
    soundEnabled: true,
    autoQueen: false,
    engineDifficulty: 3,
    reducedMotion: false,
    volume: 80,
  });

/**
 * Factory to create fresh default persisted state.
 */
export function createDefaultPersistedState(
  now: () => number = Date.now
): PersistedStateV1 {
  return {
    version: 1,
    updatedAt: now(),
    settings: { ...DEFAULT_PERSISTED_SETTINGS },
    activeGame: null,
    metadata: {},
  };
}
