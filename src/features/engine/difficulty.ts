import { z } from "zod";
import type { EngineSearchOptions } from "./types";
import { ENGINE_ELO_MAX, ENGINE_ELO_MIN } from "./types";

/**
 * Valid discrete difficulty levels for the Stockfish engine (1 to 8).
 */
export const EngineDifficultyLevelSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
  z.literal(7),
  z.literal(8),
]);

export type EngineDifficultyLevel = z.infer<typeof EngineDifficultyLevelSchema>;

export type EngineDifficultyId =
  | "beginner"
  | "casual"
  | "intermediate"
  | "advanced"
  | "proficient"
  | "expert"
  | "master"
  | "grandmaster";

/**
 * Calibrated engine difficulty preset specification.
 */
export interface EngineDifficultyPreset {
  readonly level: EngineDifficultyLevel;
  readonly id: EngineDifficultyId;
  readonly label: string;
  readonly description: string;
  readonly skillLevel: number; // Stockfish Skill Level: 0..20
  readonly depth: number; // Search depth bound: 1..22
  readonly movetimeMs: number; // Search time bound: 300..5000ms
  /**
   * Chance, from 0 to 1, that the computer plays a random legal move in
   * place of Stockfish's. Stockfish 19 at Skill Level 0 is still far
   * stronger than Stockfish 10 was, so the lowest levels mix in a few
   * random moves to stay beatable for a beginner (P13-S37, CHK-04).
   */
  readonly randomMoveRate: number;
}

/**
 * Default difficulty level (Intermediate / Level 3).
 */
export const DEFAULT_DIFFICULTY_LEVEL: EngineDifficultyLevel = 3;

/**
 * Immutable discrete 8-level difficulty presets.
 * Bounded to prevent runaway CPU or memory usage.
 */
export const DIFFICULTY_PRESETS: readonly EngineDifficultyPreset[] = [
  Object.freeze({
    level: 1,
    id: "beginner",
    label: "Beginner",
    description: "Focuses on basic moves, highly prone to tactical errors",
    skillLevel: 0,
    depth: 1,
    movetimeMs: 300,
    randomMoveRate: 0.06,
  }),
  Object.freeze({
    level: 2,
    id: "casual",
    label: "Casual",
    description: "Overlooks subtle threats and multi-ply combinations",
    skillLevel: 0,
    depth: 3,
    movetimeMs: 500,
    randomMoveRate: 0,
  }),
  Object.freeze({
    level: 3,
    id: "intermediate",
    label: "Intermediate",
    description: "Solid basic tactics and piece coordination",
    skillLevel: 2,
    depth: 5,
    movetimeMs: 800,
    randomMoveRate: 0,
  }),
  Object.freeze({
    level: 4,
    id: "advanced",
    label: "Advanced",
    description: "Consistent tactical calculation and sound development",
    skillLevel: 9,
    depth: 8,
    movetimeMs: 1200,
    randomMoveRate: 0,
  }),
  Object.freeze({
    level: 5,
    id: "proficient",
    label: "Proficient",
    description: "Strong combinational vision and active piece play",
    skillLevel: 12,
    depth: 11,
    movetimeMs: 1800,
    randomMoveRate: 0,
  }),
  Object.freeze({
    level: 6,
    id: "expert",
    label: "Expert",
    description: "Sharp tactical calculation and positional pressure",
    skillLevel: 15,
    depth: 14,
    movetimeMs: 2500,
    randomMoveRate: 0,
  }),
  Object.freeze({
    level: 7,
    id: "master",
    label: "Master",
    description: "Near-flawless tactical calculation and endgame conversion",
    skillLevel: 18,
    depth: 18,
    movetimeMs: 3500,
    randomMoveRate: 0,
  }),
  Object.freeze({
    level: 8,
    id: "grandmaster",
    label: "Grandmaster",
    description: "Full Stockfish strength with bounded desktop thinking limits",
    skillLevel: 20,
    depth: 22,
    movetimeMs: 5000,
    randomMoveRate: 0,
  }),
];

/**
 * " · 6% random moves" for a level that mixes in random moves, "" otherwise.
 */
export function randomMovesNote(randomMoveRate: number): string {
  return randomMoveRate > 0
    ? ` · ${Math.round(randomMoveRate * 100)}% random moves`
    : "";
}

