import { describe, it, expect, beforeEach } from "vitest";
import fc from "fast-check";
import { fireEvent, render, screen } from "@testing-library/react";
import App from "../../../App";
import { createGameSession } from "../GameSessionController";
import { followHistory, treeForHistory } from "../sideLineEditing";
import { createChessAdapter } from "../../../domain/chess";
import {
  checkPgnTree,
  formatPgnGameTree,
  parsePgnGameTree,
} from "../../../domain/chess/pgnTree";
import type { Square } from "../../../domain/chess/types";

/**
 * Phase 13 · Sprint 19: keep the move tree when the game takes another move
 * Reference: docs/testing/test_cases_catalog_P13_S19.md
 */

const ANNOTATED = `[Event "Training"]
[White "Ana"]
[Black "Ben"]
[Result "*"]

1. e4 e5 2. Nf3 {main} (2. f4 exf4 3. Nf3) 2... Nc6 3. Bb5! a6?! *`;

function importedSession() {
  const session = createGameSession();
  const imported = session.importPgnGame(ANNOTATED);
  if (!imported.success) throw new Error(imported.error.message);
  return session;
}

function play(session: ReturnType<typeof createGameSession>, uci: string) {
  const result = session.makeMove({
    from: uci.slice(0, 2) as Square,
    to: uci.slice(2, 4) as Square,
  });
  if (!result.success) throw new Error(`Illegal test move ${uci}`);
}

describe("keeping the move tree on another move (P13-S19)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("TC-P13S19-01: the old continuation becomes the side line of the move played", () => {
    const session = importedSession();
    for (let i = 0; i < 5; i += 1) session.undo();
    play(session, "d7d5");
    expect(session.exportPgn()).toContain(
      "1. e4 d5 (1... e5 2. Nf3 {main} (2. f4 exf4 3. Nf3) 2... Nc6 3. Bb5 $1 a6 $6) *"
    );
  });

  it("TC-P13S19-02: a side line that starts with the move played becomes the main line", () => {
    const session = importedSession();
    for (let i = 0; i < 5; i += 1) session.undo();
    play(session, "e7e5");
    play(session, "f2f4");
    const tree = session.getState().pgnAnnotations!;
    expect(tree.moves.map((node) => node.san)).toEqual([
      "e4",
      "e5",
      "f4",
      "exf4",
      "Nf3",
    ]);
    expect(session.exportPgn()).toContain(
      "1. e4 e5 2. f4 (2. Nf3 {main} 2... Nc6 3. Bb5 $1 a6 $6) *"
    );
    // Following the promoted line, then leaving it, branches again.
    play(session, "d7d5");
    expect(session.exportPgn()).toContain("2... d5 (2... exf4 3. Nf3) *");
  });

  it("TC-P13S19-03: the kept tree is saved and restored", () => {
    const session = importedSession();
    session.undo();
    play(session, "g8f6");
    const restored = createGameSession();
    expect(restored.restoreSession(session.toSnapshot("w")).success).toBe(true);
    expect(restored.exportPgn()).toContain("3. Bb5 $1 Nf6 (3... a6 $6) *");
  });

  it("TC-P13S19-04: a tree that already follows the game is returned as it is", () => {
    const session = importedSession();
    const tree = session.getState().pgnAnnotations!;
    expect(followHistory(tree, session.getState().moveHistory)).toBe(tree);
    expect(followHistory(tree, [])).toBe(tree);
  });

  it("TC-P13S19-05: following any other game keeps a valid tree whose main line is that game (property)", () => {
    const base = importedSession().getState().pgnAnnotations!;
    fc.assert(
      fc.property(
        fc.array(fc.nat(), { minLength: 1, maxLength: 8 }),
        (choices) => {
          const game = createChessAdapter();
          for (const choice of choices) {
            const legal = game.getLegalMoves();
            if (legal.length === 0) break;
            const move = legal[choice % legal.length]!;
            game.makeMove({ from: move.from, to: move.to, promotion: "q" });
          }
          const history = game.getHistory();
          const tree = treeForHistory(history, followHistory(base, history));
          expect(
            tree.moves.slice(0, history.length).map((node) => node.san)
          ).toEqual(history.map((move) => move.san));
          const reparsed = parsePgnGameTree(formatPgnGameTree(tree));
          expect(reparsed.success).toBe(true);
          if (reparsed.success) {
            expect(checkPgnTree(reparsed.data).success).toBe(true);
          }
        }
      ),
      { numRuns: 60 }
    );
  });

  it("TC-P13S19-06: in the app, Undo and another move keep the old moves as a side line", () => {
    render(<App />);
    fireEvent.click(screen.getByTestId("btn-import-pgn"));
    fireEvent.change(screen.getByTestId("pgn-import-textarea"), {
      target: { value: ANNOTATED },
    });
    fireEvent.click(screen.getByTestId("btn-confirm-import-pgn"));
    fireEvent.click(screen.getByTestId("btn-undo-move"));
    fireEvent.click(screen.getByTestId("board-square-g8"));
    fireEvent.click(screen.getByTestId("board-square-f6"));
    expect(screen.getByTestId("move-cell-5")).toHaveTextContent("Nf6");
    expect(screen.getByTestId("sideline-move-p5v0.0")).toHaveTextContent("a6");
    expect(screen.getByTestId("move-comment-2")).toHaveTextContent("main");
  });
});
