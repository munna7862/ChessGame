import { describe, it, expect, beforeEach } from "vitest";
import fc from "fast-check";
import { fireEvent, render, screen } from "@testing-library/react";
import App from "../../../App";
import { createGameSession } from "../GameSessionController";
import { resolveNewGameSession } from "../types";
import { chess960StartFen } from "../../../domain/chess";
import { validatePositionFen } from "../../../domain/chess/adapters/variantAdapter";

/**
 * Phase 13 · Sprint 23: Chess960 positions by FEN
 * Reference: docs/testing/test_cases_catalog_P13_S23.md
 */

/** Chess960 position 0 in Shredder-FEN (rooks on f and h). */
const SHREDDER = "bbqnnrkr/pppppppp/8/8/8/8/PPPPPPPP/BBQNNRKR w HFhf - 0 1";

/** Kings on e, rooks on b and g with castling rights: only Chess960 rules fit. */
const CASTLE_READY = "1r2k1r1/pppppppp/8/8/8/8/PPPPPPPP/1R2K1R1 w GBgb - 0 1";

describe("Chess960 positions by FEN (P13-S23)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("TC-P13S23-01: a FEN whose castling needs Chess960 rules validates as Chess960", () => {
    expect(validatePositionFen(SHREDDER)).toEqual({
      isValid: true,
      variant: "chess960",
    });
    expect(validatePositionFen(chess960StartFen(0))).toEqual({
      isValid: true,
      variant: "chess960",
    });
    expect(validatePositionFen(chess960StartFen(518))).toEqual({
      isValid: true,
      variant: "standard",
    });
    const broken = validatePositionFen(
      "bbqnnrkr/pppppppp/8/8/8/8/PPPPPPPP/BBQNNRKR w HFhf - x 1"
    );
    expect(broken.isValid).toBe(false);
    expect(broken.error).toBeTruthy();
  });

  it("TC-P13S23-02: property: every Chess960 start position validates, as Chess960 exactly when king or rooks are off their standard squares", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 959 }), (id) => {
        const fen = chess960StartFen(id);
        const check = validatePositionFen(fen);
        const backRank = fen.split("/")[7]!.split(" ")[0]!;
        const standardLayout =
          backRank[4] === "K" && backRank[0] === "R" && backRank[7] === "R";
        expect(check.isValid).toBe(true);
        expect(check.variant).toBe(standardLayout ? "standard" : "chess960");
      }),
      { numRuns: 120 }
    );
  });

  it("TC-P13S23-03: loading a Chess960 FEN plays it under Chess960 rules and drops the old move tree", () => {
    const session = createGameSession();
    session.importPgnGame("1. e4 {note} (1. d4) e5 *");
    expect(session.getState().pgnAnnotations).toBeDefined();
    expect(session.loadFen(CASTLE_READY).success).toBe(true);
    expect(session.getState().pgnAnnotations).toBeUndefined();
    expect(session.getHistory()).toHaveLength(0);
    // Castle king-side by moving the king onto its rook.
    const castle = session.makeMove({ from: "e1", to: "g1" });
    expect(castle.success).toBe(true);
    if (castle.success) expect(castle.data.san).toBe("O-O");
    expect(session.exportPgn()).toContain('[Variant "Chess960"]');
  });

  it("TC-P13S23-04: a Chess960 game loaded by FEN survives a restart", () => {
    const session = createGameSession();
    session.loadFen(SHREDDER);
    session.makeMove({ from: "g2", to: "g3" });
    const snapshot = session.toSnapshot("w");
    const restored = createGameSession();
    expect(restored.restoreSession(snapshot).success).toBe(true);
    expect(restored.exportFen()).toBe(session.exportFen());
    expect(restored.getState().variant).toBe("chess960");
  });

  it("TC-P13S23-05: a custom new-game position that needs Chess960 rules starts a Chess960 game", () => {
    const resolved = resolveNewGameSession({
      mode: "human_vs_human",
      player1Name: "Ana",
      player2Name: "Ben",
      player1Color: "w",
      initialFen: SHREDDER,
      variant: "standard",
    });
    expect(resolved.config.variant).toBe("chess960");
    expect(resolved.config.initialFen).toBe(SHREDDER);
    const standard = resolveNewGameSession({
      mode: "human_vs_human",
      player1Name: "Ana",
      player2Name: "Ben",
      player1Color: "w",
      initialFen: chess960StartFen(518),
      variant: "standard",
    });
    expect(standard.config.variant).toBe("standard");
  });

  it("TC-P13S23-06: the FEN dialog says it is a Chess960 position and loads it", () => {
    render(<App />);
    fireEvent.click(screen.getByTestId("btn-fen-workflow"));
    fireEvent.change(screen.getByTestId("fen-input-textarea"), {
      target: { value: SHREDDER },
    });
    expect(screen.getByTestId("fen-validation-card")).toHaveTextContent(
      "Valid Chess960 Position"
    );
    fireEvent.click(screen.getByTestId("btn-load-fen"));
    expect(screen.getByTestId("board-square-a1")).toHaveAttribute(
      "aria-label",
      expect.stringMatching(/bishop/i)
    );

    fireEvent.click(screen.getByTestId("btn-fen-workflow"));
    fireEvent.change(screen.getByTestId("fen-input-textarea"), {
      target: { value: CASTLE_READY },
    });
    fireEvent.click(screen.getByTestId("btn-load-fen"));
    fireEvent.click(screen.getByTestId("board-square-e1"));
    fireEvent.click(screen.getByTestId("board-square-g1"));
    expect(screen.getByTestId("move-cell-0")).toHaveTextContent("O-O");
  });
});
