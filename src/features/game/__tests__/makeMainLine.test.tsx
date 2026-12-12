import { describe, it, expect, beforeEach } from "vitest";
import fc from "fast-check";
import { fireEvent, render, screen } from "@testing-library/react";
import App from "../../../App";
import { createGameSession } from "../GameSessionController";

/**
 * Phase 13 · Sprint 22: make a side line the main line
 * Reference: docs/testing/test_cases_catalog_P13_S22.md
 */

const ANNOTATED = `[Event "Training"]
[White "Ana"]
[Black "Ben"]
[Result "*"]

1. e4 e5 2. Nf3 {main} (2. f4 exf4 3. Nf3 (3. Bc4 Qh4+)) 2... Nc6 3. Bb5! a6?! *`;

const ORIGINAL_MOVES =
  "1. e4 e5 2. Nf3 {main} (2. f4 exf4 3. Nf3 (3. Bc4 Qh4+)) 2... Nc6 3. Bb5 $1 a6 $6 *";

function importedSession() {
  const session = createGameSession();
  const imported = session.importPgnGame(ANNOTATED);
  if (!imported.success) throw new Error(imported.error.message);
  return session;
}

function movesOf(pgn: string): string {
  return pgn.trim().split("\n").pop() ?? "";
}

function importInApp(pgn: string) {
  render(<App />);
  fireEvent.click(screen.getByTestId("btn-import-pgn"));
  fireEvent.change(screen.getByTestId("pgn-import-textarea"), {
    target: { value: pgn },
  });
  fireEvent.click(screen.getByTestId("btn-confirm-import-pgn"));
}

