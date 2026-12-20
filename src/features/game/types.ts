import { z } from "zod";
import type {
  Color,
  PieceType,
  Square,
  Piece,
  Position,
  GameStatus,
  Move,
  MoveInput,
} from "../../domain/chess/types";
import type { ChessGame } from "../../domain/chess/ports";
import type { ChessDomainError, Result } from "../../domain/chess/errors";
import type { PgnResult, PgnTags } from "../../domain/chess/pgn";
import type { CheckedPgnGameTree } from "../../domain/chess/pgnTree";
import type { PgnEval } from "../../domain/chess/pgnCommentCommands";
import type { TimeControl } from "../../domain/clock/types";
import { ENGINE_ELO_MAX, ENGINE_ELO_MIN } from "../engine/types";
import { requiresChess960Castling } from "../../domain/chess/adapters/chess960Adapter";
import {
  CHESS_VARIANTS,
  chess960StartFen,
  isValidChess960Id,
  randomChess960Id,
  type ChessVariant,
} from "../../domain/chess/chess960";

export const PlayerTypeSchema = z.enum(["human", "engine"]);
export type PlayerType = z.infer<typeof PlayerTypeSchema>;

export const GameModeSchema = z.enum([
  "human_vs_human",
  "human_vs_engine",
  "engine_vs_engine",
]);
export type GameMode = z.infer<typeof GameModeSchema>;

export const PlayerColorChoiceSchema = z.enum(["w", "b", "random"]);
export type PlayerColorChoice = z.infer<typeof PlayerColorChoiceSchema>;

export const GameVariantSchema = z.enum(CHESS_VARIANTS);
export type GameVariant = ChessVariant;

export const PlayerConfigSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(32),
  color: z.enum(["w", "b"]),
  type: PlayerTypeSchema,
  rating: z.number().optional(),
  difficulty: z.number().int().min(1).max(8).optional(),
  /** Engine players only: plays at this Stockfish Elo instead of a level (P13-S37). */
  elo: z.number().int().min(ENGINE_ELO_MIN).max(ENGINE_ELO_MAX).optional(),
});
export type PlayerConfig = z.infer<typeof PlayerConfigSchema>;

export interface NewGameConfigOptions {
  readonly mode: GameMode;
  readonly player1Name: string;
  readonly player2Name: string;
  readonly player1Color: PlayerColorChoice;
  readonly player1Rating?: number | undefined;
  readonly player2Rating?: number | undefined;
  readonly initialFen?: string | undefined;
  readonly difficulty?: number | undefined;
  /** Human vs Computer: the computer's Elo; replaces `difficulty` when set (P13-S37). */
  readonly elo?: number | undefined;
  /** Computer vs Computer: White's Elo; replaces `whiteDifficulty` when set. */
  readonly whiteElo?: number | undefined;
  /** Computer vs Computer: Black's Elo; replaces `blackDifficulty` when set. */
  readonly blackElo?: number | undefined;
  /** Computer vs Computer: White's engine level (1–8). */
  readonly whiteDifficulty?: number | undefined;
  /** Computer vs Computer: Black's engine level (1–8). */
  readonly blackDifficulty?: number | undefined;
  readonly timeControl?: TimeControl | undefined;
  /** Rule set; defaults to standard chess. */
  readonly variant?: GameVariant | undefined;
  /**
   * Chess960 start position (0–959). Leave it out, or give an invalid
   * number, for a random position. Ignored for standard games.
   */
  readonly chess960Id?: number | undefined;
}

export interface ResolvedNewGameSession {
  readonly config: GameSessionConfig;
  readonly userOrientation: "w" | "b";
}

/**
 * Resolves user-facing new game options into a valid authoritative GameSessionConfig.
 */