/**
 * Pure deterministic mapping function from difficulty level (1..8) to its preset configuration.
 * Safely falls back to DEFAULT_DIFFICULTY_LEVEL for invalid inputs.
 */
export function getEngineDifficultyConfig(
  level: number
): EngineDifficultyPreset {
  const parsed = EngineDifficultyLevelSchema.safeParse(level);
  if (!parsed.success) {
    return DIFFICULTY_PRESETS[DEFAULT_DIFFICULTY_LEVEL - 1]!;
  }
  return DIFFICULTY_PRESETS[parsed.data - 1]!;
}

/**
 * Builds EngineSearchOptions enforcing bounded search depth and movetime limits
 * based on the specified difficulty level.
 */
export function buildDifficultySearchOptions(
  level: number,
  fen: string,
  sessionId?: string
): EngineSearchOptions {
  const config = getEngineDifficultyConfig(level);
  return {
    fen,
    depth: config.depth,
    movetimeMs: config.movetimeMs,
    skillLevel: config.skillLevel,
    sessionId,
  };
}

export interface EngineTimeBudgetOptions {
  /** Level whose preset move time is the upper bound. */
  readonly difficultyLevel?: number | undefined;
  /**
   * Upper bound in ms instead of a level's preset, for Elo opponents
   * (P13-S37). Takes precedence over `difficultyLevel`.
   */
  readonly baseMovetimeMs?: number | undefined;
  readonly remainingMs?: number | undefined;
  readonly incrementMs?: number | undefined;
  readonly isTimedGame?: boolean | undefined;
}

/**
 * Calculates dynamic search time budget for the engine in milliseconds.
 * Respects difficulty preset as an upper bound, but scales down when clock time is limited
 * to prevent flag fall (REQ-AI-CLK-02).
 */
export function calculateEngineSearchTimeBudget({
  difficultyLevel = DEFAULT_DIFFICULTY_LEVEL,
  baseMovetimeMs,
  remainingMs,
  incrementMs = 0,
  isTimedGame = false,
}: EngineTimeBudgetOptions): number {
  const baseMovetime =
    baseMovetimeMs ?? getEngineDifficultyConfig(difficultyLevel).movetimeMs;

  if (!isTimedGame || remainingMs === undefined || remainingMs <= 0) {
    return baseMovetime;
  }

  // Standard chess engine time management heuristic:
  // target = remaining / 20 + increment / 2
  const targetMovetime = Math.floor(remainingMs / 20 + incrementMs / 2);

  // Safe ceiling: do not spend more than remainingMs - 100ms (emergency floor 50ms)
  const maxSafeMovetime = Math.max(50, remainingMs - 100);

  // Take the minimum of preset baseMovetime, calculated target, bounded by maxSafeMovetime
  const allocated = Math.min(baseMovetime, Math.max(50, targetMovetime));
  return Math.min(allocated, maxSafeMovetime);
}

/**
 * Local storage persistence key for engine difficulty.
 */
export const STORAGE_KEY_ENGINE_DIFFICULTY = "chessforge:engine_difficulty_v1";

// ---------------------------------------------------------------------------
// Elo opponents (P13-S37)
// ---------------------------------------------------------------------------

/** Lowest Elo offered in the app (Stockfish allows 1320). */
export const ELO_UI_MIN = 1350;
/** Highest Elo offered in the app (Stockfish allows 3190). */
export const ELO_UI_MAX = 3150;
/** Step of the Elo slider and number field. */
export const ELO_UI_STEP = 50;
/** Elo used when none was chosen yet. */
export const DEFAULT_ENGINE_ELO = 1600;
/** One-click Elo choices in the New Game dialog. */
export const ELO_QUICK_PICKS: readonly number[] = [
  1400, 1600, 1800, 2000, 2200, 2500, 2800,
];
/** Upper bound of an Elo opponent's search time, before the clock budget. */
export const ELO_SEARCH_MOVETIME_MS = 2000;
/**
 * Shortest time an Elo opponent takes to reply in an untimed game. A low
 * Elo picks its move at depth 1 in a few milliseconds; Level 1 takes 300 ms,
 * so an Elo opponent never answers faster than that (P13-S37 review).
 */
export const ELO_MIN_REPLY_MS = 300;

