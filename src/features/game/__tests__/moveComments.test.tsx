import { describe, it, expect, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import App from "../../../App";
import { createGameSession } from "../GameSessionController";
import { setMoveComment } from "../sideLineEditing";

/**
 * Phase 13 · Sprint 16: comments on moves
 * Reference: docs/testing/test_cases_catalog_P13_S16.md
 */

const ANNOTATED = `[Event "Training"]
[White "Ana"]
[Black "Ben"]
[Result "*"]

{Opening notes} 1. e4 e5 2. Nf3 {main} (2. f4 exf4 (2... d5 $1) 3. Nf3) 2... Nc6
3. Bb5! a6?! *`;

function importedSession() {
  const session = createGameSession();
  const imported = session.importPgnGame(ANNOTATED);
  if (!imported.success) throw new Error(imported.error.message);
  return session;
}

function importInApp() {
  render(<App />);
  fireEvent.click(screen.getByTestId("btn-import-pgn"));
  fireEvent.change(screen.getByTestId("pgn-import-textarea"), {
    target: { value: ANNOTATED },
  });
  fireEvent.click(screen.getByTestId("btn-confirm-import-pgn"));
}

describe("comments on moves (P13-S16)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("TC-P13S16-01: a game move's comment is added, changed and removed", () => {
    const session = importedSession();
    expect(
      session.setMoveComment(
        { kind: "main", ply: 0 },
        "  King's pawn\\n opening "
      )
    ).toMatchObject({
      success: true,
      data: { san: "e4", comment: "King's pawn\\n opening" },
    });
    expect(session.exportPgn()).toContain(
      "1. e4 {King's pawn\\n opening} 1... e5"
    );
    session.setMoveComment({ kind: "main", ply: 2 }, "Develops");
    expect(session.exportPgn()).toContain("2. Nf3 {Develops}");
    const removed = session.setMoveComment({ kind: "main", ply: 2 }, "   ");
    expect(removed.success && removed.data.comment).toBe(undefined);
    expect(session.exportPgn()).toContain("2. Nf3 (2. f4");
  });

  it("TC-P13S16-02: a side-line move's comment is set, and a '}' cannot break the PGN", () => {
    const session = importedSession();
    expect(
      session.setMoveComment(
        { kind: "side", path: "p2v0.1v0.0" },
        "Falkbeer } idea"
      )
    ).toMatchObject({ success: true, data: { san: "d5" } });
    const pgn = session.exportPgn();
    expect(pgn).toMatch(/2\.\.\. d5 \$1 \{Falkbeer [^}]* idea\}/);
    expect(createGameSession().importPgnGame(pgn).success).toBe(true);
  });

  it("TC-P13S16-03: a plain game gets a move tree for its first comment", () => {
    const session = createGameSession();
    session.makeMove({ from: "e2", to: "e4" });
    session.makeMove({ from: "e7", to: "e5" });
    expect(
      session.setMoveComment({ kind: "main", ply: 1 }, "Symmetrical").success
    ).toBe(true);
    expect(session.exportPgn()).toContain("1. e4 e5 {Symmetrical} *");
    const restored = createGameSession();
    expect(restored.restoreSession(session.toSnapshot("w")).success).toBe(true);
    expect(restored.exportPgn()).toContain("1. e4 e5 {Symmetrical} *");
  });

  it("TC-P13S16-04: unknown moves and comments over the limit are refused", () => {
    const session = importedSession();
    const before = session.exportPgn();
    expect(session.setMoveComment({ kind: "main", ply: -1 }, "x").success).toBe(
      false
    );
    expect(session.setMoveComment({ kind: "main", ply: 9 }, "x").success).toBe(
      false
    );
    expect(
      session.setMoveComment({ kind: "side", path: "p2v0.9" }, "x").success
    ).toBe(false);
    expect(
      session.setMoveComment({ kind: "main", ply: 0 }, "x".repeat(2001)).success
    ).toBe(false);
    expect(session.exportPgn()).toBe(before);
    expect(
      setMoveComment(
        session.getState().pgnAnnotations!,
        { kind: "side", path: "bad" },
        "x"
      )
    ).toBeNull();
  });

  it("TC-P13S16-05: the app edits a reviewed move's comment and shows it", () => {
    importInApp();
    fireEvent.click(screen.getByTestId("move-cell-0"));
    fireEvent.click(screen.getByTestId("btn-edit-comment"));
    expect(screen.getByTestId("move-comment-modal")).toHaveTextContent(
      "Comment on 1. e4"
    );
    fireEvent.change(screen.getByTestId("move-comment-input"), {
      target: { value: "Best by test" },
    });
    fireEvent.click(screen.getByTestId("btn-save-comment"));
    expect(screen.queryByTestId("move-comment-modal")).toBeNull();
    expect(screen.getByTestId("move-comment-0")).toHaveTextContent(
      "Best by test"
    );

    // The existing comment is offered for editing; Cancel keeps it.
    fireEvent.click(screen.getByTestId("move-cell-2"));
    fireEvent.click(screen.getByTestId("btn-edit-comment"));
    expect(screen.getByTestId("move-comment-input")).toHaveValue("main");
    fireEvent.change(screen.getByTestId("move-comment-input"), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByTestId("btn-cancel-comment"));
    expect(screen.getByTestId("move-comment-2")).toHaveTextContent("main");

    fireEvent.click(screen.getByTestId("btn-edit-comment"));
    fireEvent.change(screen.getByTestId("move-comment-input"), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByTestId("btn-save-comment"));
    expect(screen.queryByTestId("move-comment-2")).toBeNull();
  });

  it("TC-P13S16-06: the app edits a side-line move's comment, and a too-long comment cannot be saved", () => {
    importInApp();
    fireEvent.click(screen.getByTestId("sideline-move-p2v0.1"));
    fireEvent.click(screen.getByTestId("btn-edit-comment"));
    fireEvent.change(screen.getByTestId("move-comment-input"), {
      target: { value: "x".repeat(2001) },
    });
    expect(screen.getByTestId("move-comment-error")).toBeInTheDocument();
    expect(screen.getByTestId("btn-save-comment")).toBeDisabled();
    fireEvent.change(screen.getByTestId("move-comment-input"), {
      target: { value: "Gambit accepted" },
    });
    fireEvent.click(screen.getByTestId("btn-save-comment"));
    expect(screen.getByTestId("sideline-comment-p2v0.1")).toHaveTextContent(
      "Gambit accepted"
    );
    // Reopening shows the saved comment.
    fireEvent.click(screen.getByTestId("btn-edit-comment"));
    expect(screen.getByTestId("move-comment-input")).toHaveValue(
      "Gambit accepted"
    );
  });

  it("TC-P13S16-07: the start position has no move to comment on", () => {
    importInApp();
    fireEvent.click(screen.getByTestId("history-btn-start"));
    expect(screen.getByTestId("history-review-banner")).toHaveTextContent(
      "Reviewing start position"
    );
    expect(screen.queryByTestId("btn-edit-comment")).toBeNull();
    fireEvent.click(screen.getByTestId("history-btn-next"));
    expect(screen.getByTestId("btn-edit-comment")).toBeInTheDocument();
  });
});