export function resolveNewGameSession(
  options: NewGameConfigOptions,
  randomResolver: () => number = Math.random
): ResolvedNewGameSession {
  if (options.mode === "engine_vs_engine") {
    return resolveEngineVsEngineSession(options, randomResolver);
  }
  const p1Name = options.player1Name.trim() || "Player 1";
  const defaultP2Name =
    options.mode === "human_vs_engine" ? "Stockfish" : "Player 2";
  const p2Name = options.player2Name.trim() || defaultP2Name;

  let p1AssignedColor: "w" | "b";
  if (options.player1Color === "random") {
    p1AssignedColor = randomResolver() >= 0.5 ? "w" : "b";
  } else {
    p1AssignedColor = options.player1Color;
  }

  const whitePlayer: PlayerConfig =
    p1AssignedColor === "w"
      ? {
          id: "player-w",
          name: p1Name,
          color: "w",
          type: "human",
          rating: options.player1Rating,
        }
      : {
          id: "player-w",
          name: p2Name,
          color: "w",
          type: options.mode === "human_vs_engine" ? "engine" : "human",
          rating: options.player2Rating,
          ...engineStrengthFields(
            options.mode === "human_vs_engine",
            options.difficulty,
            options.elo
          ),
        };

  const blackPlayer: PlayerConfig =
    p1AssignedColor === "b"
      ? {
          id: "player-b",
          name: p1Name,
          color: "b",
          type: "human",
          rating: options.player1Rating,
        }
      : {
          id: "player-b",
          name: p2Name,
          color: "b",
          type: options.mode === "human_vs_engine" ? "engine" : "human",
          rating: options.player2Rating,
          ...engineStrengthFields(
            options.mode === "human_vs_engine",
            options.difficulty,
            options.elo
          ),
        };

  const { initialFen, variant } = resolveStartPosition(options, randomResolver);

  return {
    config: {
      mode: options.mode,
      players: {
        w: whitePlayer,
        b: blackPlayer,
      },
      initialFen,
      timeControl: options.timeControl,
      variant,
    },
    userOrientation: p1AssignedColor,
  };
}

/** Default engine level for each side of a Computer vs Computer game. */
export const DEFAULT_ENGINE_VS_ENGINE_DIFFICULTY = 4;

function engineLevel(value: number | undefined): number {
  return value !== undefined &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 8
    ? value
    : DEFAULT_ENGINE_VS_ENGINE_DIFFICULTY;
}

function isEngineElo(value: number | undefined): value is number {
  return (
    value !== undefined &&
    Number.isInteger(value) &&
    value >= ENGINE_ELO_MIN &&
    value <= ENGINE_ELO_MAX
  );
}

/**
 * An engine player's strength fields: `elo` when a valid Elo is given,
 * otherwise `difficulty`; never both (P13-S37).
 */
function engineStrengthFields(
  isEngine: boolean,
  difficulty: number | undefined,
  elo: number | undefined
): Pick<PlayerConfig, "difficulty" | "elo"> {
  if (!isEngine) return { difficulty: undefined };
  if (isEngineElo(elo)) return { elo };
  return { difficulty };
}

function engineVsEngineStrength(
  difficulty: number | undefined,
  elo: number | undefined
): Pick<PlayerConfig, "difficulty" | "elo"> {
  return isEngineElo(elo) ? { elo } : { difficulty: engineLevel(difficulty) };
}

/**
 * Computer vs Computer: both players are engines with their own level.
 * Player 1 is White and the board faces White.
 */
function resolveEngineVsEngineSession(
  options: NewGameConfigOptions,
  randomResolver: () => number
): ResolvedNewGameSession {
  const whiteName = options.player1Name.trim() || "Stockfish (White)";
  const blackName = options.player2Name.trim() || "Stockfish (Black)";
  const { initialFen, variant } = resolveStartPosition(options, randomResolver);
  return {
    config: {
      mode: "engine_vs_engine",
      players: {
        w: {
          id: "player-w",
          name: whiteName,
          color: "w",
          type: "engine",
          rating: options.player1Rating,
          ...engineVsEngineStrength(options.whiteDifficulty, options.whiteElo),
        },
        b: {
          id: "player-b",
          name: blackName,
          color: "b",
          type: "engine",
          rating: options.player2Rating,
          ...engineVsEngineStrength(options.blackDifficulty, options.blackElo),
        },
      },
      initialFen,
      timeControl: options.timeControl,
      variant,
    },
    userOrientation: "w",
  };
}

function resolveStartPosition(
  options: NewGameConfigOptions,
  randomResolver: () => number
): { initialFen: string | undefined; variant: GameVariant } {
  let initialFen = options.initialFen?.trim() || undefined;
  // A custom position whose castling needs Chess960 rules is played as Chess960.
  const variant: GameVariant =
    options.variant === "chess960" ||
    (initialFen !== undefined && requiresChess960Castling(initialFen))
      ? "chess960"
      : "standard";
  if (options.variant === "chess960") {
    const id =
      options.chess960Id !== undefined && isValidChess960Id(options.chess960Id)
        ? options.chess960Id
        : randomChess960Id(randomResolver);
    initialFen = chess960StartFen(id);
  }
  return { initialFen, variant };
}

/** Hints shown in a game, per side (P13-S38). */
export interface HintsUsed {
  readonly w: number;
  readonly b: number;
}

export const NO_HINTS_USED: HintsUsed = Object.freeze({ w: 0, b: 0 });

export interface CapturedPieces {
  /** Pieces captured by White (i.e. Black pieces captured and removed from board) */
  readonly white: readonly PieceType[];
  /** Pieces captured by Black (i.e. White pieces captured and removed from board) */
  readonly black: readonly PieceType[];
}

