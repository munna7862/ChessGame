import { describe, it, expect } from "vitest";
import { createAdapterForFen } from "../../../domain/chess/adapters/variantAdapter";
import type {
  Color,
  GameStatus,
  Move,
  Square,
} from "../../../domain/chess/types";
import type { ChessAdapterPort } from "../../../domain/chess/ports";
import type { HoldDrill, WinDrill } from "../endgameDrills";
import {
  countUserMoves,
  drillGoalText,
  drillOutcome,
  isDrillLineup,
  type DrillPlayers,
} from "../endgameTrainer";

/**
 * Phase 13 · Sprint 32: Endgame Trainer — goal checking.
 * Reference: docs/testing/test_cases_catalog_P13_S32.md (§2.2 fixtures)
 */

const MATE_IN_ONE = "6k1/5ppp/4R3/8/8/8/8/6K1 w - - 0 1"; // Re8#
const STALEMATE_IN_ONE = "7k/8/8/6Q1/8/8/8/6K1 w - - 0 1"; // Qg6
const BARE_KINGS = "8/8/8/8/8/8/4kP2/7K b - - 0 1"; // Kxf2
// The mate fixture mirrored: Black mates with Re1#.
const MATED_IN_ONE = "6k1/8/8/8/8/4r3/5PPP/6K1 b - - 0 1";
// The queen hangs to the black king: Kxc2 leaves bare kings.
const QUEEN_HANGS = "8/8/8/8/8/3k4/2Q5/7K b - - 0 1";
const KQK_FIFTY = "8/8/8/3k4/8/8/8/Q3K3 w - - 99 60";
const KQK = "8/8/8/3k4/8/8/8/Q3K3 w - - 0 1";
const PHILIDOR = "3k4/1R6/r7/3PK3/8/8/8/8 b - - 0 1";
const PHILIDOR_FIFTY = "3k4/1R6/r7/3PK3/8/8/8/8 b - - 99 60";

function winDrill(fen: string): WinDrill {
  return {
    id: "test-win",
    group: "basic-mates",
    name: "Test win",
    userSide: "w",
    goal: "win",
    objective: "Checkmate the lone king",
    hint: "A hint for the test drill.",
    fen,
  };
}

function holdDrill(fen: string, holdMoves = 20): HoldDrill {
  return {
    id: "test-hold",
    group: "rook-endings",
    name: "Test hold",
    userSide: "b",
    goal: "hold",
    holdMoves,
    objective: "Hold the draw",
    hint: "A hint for the test drill.",
    fen,
  };
}

function lineup(userSide: Color): DrillPlayers {
  return userSide === "w"
    ? { w: { type: "human" }, b: { type: "engine" } }
    : { w: { type: "engine" }, b: { type: "human" } };
}

const TWO_HUMANS: DrillPlayers = { w: { type: "human" }, b: { type: "human" } };

/** Plays the moves from the FEN and returns the adapter. */
function play(
  fen: string,
  moves: ReadonlyArray<readonly [Square, Square]>
): ChessAdapterPort {
  const game = createAdapterForFen(fen);
  for (const [from, to] of moves) {
    const result = game.makeMove({ from, to });
    if (!result.success) {
      throw new Error(`illegal move ${from}${to} in ${game.exportFen()}`);
    }
  }
  return game;
}

function statusOf(
  fen: string,
  moves: ReadonlyArray<readonly [Square, Square]>
): GameStatus {
  return play(fen, moves).getStatus();
}

// Kings shuffle so the start position comes round a third time.
const KQK_REPEAT: ReadonlyArray<readonly [Square, Square]> = [
  ["e1", "e2"],
  ["d5", "d6"],
  ["e2", "e1"],
  ["d6", "d5"],
  ["e1", "e2"],
  ["d5", "d6"],
  ["e2", "e1"],
  ["d6", "d5"],
];
const PHILIDOR_REPEAT: ReadonlyArray<readonly [Square, Square]> = [
  ["d8", "c8"],
  ["b7", "h7"],
  ["c8", "d8"],
  ["h7", "b7"],
  ["d8", "c8"],
  ["b7", "h7"],
  ["c8", "d8"],
  ["h7", "b7"],
];