/** What the Elo number is, shown wherever it can be chosen. */
export const ELO_SCALE_NOTE =
  "Stockfish's engine rating (CCRL blitz scale), approximate. Not a FIDE or online rating.";

export const EngineEloSchema = z
  .number()
  .int()
  .min(ENGINE_ELO_MIN)
  .max(ENGINE_ELO_MAX);

/** Rounds any number to the nearest Elo the app offers. */
export function clampUiElo(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_ENGINE_ELO;
  const stepped = Math.round(value / ELO_UI_STEP) * ELO_UI_STEP;
  return Math.min(ELO_UI_MAX, Math.max(ELO_UI_MIN, stepped));
}

/**
 * Stockfish 19's skill level for a UCI_Elo (`src/search.h`, `Skill`):
 * a fitted curve from 1320..3190 onto 0..19.
 */
export function eloSkillLevel(elo: number): number {
  const clamped = Math.min(ENGINE_ELO_MAX, Math.max(ENGINE_ELO_MIN, elo));
  const e = (clamped - ENGINE_ELO_MIN) / (ENGINE_ELO_MAX - ENGINE_ELO_MIN);
  const level = ((37.2473 * e - 40.8525) * e + 22.2943) * e - 0.311438;
  return Math.min(19, Math.max(0, level));
}

/**
 * Depth at which Stockfish 19 picks its weaker move for this Elo:
 * `1 + int(level)` (`Skill::time_to_pick`). The move picked there is the
 * move played however long the search goes on, so an Elo search stops at
 * this depth (P13-S37).
 */
export function eloPickDepth(elo: number): number {
  return 1 + Math.trunc(eloSkillLevel(elo));
}

/** A computer opponent's strength: one of the eight levels, or an Elo. */
export type EngineStrength =
  | { readonly kind: "level"; readonly level: EngineDifficultyLevel }
  | { readonly kind: "elo"; readonly elo: number };

export const EngineStrengthSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("level"), level: EngineDifficultyLevelSchema }),
  z.object({ kind: z.literal("elo"), elo: EngineEloSchema }),
]);

/** The strength an engine player plays at, from its saved fields. */
export function engineStrengthOf(player: {
  readonly difficulty?: number | undefined;
  readonly elo?: number | undefined;
}): EngineStrength {
  if (
    player.elo !== undefined &&
    EngineEloSchema.safeParse(player.elo).success
  ) {
    return { kind: "elo", elo: player.elo };
  }
  const level = EngineDifficultyLevelSchema.safeParse(player.difficulty);
  return {
    kind: "level",
    level: level.success ? level.data : DEFAULT_DIFFICULTY_LEVEL,
  };
}

/** "Elo 1800" or "Level 3". */
export function formatEngineStrength(strength: EngineStrength): string {
  return strength.kind === "elo"
    ? `Elo ${strength.elo}`
    : `Level ${strength.level}`;
}

export interface EngineStrengthSearchOptions {
  readonly strength: EngineStrength;
  readonly fen: string;
  readonly sessionId?: string | undefined;
  readonly remainingMs?: number | undefined;
  readonly incrementMs?: number | undefined;
  readonly isTimedGame?: boolean | undefined;
}

/**
 * Search options for a computer opponent at a level or an Elo. A level
 * keeps its preset (skill, depth, time); an Elo searches with
 * UCI_LimitStrength, up to its pick depth and at most 2 s, both cut by the
 * clock budget in timed games.
 */
export function buildEngineStrengthSearchOptions({
  strength,
  fen,
  sessionId,
  remainingMs,
  incrementMs,
  isTimedGame,
}: EngineStrengthSearchOptions): EngineSearchOptions {
  if (strength.kind === "elo") {
    return {
      fen,
      sessionId,
      elo: strength.elo,
      depth: eloPickDepth(strength.elo),
      movetimeMs: calculateEngineSearchTimeBudget({
        baseMovetimeMs: ELO_SEARCH_MOVETIME_MS,
        remainingMs,
        incrementMs,
        isTimedGame,
      }),
    };
  }
  const config = getEngineDifficultyConfig(strength.level);
  return {
    fen,
    sessionId,
    skillLevel: config.skillLevel,
    depth: config.depth,
    movetimeMs: calculateEngineSearchTimeBudget({
      difficultyLevel: strength.level,
      remainingMs,
      incrementMs,
      isTimedGame,
    }),
  };
}