export interface GameSessionConfig {
  readonly id?: string | undefined;
  readonly mode?: GameMode | undefined;
  readonly players?:
    | {
        readonly w: PlayerConfig;
        readonly b: PlayerConfig;
      }
    | undefined;
  readonly initialFen?: string | undefined;
  readonly timeControl?: TimeControl | undefined;
  /** Rule set; defaults to standard chess. */
  readonly variant?: GameVariant | undefined;
}

export interface GameSessionState {
  readonly id: string;
  readonly mode: GameMode;
  readonly players: {
    readonly w: PlayerConfig;
    readonly b: PlayerConfig;
  };
  readonly position: Position;
  readonly turn: Color;
  readonly status: GameStatus;
  readonly moveHistory: readonly Move[];
  readonly capturedPieces: CapturedPieces;
  readonly startedAt: number;
  /** Hints shown in this game, per side; Undo does not reduce it (P13-S38). */
  readonly hintsUsed: HintsUsed;
  /**
   * From an imported PGN or reopened from the library; such a game is not
   * added to the game library (P13-S39).
   */
  readonly imported: boolean;
  readonly isGameOver: boolean;
  readonly isCheck: boolean;
  readonly isCheckmate: boolean;
  readonly timeControl?: TimeControl | undefined;
  readonly variant: GameVariant;
  /**
   * Side lines, comments and NAGs of an imported PGN, present while the
   * played moves still follow its main line.
   */
  readonly pgnAnnotations?: CheckedPgnGameTree | undefined;
}

import type {
  PersistedActiveGame,
  PersistedClockState,
} from "../../domain/persistence/schema";

export interface PgnPreview {
  readonly tags: PgnTags;
  readonly moves: readonly string[];
  readonly result: PgnResult;
  readonly startingFen?: string | undefined;
  readonly finalFen: string;
  readonly moveCount: number;
  readonly whiteName: string;
  readonly blackName: string;
  readonly event: string;
  readonly date: string;
  readonly isGameOver: boolean;
  readonly statusDescription: string;
  /** Rule set named by the PGN's Variant tag (Chess960 or standard). */
  readonly variant: GameVariant;
}

export interface IGameSessionController {
  getState(): GameSessionState;
  /** Counts one hint shown to `color` in this game (P13-S38). */
  recordHint(color: Color): void;
  subscribe(listener: (state: GameSessionState) => void): () => void;
  makeMove(move: MoveInput): Result<Move, ChessDomainError>;
  undo(): Result<Move, ChessDomainError>;
  reset(config?: Partial<GameSessionConfig>): void;
  restoreSession(snapshot: PersistedActiveGame): Result<void, ChessDomainError>;
  toSnapshot(
    userOrientation: "w" | "b",
    clockState?: PersistedClockState
  ): PersistedActiveGame;
  updateGameMode(
    mode: GameMode,
    players?: { w?: PlayerConfig; b?: PlayerConfig }
  ): void;
  resign(player: Color): Result<GameStatus, ChessDomainError>;
  timeout(player: Color): Result<GameStatus, ChessDomainError>;
  agreeDraw(): Result<GameStatus, ChessDomainError>;
  loadFen(fen: string): Result<void, ChessDomainError>;
  exportFen(): string;
  exportPgn(tags?: Partial<PgnTags>, options?: PgnExportOptions): string;
  validatePgn(pgn: string): Result<PgnPreview, ChessDomainError>;
  importPgnGame(
    pgn: string,
    options?: { updatePlayerNames?: boolean }
  ): Result<PgnPreview, ChessDomainError>;
  getLegalMoves(square?: Square): Move[];
  isLegalMove(move: MoveInput): boolean;
  getPiece(square: Square): Piece | null;
  getPosition(): Position;
  getStatus(): GameStatus;
  getHistory(): Move[];
  getCapturedPieces(): CapturedPieces;
  getChessGame(): ChessGame;
}

/** Extra content to write into an exported PGN. */
export interface PgnExportOptions {
  /** One evaluation per move played, written as `[%eval]`; undefined skips a move. */
  readonly evaluations?: readonly (PgnEval | undefined)[] | undefined;
  /**
   * Leave every `[%…]` command out of the comments (clock times, evaluations,
   * arrows), keeping their words. `evaluations` are still written after.
   */
  readonly plainComments?: boolean | undefined;
  /** Leave the side lines out; the main line keeps its comments and marks. */
  readonly mainLineOnly?: boolean | undefined;
  /**
   * One review mark per move played, as a NAG (`$6`, `$2`, `$4`); undefined
   * skips a move. A move that already has a mark keeps its own.
   */
  readonly reviewMarks?: readonly (number | undefined)[] | undefined;
}
