import type { Color, GameStatus, Move } from "../../domain/chess/types";
import type { EndgameDrill } from "./endgameDrills";

/**
 * Goal checking for endgame drills.
 * Reference: planning/sprints/P13-S32-endgame-trainer.md (scope 2).
 */

export type DrillOutcome = "in_progress" | "achieved" | "not_achieved";

/** Who plays each side, as the session reports it. */
export interface DrillPlayers {
  readonly w: { readonly type: "human" | "engine" };
  readonly b: { readonly type: "human" | "engine" };
}

export interface DrillOutcomeInput {
  readonly drill: EndgameDrill;
  readonly status: GameStatus;
  /** Moves the user has played since the drill started (after undos). */
  readonly userMoves: number;
  readonly players: DrillPlayers;
}

/** "Win" or "Hold the draw". */
export function drillGoalLabel(drill: EndgameDrill): string {
  return drill.goal === "win" ? "Win" : "Hold the draw";
}

/** "You play White" or "You play Black". */
export function drillSideLabel(drill: EndgameDrill): string {
  return drill.userSide === "w" ? "You play White" : "You play Black";
}

/**
 * The goal bar's line: "Win: checkmate the lone king", or for a hold drill
 * "Hold the draw: 3 of 20 moves".
 */
export function drillGoalText(drill: EndgameDrill, userMoves: number): string {
  if (drill.goal === "win") {
    const objective = drill.objective;
    return `Win: ${objective.charAt(0).toLowerCase()}${objective.slice(1)}`;
  }
  const held = Math.min(userMoves, drill.holdMoves);
  return `Hold the draw: ${held} of ${drill.holdMoves} moves`;
}

/** The user's moves in the game's history. */
export function countUserMoves(history: readonly Move[], side: Color): number {
  return history.filter((move) => move.piece.color === side).length;
}

/**
 * True while the game is still the drill's: the user on their side and the
 * engine on the other. After "Continue as two players" it is not.
 */
export function isDrillLineup(
  drill: EndgameDrill,
  players: DrillPlayers
): boolean {
  const engineSide: Color = drill.userSide === "w" ? "b" : "w";
  return (
    players[drill.userSide].type === "human" &&
    players[engineSide].type === "engine"
  );
}

/**
 * Whether the drill's goal is met, missed, or still open.
 * - Win: achieved by the user's checkmate only.
 * - Hold: achieved by a draw by rule, or once the user has played the
 *   drill's number of moves; a draw by agreement counts only from then on,
 *   so agreeing a draw early earns nothing. A loss is not achieved.
 * - A game whose players changed earns nothing, whatever the result.
 */
export function drillOutcome({
  drill,
  status,
  userMoves,
  players,
}: DrillOutcomeInput): DrillOutcome {
  if (!isDrillLineup(drill, players)) {
    return "not_achieved";
  }

  if (drill.goal === "win") {
    if (!status.isOver) return "in_progress";
    return status.state === "checkmate" && status.winner === drill.userSide
      ? "achieved"
      : "not_achieved";
  }

  const heldLongEnough = userMoves >= drill.holdMoves;
  if (!status.isOver) {
    return heldLongEnough ? "achieved" : "in_progress";
  }
  if (status.winner !== null) {
    return status.winner === drill.userSide ? "achieved" : "not_achieved";
  }
  if (status.state === "draw_agreement") {
    return heldLongEnough ? "achieved" : "not_achieved";
  }
  return status.inDraw ? "achieved" : "not_achieved";
}
