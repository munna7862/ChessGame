import { describe, it, expect, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import App from "../../../App";
import { createGameSession } from "../GameSessionController";
import { moveMarkNagOf, setMoveMarkNag } from "../sideLineEditing";

/**
 * Phase 13 · Sprint 17: move marks
 * Reference: docs/testing/test_cases_catalog_P13_S17.md
 */

const ANNOTATED = `[Event "Training"]
[White "Ana"]
[Black "Ben"]
[Result "*"]

1. e4 e5 2. Nf3 $14 (2. f4 exf4 3. Nf3) 2... Nc6 3. Bb5! a6?! *`;

function importedSession() {
  const session = createGameSession();
  const imported = session.importPgnGame(ANNOTATED);
  if (!imported.success) throw new Error(imported.error.message);
  return session;
}

describe("move marks (P13-S17)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("TC-P13S17-01: a mark replaces the move's mark and keeps its other NAGs", () => {
    const session = importedSession();
    expect(
      session.annotateMove({ kind: "main", ply: 2 }, { comment: "", mark: 3 })
    ).toMatchObject({ success: true, data: { san: "Nf3", nags: [3, 14] } });
    expect(
      session.annotateMove({ kind: "main", ply: 4 }, { comment: "", mark: 4 })
    ).toMatchObject({ success: true, data: { san: "Bb5", nags: [4] } });
    expect(session.exportPgn()).toContain("2. Nf3 $3 $14");
    expect(session.exportPgn()).toContain("3. Bb5 $4 a6 $6");
  });

  it("TC-P13S17-02: removing a mark keeps the comment and other NAGs", () => {
    const session = importedSession();
    session.annotateMove(
      { kind: "main", ply: 5 },
      { comment: "Natural", mark: null }
    );
    const tree = session.getState().pgnAnnotations!;
    expect(tree.moves[5]).toMatchObject({ nags: [], comment: "Natural" });
    expect(moveMarkNagOf(tree.moves[2]!)).toBeNull();
    expect(
      setMoveMarkNag(tree, { kind: "main", ply: 2 }, null)?.node.nags
    ).toEqual([14]);
  });

  it("TC-P13S17-03: a side-line move's mark is kept across a restart", () => {
    const session = importedSession();
    expect(
      session.annotateMove(
        { kind: "side", path: "p2v0.0" },
        { comment: "Romantic", mark: 5 }
      ).success
    ).toBe(true);
    const restored = createGameSession();
    expect(restored.restoreSession(session.toSnapshot("w")).success).toBe(true);
    expect(restored.exportPgn()).toContain(
      "(2. f4 $5 {Romantic} 2... exf4 3. Nf3)"
    );
  });

  it("TC-P13S17-04: unknown moves and too-long comments are refused and change nothing", () => {
    const session = importedSession();
    const before = session.exportPgn();
    expect(
      session.annotateMove({ kind: "main", ply: 7 }, { comment: "", mark: 1 })
        .success
    ).toBe(false);
    expect(
      session.annotateMove(
        { kind: "main", ply: 0 },
        { comment: "x".repeat(2001), mark: 1 }
      ).success
    ).toBe(false);
    expect(session.exportPgn()).toBe(before);
  });

  it("TC-P13S17-05: the app sets and clears a reviewed move's mark", () => {
    render(<App />);
    fireEvent.click(screen.getByTestId("btn-import-pgn"));
    fireEvent.change(screen.getByTestId("pgn-import-textarea"), {
      target: { value: ANNOTATED },
    });
    fireEvent.click(screen.getByTestId("btn-confirm-import-pgn"));

    fireEvent.click(screen.getByTestId("move-cell-4"));
    fireEvent.click(screen.getByTestId("btn-edit-comment"));
    expect(screen.getByTestId("move-mark-option-1")).toBeChecked();
    fireEvent.click(screen.getByTestId("move-mark-option-3"));
    fireEvent.click(screen.getByTestId("btn-save-comment"));
    expect(screen.getByTestId("move-nags-4")).toHaveTextContent("!!");

    fireEvent.click(screen.getByTestId("btn-edit-comment"));
    expect(screen.getByTestId("move-mark-option-3")).toBeChecked();
    fireEvent.click(screen.getByTestId("move-mark-option-none"));
    fireEvent.click(screen.getByTestId("btn-save-comment"));
    expect(screen.queryByTestId("move-nags-4")).toBeNull();
  });
});
