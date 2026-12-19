import type { Color } from "../../domain/chess/types";
import type { TimeControl } from "../../domain/clock/types";

/**
 * Endgame drills: classic positions the user plays out against the engine.
 * Reference: planning/sprints/P13-S32-endgame-trainer.md and the golden FENs
 * in docs/testing/test_cases_catalog_P13_S32.md (each checked with chess.js
 * and the bundled Stockfish).
 */

export type EndgameDrillGroupId =
  "basic-mates" | "pawn-endings" | "rook-endings";

export interface EndgameDrillGroup {
  readonly id: EndgameDrillGroupId;
  readonly name: string;
}

interface EndgameDrillBase {
  readonly id: string;
  readonly group: EndgameDrillGroupId;
  readonly name: string;
  /** The side the user plays; the engine plays the other one. */
  readonly userSide: Color;
  /** What the user has to do, shown in the dialog and the goal bar. */
  readonly objective: string;
  /** One line of advice, shown before the drill starts. */
  readonly hint: string;
  readonly fen: string;
}

/** Achieved by checkmate only. */
export interface WinDrill extends EndgameDrillBase {
  readonly goal: "win";
}

/** Achieved by a draw by rule, or by this many user moves without losing. */
export interface HoldDrill extends EndgameDrillBase {
  readonly goal: "hold";
  readonly holdMoves: number;
}

export type EndgameDrill = WinDrill | HoldDrill;

/** The engine plays every drill at its strongest level. */
export const DRILL_ENGINE_LEVEL = 8;

/**
 * Drills are untimed: the New Game dialog's untimed preset, passed
 * explicitly so a drill started after a timed game is untimed too.
 */
export const DRILL_TIME_CONTROL: TimeControl = {
  type: "none",
  initialMs: 0,
  incrementMs: 0,
  label: "Unlimited (Untimed)",
};

/** User moves a hold drill asks for, when the draw does not come sooner. */
export const DEFAULT_HOLD_MOVES = 20;

export const ENDGAME_DRILL_GROUPS: readonly EndgameDrillGroup[] = [
  { id: "basic-mates", name: "Basic mates" },
  { id: "pawn-endings", name: "Pawn endings" },
  { id: "rook-endings", name: "Rook endings" },
];

export const ENDGAME_DRILLS: readonly EndgameDrill[] = [
  {
    id: "kqk",
    group: "basic-mates",
    name: "King and queen vs king",
    userSide: "w",
    goal: "win",
    objective: "Checkmate the lone king",
    hint: "Box the king in with your queen a knight's move away, bring your king up, and watch out for stalemate.",
    fen: "8/8/8/3k4/8/8/8/Q3K3 w - - 0 1",
  },
  {
    id: "krk",
    group: "basic-mates",
    name: "King and rook vs king",
    userSide: "w",
    goal: "win",
    objective: "Checkmate the lone king",
    hint: "Cut the king off with your rook, bring your king opposite it, then check along the edge.",
    fen: "8/8/8/4k3/8/8/8/R3K3 w - - 0 1",
  },
  {
    id: "kbbk",
    group: "basic-mates",
    name: "Two bishops vs king",
    userSide: "w",
    goal: "win",
    objective: "Checkmate the lone king",
    hint: "Side by side, the bishops make a wall: push the king to a corner with your own king's help.",
    fen: "8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1",
  },
  {
    id: "kbnk",
    group: "basic-mates",
    name: "Bishop and knight vs king",
    userSide: "w",
    goal: "win",
    objective: "Checkmate the lone king",
    hint: "Drive the king to a corner of your bishop's colour, then mate with king, bishop and knight together.",
    fen: "8/8/8/4k3/8/8/8/2B1KN2 w - - 0 1",
  },
  {
    id: "kpk-key-square",
    group: "pawn-endings",
    name: "King and pawn: the key square",
    userSide: "w",
    goal: "win",
    objective: "Promote the pawn and checkmate",
    hint: "Your king already stands on a key square: keep it ahead of the pawn and the pawn will queen.",
    fen: "4k3/8/3K4/8/4P3/8/8/8 w - - 0 1",
  },
  {
    id: "kpk-opposition",
    group: "pawn-endings",
    name: "King and pawn: the opposition",
    userSide: "b",
    goal: "hold",
    holdMoves: DEFAULT_HOLD_MOVES,
    objective: "Hold the draw",
    hint: "Stay in front of the pawn and take the opposition whenever the white king steps up.",
    fen: "8/8/4k3/8/4P3/4K3/8/8 w - - 0 1",
  },
  {
    id: "lucena",
    group: "rook-endings",
    name: "Lucena position",
    userSide: "w",
    goal: "win",
    objective: "Promote the pawn and checkmate",
    hint: "Build a bridge: bring your rook to the fourth rank so it can block the checks.",
    fen: "1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1",
  },
  {
    id: "philidor",
    group: "rook-endings",
    name: "Philidor position",
    userSide: "b",
    goal: "hold",
    holdMoves: DEFAULT_HOLD_MOVES,
    objective: "Hold the draw",
    hint: "Keep your rook on the sixth rank until the pawn steps onto it, then check the king from behind.",
    fen: "3k4/1R6/r7/3PK3/8/8/8/8 b - - 0 1",
  },
];

/** The drill after this one in the list, wrapping round to the first. */
export function nextDrill(
  drills: readonly EndgameDrill[],
  current: EndgameDrill
): EndgameDrill | undefined {
  if (drills.length === 0) return undefined;
  const index = drills.findIndex((drill) => drill.id === current.id);
  return drills[(index + 1) % drills.length];
}