describe("win drills (P13-S32)", () => {
  it("TC-P13S32-02: achieved only by the user's checkmate", () => {
    const mate = winDrill(MATE_IN_ONE);
    const outcome = (status: GameStatus, userMoves = 1) =>
      drillOutcome({ drill: mate, status, userMoves, players: lineup("w") });

    // Re8#: achieved.
    const mated = statusOf(MATE_IN_ONE, [["e6", "e8"]]);
    expect(mated).toMatchObject({ state: "checkmate", winner: "w" });
    expect(outcome(mated)).toBe("achieved");

    // A game still running is in progress, however many moves were made.
    expect(outcome(statusOf(MATE_IN_ONE, []), 0)).toBe("in_progress");
    expect(outcome(statusOf(MATE_IN_ONE, [["e6", "e7"]]), 40)).toBe(
      "in_progress"
    );

    // Qg6 stalemates: not achieved.
    const stalemate = statusOf(STALEMATE_IN_ONE, [["g5", "g6"]]);
    expect(stalemate.state).toBe("stalemate");
    expect(outcome(stalemate)).toBe("not_achieved");

    // Threefold repetition.
    const threefold = statusOf(KQK, KQK_REPEAT);
    expect(threefold.state).toBe("draw_threefold_repetition");
    expect(outcome(threefold, 4)).toBe("not_achieved");

    // The 50-move rule.
    const fifty = statusOf(KQK_FIFTY, [["a1", "a2"]]);
    expect(fifty.state).toBe("draw_fifty_moves");
    expect(outcome(fifty)).toBe("not_achieved");

    // Insufficient material: the queen is lost.
    const bare = statusOf(QUEEN_HANGS, [["d3", "c2"]]);
    expect(bare.state).toBe("draw_insufficient_material");
    expect(outcome(bare, 0)).toBe("not_achieved");

    // Resigning, losing on time and being checkmated.
    const resigned = play(MATE_IN_ONE, []);
    expect(resigned.resign("w").success).toBe(true);
    expect(outcome(resigned.getStatus(), 0)).toBe("not_achieved");
    const flagged = play(MATE_IN_ONE, []);
    expect(flagged.timeout("w").success).toBe(true);
    expect(outcome(flagged.getStatus(), 0)).toBe("not_achieved");
    const lost = statusOf(MATED_IN_ONE, [["e3", "e1"]]);
    expect(lost).toMatchObject({ state: "checkmate", winner: "b" });
    expect(outcome(lost, 0)).toBe("not_achieved");

    // A draw agreed earns a win drill nothing, whatever the move count.
    const agreed = play(MATE_IN_ONE, []);
    expect(agreed.agreeDraw().success).toBe(true);
    expect(outcome(agreed.getStatus(), 40)).toBe("not_achieved");
  });
});

