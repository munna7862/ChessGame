import { describe, it, expect, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import App from "../../../App";
import { createGameSession } from "../GameSessionController";
import { sideLinePathNodes } from "../pgnAnnotations";
import { deleteSideLineFrom } from "../sideLineEditing";

/**
 * Phase 13 · Sprint 15: delete a side line from the shown move
 * Reference: docs/testing/test_cases_catalog_P13_S15.md
 */

const ANNOTATED = `[Event "Training"]
[White "Ana"]
[Black "Ben"]
[Result "*"]

{Opening notes} 1. e4 e5 2. Nf3 {main} (2. f4 exf4 (2... d5 $1) 3. Nf3) (2. Bc4 Nf6) 2... Nc6
3. Bb5! a6?! *`;

function importedSession() {
  const session = createGameSession();
  const imported = session.importPgnGame(ANNOTATED);
  if (!imported.success) throw new Error(imported.error.message);
  return session;
}

describe("deleting a side line (P13-S15)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("TC-P13S15-01: deleting a later move cuts its line from there and shows the move before", () => {
    const session = importedSession();
    const deleted = session.deleteSideLine("p2v0.1");
    expect(deleted).toMatchObject({
      success: true,
      data: { kind: "side", path: "p2v0.0", node: { san: "f4" } },
    });
    const tree = session.getState().pgnAnnotations!;
    expect(sideLinePathNodes(tree, "p2v0.0")?.map((n) => n.san)).toEqual([
      "e4",
      "e5",
      "f4",
    ]);
    expect(sideLinePathNodes(tree, "p2v0.1")).toBeNull();
    expect(session.exportPgn()).toContain("(2. f4) (2. Bc4 Nf6) 2... Nc6");
  });

  it("TC-P13S15-02: deleting a line's first move removes the line and shows the move it replaced's predecessor", () => {
    const session = importedSession();
    expect(session.deleteSideLine("p2v0.0")).toEqual({
      success: true,
      data: { kind: "main", ply: 1 },
    });
    // The other side line moves up.
    const tree = session.getState().pgnAnnotations!;
    expect(sideLinePathNodes(tree, "p2v0.1")?.map((n) => n.san)).toEqual([
      "e4",
      "e5",
      "Bc4",
      "Nf6",
    ]);
    expect(session.exportPgn()).toContain(
      "2. Nf3 {main} (2. Bc4 Nf6) 2... Nc6"
    );
  });

  it("TC-P13S15-03: deleting a nested line goes back into the line it branches from", () => {
    const session = importedSession();
    expect(session.deleteSideLine("p2v0.1v0.0")).toMatchObject({
      success: true,
      data: { kind: "side", path: "p2v0.0", node: { san: "f4" } },
    });
    expect(session.exportPgn()).toContain("(2. f4 exf4 3. Nf3)");
  });

  it("TC-P13S15-04: ids that name no side-line move are refused and change nothing", () => {
    const session = importedSession();
    const before = session.exportPgn();
    for (const path of ["", "p2", "p2v0.5", "p2v3.0", "p9v0.0", "x"]) {
      expect(session.deleteSideLine(path).success).toBe(false);
    }
    expect(session.exportPgn()).toBe(before);
    expect(
      deleteSideLineFrom(session.getState().pgnAnnotations!, "p0v0.0")
    ).toBeNull();
    expect(createGameSession().deleteSideLine("p2v0.0").success).toBe(false);
  });

  it("TC-P13S15-05: the deletion is kept across a restart", () => {
    const session = importedSession();
    session.deleteSideLine("p2v1.0");
    const restored = createGameSession();
    expect(restored.restoreSession(session.toSnapshot("w")).success).toBe(true);
    expect(restored.exportPgn()).toContain(
      "(2. f4 exf4 (2... d5 $1) 3. Nf3) 2... Nc6"
    );
    expect(restored.exportPgn()).not.toContain("Bc4");
  });

  it("TC-P13S15-06: the app asks first, then deletes and shows the move before", () => {
    render(<App />);
    fireEvent.click(screen.getByTestId("btn-import-pgn"));
    fireEvent.change(screen.getByTestId("pgn-import-textarea"), {
      target: { value: ANNOTATED },
    });
    fireEvent.click(screen.getByTestId("btn-confirm-import-pgn"));

    fireEvent.click(screen.getByTestId("sideline-move-p2v0.1"));
    fireEvent.click(screen.getByTestId("btn-delete-side-line"));
    fireEvent.click(screen.getByTestId("btn-cancel-delete-side-line"));
    expect(screen.getByTestId("sideline-move-p2v0.1")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("btn-delete-side-line"));
    expect(screen.getByTestId("delete-side-line-modal")).toHaveTextContent(
      "2... exf4"
    );
    fireEvent.click(screen.getByTestId("btn-confirm-delete-side-line"));
    expect(screen.queryByTestId("sideline-move-p2v0.1")).toBeNull();
    expect(screen.getByTestId("sideline-banner")).toHaveTextContent(
      "Side line: 2. f4"
    );

    fireEvent.click(screen.getByTestId("btn-delete-side-line"));
    fireEvent.click(screen.getByTestId("btn-confirm-delete-side-line"));
    expect(screen.queryByTestId("sideline-banner")).toBeNull();
    expect(screen.getByTestId("history-review-banner")).toHaveTextContent(
      "Reviewing ply 2 of 6"
    );
    // The game's own moves are unchanged.
    expect(screen.getByTestId("move-cell-5")).toHaveTextContent("a6");
  });
});
