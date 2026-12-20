import type {
  LibraryEntry,
  LibraryPlayer,
  LibraryResult,
  LibraryTermination,
} from "../../domain/library";
import { LIBRARY_TERMINATIONS } from "../../domain/library";
import type { GameSessionState, PlayerConfig } from "../game/types";

export interface BuildLibraryEntryOptions {
  /** The whole game as PGN, side lines and comments included. */
  readonly pgn: string;
  readonly eco?: string | undefined;
  readonly opening?: string | undefined;
  readonly now: number;
}

function libraryPlayer(player: PlayerConfig): LibraryPlayer {
  return {
    name: player.name,
    type: player.type,
    ...(player.type === "engine" && player.elo !== undefined
      ? { elo: player.elo }
      : player.type === "engine" && player.difficulty !== undefined
        ? { difficulty: player.difficulty }
        : {}),
  };
}

function isTermination(state: string): state is LibraryTermination {
  return (LIBRARY_TERMINATIONS as readonly string[]).includes(state);
}

/**
 * The library entry for a game that has just ended, built from the live
 * session (P13-S39). The result comes from the domain's `winner`, not from
 * the ending's name. Null while the game is not over.
 */
export function buildLibraryEntry(
  state: GameSessionState,
  { pgn, eco, opening, now }: BuildLibraryEntryOptions
): LibraryEntry | null {
  if (!state.isGameOver || !isTermination(state.status.state)) return null;
  const winner = state.status.winner;
  const result: LibraryResult =
    winner === "w" ? "1-0" : winner === "b" ? "0-1" : "1/2-1/2";
  const label = state.timeControl?.label;
  return {
    id: state.id,
    savedAt: now,
    startedAt: state.startedAt,
    endedAt: now,
    mode: state.mode,
    variant: state.variant,
    players: {
      w: libraryPlayer(state.players.w),
      b: libraryPlayer(state.players.b),
    },
    result,
    termination: state.status.state,
    plies: state.moveHistory.length,
    ...(eco ? { eco } : {}),
    ...(opening ? { opening } : {}),
    ...(state.timeControl && state.timeControl.type !== "none" && label
      ? { timeControl: label }
      : {}),
    hintsUsed: { w: state.hintsUsed.w, b: state.hintsUsed.b },
    starred: false,
    pgn,
  };
}