describe("hold drills (P13-S32)", () => {
  it("TC-P13S32-03: each draw by rule is achieved, and so is a win by the user", () => {
    const outcome = (fen: string, status: GameStatus, userMoves: number) =>
      drillOutcome({
        drill: holdDrill(fen),
        status,
        userMoves,
        players: lineup("b"),
      });

    // Kxf2: insufficient material.
    const bare = statusOf(BARE_KINGS, [["e2", "f2"]]);
    expect(bare.state).toBe("draw_insufficient_material");
    expect(outcome(BARE_KINGS, bare, 1)).toBe("achieved");

    // The engine stalemates the user.
    const stalemate = statusOf(STALEMATE_IN_ONE, [["g5", "g6"]]);
    expect(stalemate.state).toBe("stalemate");
    expect(outcome(STALEMATE_IN_ONE, stalemate, 0)).toBe("achieved");

    // Threefold repetition after four moves of the user's.
    const threefold = statusOf(PHILIDOR, PHILIDOR_REPEAT);
    expect(threefold.state).toBe("draw_threefold_repetition");
    expect(outcome(PHILIDOR, threefold, 4)).toBe("achieved");

    // The 50-move rule.
    const fifty = statusOf(PHILIDOR_FIFTY, [["a6", "a8"]]);
    expect(fifty.state).toBe("draw_fifty_moves");
    expect(outcome(PHILIDOR_FIFTY, fifty, 1)).toBe("achieved");

    // The user mates the engine.
    const userMates = statusOf(MATED_IN_ONE, [["e3", "e1"]]);
    expect(userMates).toMatchObject({ state: "checkmate", winner: "b" });
    expect(outcome(MATED_IN_ONE, userMates, 1)).toBe("achieved");
  });

  it("TC-P13S32-03: a draw by agreement counts only at the hold target; losing is not achieved", () => {
    const drill = holdDrill(PHILIDOR);
    const outcome = (status: GameStatus, userMoves: number) =>
      drillOutcome({ drill, status, userMoves, players: lineup("b") });

    const agreed = play(PHILIDOR, []);
    expect(agreed.agreeDraw().success).toBe(true);
    const agreement = agreed.getStatus();
    expect(agreement.state).toBe("draw_agreement");
    expect(outcome(agreement, 0)).toBe("not_achieved");
    expect(outcome(agreement, 19)).toBe("not_achieved");
    expect(outcome(agreement, 20)).toBe("achieved");

    // A running game: in progress up to 19 moves, achieved at 20.
    const running = statusOf(PHILIDOR, []);
    expect(outcome(running, 0)).toBe("in_progress");
    expect(outcome(running, 19)).toBe("in_progress");
    expect(outcome(running, 20)).toBe("achieved");

    // Being checkmated (Re8#), resigning or losing on time is not achieved.
    const mated = statusOf(MATE_IN_ONE, [["e6", "e8"]]);
    expect(mated).toMatchObject({ state: "checkmate", winner: "w" });
    expect(outcome(mated, 25)).toBe("not_achieved");
    const resigned = play(PHILIDOR, []);
    expect(resigned.resign("b").success).toBe(true);
    expect(outcome(resigned.getStatus(), 25)).toBe("not_achieved");
    const flagged = play(PHILIDOR, []);
    expect(flagged.timeout("b").success).toBe(true);
    expect(outcome(flagged.getStatus(), 25)).toBe("not_achieved");

    // A hold drill of two moves.
    const short = holdDrill(PHILIDOR, 2);
    expect(
      drillOutcome({
        drill: short,
        status: running,
        userMoves: 1,
        players: lineup("b"),
      })
    ).toBe("in_progress");
    expect(
      drillOutcome({
        drill: short,
        status: running,
        userMoves: 2,
        players: lineup("b"),
      })
    ).toBe("achieved");
  });

  it("TC-P13S32-03: no credit once the players changed, whatever the result", () => {
    const philidor = holdDrill(PHILIDOR);
    expect(isDrillLineup(philidor, lineup("b"))).toBe(true);
    expect(isDrillLineup(philidor, TWO_HUMANS)).toBe(false);
    expect(isDrillLineup(philidor, lineup("w"))).toBe(false);

    const agreed = play(PHILIDOR, []);
    expect(agreed.agreeDraw().success).toBe(true);
    for (const [status, userMoves] of [
      [statusOf(PHILIDOR, []), 25],
      [agreed.getStatus(), 25],
      [statusOf(PHILIDOR, PHILIDOR_REPEAT), 4],
    ] as const) {
      expect(
        drillOutcome({
          drill: philidor,
          status,
          userMoves,
          players: TWO_HUMANS,
        })
      ).toBe("not_achieved");
    }

    // Nor for a win drill: the user's own checkmate after the switch.
    expect(
      drillOutcome({
        drill: winDrill(MATE_IN_ONE),
        status: statusOf(MATE_IN_ONE, [["e6", "e8"]]),
        userMoves: 1,
        players: TWO_HUMANS,
      })
    ).toBe("not_achieved");
  });

  it("TC-P13S32-03: counts the user's moves and words the goal", () => {
    const history: Move[] = play(
      PHILIDOR,
      PHILIDOR_REPEAT.slice(0, 5)
    ).getHistory();
    expect(countUserMoves(history, "b")).toBe(3);
    expect(countUserMoves(history, "w")).toBe(2);

    expect(drillGoalText(winDrill(MATE_IN_ONE), 7)).toBe(
      "Win: checkmate the lone king"
    );
    expect(drillGoalText(holdDrill(PHILIDOR), 3)).toBe(
      "Hold the draw: 3 of 20 moves"
    );
    expect(drillGoalText(holdDrill(PHILIDOR), 23)).toBe(
      "Hold the draw: 20 of 20 moves"
    );
  });
});
