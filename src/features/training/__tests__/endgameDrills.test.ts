import { describe, it, expect } from "vitest";
import { validateFen } from "../../../domain/chess/fen";
import { createAdapterForFen } from "../../../domain/chess/adapters/variantAdapter";
import {
  DEFAULT_HOLD_MOVES,
  DRILL_ENGINE_LEVEL,
  DRILL_TIME_CONTROL,
  ENDGAME_DRILLS,
  ENDGAME_DRILL_GROUPS,
  nextDrill,
} from "../endgameDrills";
import { TIME_CONTROL_PRESETS } from "../../../domain/clock/timeControl";

/**
 * Phase 13 · Sprint 32: Endgame Trainer
 * Reference: docs/testing/test_cases_catalog_P13_S32.md
 */

// The plan's table: group, user's side and goal for each drill, in order.
const EXPECTED = [
  ["kqk", "basic-mates", "w", "win"],
  ["krk", "basic-mates", "w", "win"],
  ["kbbk", "basic-mates", "w", "win"],
  ["kbnk", "basic-mates", "w", "win"],
  ["kpk-key-square", "pawn-endings", "w", "win"],
  ["kpk-opposition", "pawn-endings", "b", "hold"],
  ["lucena", "rook-endings", "w", "win"],
  ["philidor", "rook-endings", "b", "hold"],
] as const;

// The golden drill positions (catalog §2.1) and their side to move.
const GOLDEN_FENS: Record<string, string> = {
  kqk: "8/8/8/3k4/8/8/8/Q3K3 w - - 0 1",
  krk: "8/8/8/4k3/8/8/8/R3K3 w - - 0 1",
  kbbk: "8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1",
  kbnk: "8/8/8/4k3/8/8/8/2B1KN2 w - - 0 1",
  "kpk-key-square": "4k3/8/3K4/8/4P3/8/8/8 w - - 0 1",
  "kpk-opposition": "8/8/4k3/8/4P3/4K3/8/8 w - - 0 1",
  lucena: "1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1",
  philidor: "3k4/1R6/r7/3PK3/8/8/8/8 b - - 0 1",
};

describe("the endgame drill list (P13-S32)", () => {
  it("TC-P13S32-01: eight legal, unfinished drills in three groups, matching the plan", () => {
    expect(ENDGAME_DRILL_GROUPS.map((group) => group.id)).toEqual([
      "basic-mates",
      "pawn-endings",
      "rook-endings",
    ]);
    expect(ENDGAME_DRILLS).toHaveLength(8);
    expect(new Set(ENDGAME_DRILLS.map((drill) => drill.id)).size).toBe(8);

    ENDGAME_DRILLS.forEach((drill, index) => {
      const [id, group, userSide, goal] = EXPECTED[index]!;
      expect(drill).toMatchObject({ id, group, userSide, goal });
      expect(drill.fen).toBe(GOLDEN_FENS[id]);
      expect(drill.name.trim().length).toBeGreaterThan(0);
      expect(drill.objective.trim().length).toBeGreaterThan(0);
      expect(drill.hint.trim().length).toBeGreaterThan(10);
      if (drill.goal === "hold") {
        expect(drill.holdMoves).toBe(DEFAULT_HOLD_MOVES);
      }

      expect(validateFen(drill.fen)).toEqual({ isValid: true });
      const adapter = createAdapterForFen(drill.fen);
      expect(adapter.exportFen()).toBe(drill.fen);
      expect(adapter.getStatus()).toMatchObject({
        state: "active",
        isOver: false,
      });
    });

    // Both hold drills start with the engine (White) to move in the
    // opposition drill, and with the user to move in the Philidor.
    expect(GOLDEN_FENS["kpk-opposition"]!.split(" ")[1]).toBe("w");
    expect(GOLDEN_FENS.philidor!.split(" ")[1]).toBe("b");
    expect(DEFAULT_HOLD_MOVES).toBe(20);
  });

  it("TC-P13S32-01: drills use the engine's top level and the untimed preset; Next drill wraps round", () => {
    expect(DRILL_ENGINE_LEVEL).toBe(8);
    expect(TIME_CONTROL_PRESETS).toContainEqual(DRILL_TIME_CONTROL);
    expect(DRILL_TIME_CONTROL.type).toBe("none");

    const first = ENDGAME_DRILLS[0]!;
    const last = ENDGAME_DRILLS[ENDGAME_DRILLS.length - 1]!;
    expect(nextDrill(ENDGAME_DRILLS, first)?.id).toBe("krk");
    expect(nextDrill(ENDGAME_DRILLS, last)?.id).toBe("kqk");
    expect(nextDrill([], first)).toBeUndefined();
  });
});