describe("making a side line the main line (P13-S22)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("TC-P13S22-01: the game plays the side line and the old moves become its side line", () => {
    const session = importedSession();
    const promoted = session.promoteSideLine("p2v0.1");
    expect(promoted).toEqual({ success: true, data: 3 });
    expect(session.getHistory().map((move) => move.san)).toEqual([
      "e4",
      "e5",
      "f4",
      "exf4",
      "Nf3",
    ]);
    expect(movesOf(session.exportPgn())).toBe(
      "1. e4 e5 2. f4 (2. Nf3 {main} 2... Nc6 3. Bb5 $1 a6 $6) 2... exf4 3. Nf3 (3. Bc4 Qh4+) *"
    );
  });

  it("TC-P13S22-02: a nested side line plays through its parents", () => {
    const session = importedSession();
    expect(session.promoteSideLine("p2v0.2v0.0")).toEqual({
      success: true,
      data: 4,
    });
    expect(movesOf(session.exportPgn())).toBe(
      "1. e4 e5 2. f4 (2. Nf3 {main} 2... Nc6 3. Bb5 $1 a6 $6) 2... exf4 3. Bc4 (3. Nf3) 3... Qh4+ *"
    );
  });

  it("TC-P13S22-09: comments and marks on a chosen nested line and its parents are kept exactly once", () => {
    const session = createGameSession();
    const imported = session.importPgnGame(`[Event "Training"]
[Result "*"]

1. e4 e5 2. Nf3 {main} (2. f4 {gambit} 2... exf4! 3. Nf3 (3. Bc4 {bishop} 3... Qh4+!? {check} 4. Kf1 $2) 3... g5) 2... Nc6 *`);
    expect(imported.success).toBe(true);
    expect(session.promoteSideLine("p2v0.2v0.0")).toEqual({
      success: true,
      data: 4,
    });
    expect(movesOf(session.exportPgn())).toBe(
      "1. e4 e5 2. f4 {gambit} (2. Nf3 {main} 2... Nc6) 2... exf4 $1 3. Bc4 {bishop} (3. Nf3 g5) 3... Qh4+ $5 {check} 4. Kf1 $2 *"
    );
  });

  it("TC-P13S22-10: a line nested at the first move keeps its own comment and mark on the new game move", () => {
    const session = createGameSession();
    const imported = session.importPgnGame(`[Event "Training"]
[Result "*"]

1. e4 {main} (1. d4 {parent} (1. c4!? {chosen}) 1... d5) 1... e5 *`);
    expect(imported.success).toBe(true);
    expect(session.promoteSideLine("p0v0.0v0.0")).toEqual({
      success: true,
      data: 0,
    });
    const first = session.getState().pgnAnnotations?.moves[0];
    expect(first?.san).toBe("c4");
    expect(first?.comment).toBe("chosen");
    expect(first?.nags).toEqual([5]);
    expect(session.getHistory().map((move) => move.san)).toEqual(["c4"]);
    expect(movesOf(session.exportPgn())).toBe(
      "1. c4 $5 {chosen} (1. e4 {main} 1... e5) (1. d4 {parent} 1... d5) *"
    );
  });

  it("TC-P13S22-11: of two side lines starting with the same move, the chosen one becomes the game", () => {
    const session = createGameSession();
    const imported = session.importPgnGame(`[Event "Training"]
[Result "*"]

1. e4 {main} (1. d4 {other} 1... d5) (1. d4!? {chosen} 1... Nf6) 1... e5 *`);
    expect(imported.success).toBe(true);
    expect(session.promoteSideLine("p0v1.0")).toEqual({
      success: true,
      data: 0,
    });
    const first = session.getState().pgnAnnotations?.moves[0];
    expect(first?.comment).toBe("chosen");
    expect(first?.nags).toEqual([5]);
    expect(session.getHistory().map((move) => move.san)).toEqual(["d4", "Nf6"]);
    expect(movesOf(session.exportPgn())).toBe(
      "1. d4 $5 {chosen} (1. e4 {main} 1... e5) (1. d4 {other} 1... d5) 1... Nf6 *"
    );
  });

  it("TC-P13S22-03: an unknown side line changes nothing", () => {
    const session = importedSession();
    const before = session.exportPgn();
    for (const path of ["nope", "p2v1.0", "p2v0.9", "p9v0.0", "p2v0.0v0.0"]) {
      expect(session.promoteSideLine(path).success).toBe(false);
    }
    expect(session.exportPgn()).toBe(before);
    expect(session.getHistory()).toHaveLength(6);
  });

  it("TC-P13S22-04: property: making the old moves the main line again restores the game", () => {
    fc.assert(
      fc.property(
        fc.constantFrom(
          "p2v0.0",
          "p2v0.1",
          "p2v0.2",
          "p2v0.2v0.0",
          "p2v0.2v0.1"
        ),
        (path) => {
          const session = importedSession();
          expect(session.promoteSideLine(path).success).toBe(true);
          // The old main line hangs on the move that replaced 2. Nf3.
          expect(session.promoteSideLine("p2v0.0").success).toBe(true);
          const pgn = movesOf(session.exportPgn());
          if (path.includes("v0.2v")) {
            // The nested line was played, so 3. Bc4 now leads its line.
            expect(pgn).toContain("2. Nf3 {main} (2. f4 exf4 3. Bc4");
          } else {
            expect(pgn).toBe(ORIGINAL_MOVES);
          }
        }
      ),
      { numRuns: 20 }
    );
  });

  it("TC-P13S22-05: in the app, Make main line plays the side line and shows its move", () => {
    importInApp(ANNOTATED);
    fireEvent.click(screen.getByTestId("sideline-move-p2v0.1"));
    fireEvent.click(screen.getByTestId("btn-promote-side-line"));
    expect(screen.queryByTestId("sideline-banner")).toBeNull();
    expect(screen.getByTestId("history-review-banner")).toHaveTextContent(
      "Reviewing ply 4 of 5"
    );
    expect(screen.getByTestId("move-cell-2")).toHaveTextContent("f4");
    expect(screen.getByTestId("move-cell-3")).toHaveTextContent("exf4");
    expect(screen.getByTestId("sideline-move-p2v0.0")).toHaveTextContent("Nf3");
    expect(screen.queryByTestId("move-comment-2")).toBeNull();
    expect(screen.getByTestId("sideline-comment-p2v0.0")).toHaveTextContent(
      "main"
    );
  });

  it("TC-P13S22-06: a side line's last move shows the live position once it is the game", () => {
    importInApp(ANNOTATED);
    fireEvent.click(screen.getByTestId("sideline-move-p2v0.2v0.1"));
    fireEvent.click(screen.getByTestId("btn-promote-side-line"));
    expect(screen.queryByTestId("sideline-banner")).toBeNull();
    expect(screen.queryByTestId("history-review-banner")).toBeNull();
    expect(screen.getByTestId("move-cell-5")).toHaveTextContent("Qh4+");
  });

  it("TC-P13S22-07: not offered while trying moves", () => {
    importInApp(ANNOTATED);
    fireEvent.click(screen.getByTestId("sideline-move-p2v0.1"));
    expect(screen.getByTestId("btn-promote-side-line")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("btn-explore-side-line"));
    expect(screen.queryByTestId("btn-promote-side-line")).toBeNull();
  });

  it("TC-P13S22-08: not offered once the game is over", () => {
    importInApp(`[Event "Fool's mate"]
[Result "0-1"]

1. f3 e5 (1... e6) 2. g4 Qh4# 0-1`);
    fireEvent.click(screen.getByTestId("sideline-move-p1v0.0"));
    expect(screen.getByTestId("sideline-banner")).toBeInTheDocument();
    expect(screen.queryByTestId("btn-promote-side-line")).toBeNull();
  });
});
