import { describe, it, expect, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import App from "../../../App";
import { createGameSession, restoredPgnTree } from "../GameSessionController";
import { chess960StartFen } from "../../../domain/chess/chess960";
import {
  MAX_SAVED_PGN_ANNOTATIONS_LENGTH,
  PersistedActiveGameSchema,
} from "../../../domain/persistence/schema";

/**
 * Phase 13 · Sprint 12: keep imported side lines (BL-1103 follow-up)
 * Reference: docs/testing/test_cases_catalog_P13_S12.md
 */

const ANNOTATED = `[Event "Training"]
[White "Ana"]
[Black "Ben"]
[Result "*"]

{Opening notes} 1. e4 e5 2. Nf3 {main} (2. f4 exf4 (2... d5 $1) 3. Nf3) 2... Nc6
3. Bb5! a6?! *`;

const SIDE_LINE = "(2. f4 exf4 (2... d5 $1) 3. Nf3)";

function annotatedSession() {
  const session = createGameSession();
  const imported = session.importPgnGame(ANNOTATED);
  if (!imported.success) throw new Error(imported.error.message);
  return session;
}

describe("imported side lines kept on export and restart (P13-S12)", () => {
  it("TC-P13S12-01: a saved annotated game restores with its side lines, comments and NAGs", () => {
    const session = annotatedSession();
    const snapshot = session.toSnapshot("w");
    expect(snapshot.pgnAnnotations).toContain(SIDE_LINE);
    expect(PersistedActiveGameSchema.safeParse(snapshot).success).toBe(true);

    const restored = createGameSession();
    expect(restored.restoreSession(snapshot).success).toBe(true);
    const tree = restored.getState().pgnAnnotations;
    expect(tree?.moves[2]!.comment).toBe("main");
    expect(tree?.moves[2]!.variations[0]![1]!.san).toBe("exf4");
    // Tags other than the players are not saved; the move text is the same.
    const moveText = (pgn: string) => pgn.slice(pgn.indexOf("\n\n") + 2);
    expect(moveText(restored.exportPgn())).toBe(moveText(session.exportPgn()));
    expect(moveText(restored.exportPgn())).toContain(SIDE_LINE);
  });

  it("TC-P13S12-02: a game saved after undo or after more moves restores its annotations", () => {
    const shorter = annotatedSession();
    shorter.undo();
    shorter.undo();
    const afterUndo = createGameSession();
    expect(afterUndo.restoreSession(shorter.toSnapshot("w")).success).toBe(
      true
    );
    expect(afterUndo.getState().pgnAnnotations).toBeDefined();
    expect(afterUndo.exportPgn()).toContain(`2. Nf3 {main} ${SIDE_LINE}`);
    // Playing the imported move again keeps following the saved main line.
    expect(afterUndo.makeMove({ from: "f1", to: "b5" }).success).toBe(true);
    expect(afterUndo.exportPgn()).toContain("3. Bb5 $1 *");

    const longer = annotatedSession();
    longer.makeMove({ from: "b5", to: "a4" });
    const afterMore = createGameSession();
    expect(afterMore.restoreSession(longer.toSnapshot("w")).success).toBe(true);
    expect(afterMore.exportPgn()).toContain("3. Bb5 $1 a6 $6 4. Ba4 *");
  });

  it("TC-P13S12-03: a game that left the imported main line saves the old continuation as a side line (updated in P13-S19)", () => {
    const session = annotatedSession();
    session.undo();
    session.makeMove({ from: "g8", to: "f6" });
    const snapshot = session.toSnapshot("w");
    expect(snapshot.pgnAnnotations).toContain("3. Bb5 $1 Nf6 (3... a6 $6)");
    expect(session.exportPgn()).toContain("3. Bb5 $1 Nf6 (3... a6 $6) *");

    const restored = createGameSession();
    expect(restored.restoreSession(snapshot).success).toBe(true);
    expect(restored.exportPgn()).toContain(`2. Nf3 {main} ${SIDE_LINE}`);
    expect(restored.exportPgn()).toContain("3. Bb5 $1 Nf6 (3... a6 $6) *");
  });

  it("TC-P13S12-04: saved annotations that no longer fit the game are dropped on restore", () => {
    const session = annotatedSession();
    const snapshot = session.toSnapshot("w");
    const pgn = snapshot.pgnAnnotations!;
    const history = session.getState().moveHistory;

    expect(restoredPgnTree(pgn, history)).not.toBeNull();
    expect(restoredPgnTree(pgn, [])).toBeNull();
    expect(restoredPgnTree("not a pgn (", history)).toBeNull();
    expect(restoredPgnTree("1. e4 e5 2. Nf3 Nc6 *", history)).toBeNull();
    expect(
      restoredPgnTree("1. d4 {queen} d5 *", history.slice(0, 2))
    ).toBeNull();

    // Edited save: the moves leave the saved main line.
    const other = createGameSession();
    other.makeMove({ from: "e2", to: "e4" });
    other.makeMove({ from: "c7", to: "c5" });
    const tampered = { ...other.toSnapshot("w"), pgnAnnotations: pgn };
    const restored = createGameSession();
    expect(restored.restoreSession(tampered).success).toBe(true);
    expect(restored.getState().pgnAnnotations).toBeUndefined();
    expect(restored.getState().moveHistory.map((m) => m.san)).toEqual([
      "e4",
      "c5",
    ]);
  });

  it("TC-P13S12-05: annotations over the size limit are not saved, and old saves still load", () => {
    const huge = ANNOTATED.replace(
      "{main}",
      `{${"x".repeat(MAX_SAVED_PGN_ANNOTATIONS_LENGTH)}}`
    );
    const session = createGameSession();
    expect(session.importPgnGame(huge).success).toBe(true);
    expect(session.getState().pgnAnnotations).toBeDefined();
    const snapshot = session.toSnapshot("w");
    expect(snapshot.pgnAnnotations).toBeUndefined();
    expect(PersistedActiveGameSchema.safeParse(snapshot).success).toBe(true);

    expect(
      PersistedActiveGameSchema.safeParse({
        ...snapshot,
        pgnAnnotations: "x".repeat(MAX_SAVED_PGN_ANNOTATIONS_LENGTH + 1),
      }).success
    ).toBe(false);
    expect(
      PersistedActiveGameSchema.safeParse({ ...snapshot, pgnAnnotations: "" })
        .success
    ).toBe(false);
  });

  it("TC-P13S12-06: a Chess960 game restores its annotations", () => {
    const fen = chess960StartFen(0);
    const pgn = `[Variant "Chess960"]\n[SetUp "1"]\n[FEN "${fen}"]\n\n1. f4 a6 2. Rf3 (2. Rf2 a5) 2... a5 3. O-O *`;
    const session = createGameSession();
    expect(session.importPgnGame(pgn).success).toBe(true);
    const snapshot = session.toSnapshot("w");
    expect(snapshot.variant).toBe("chess960");
    expect(snapshot.pgnAnnotations).toContain("(2. Rf2 a5)");

    const restored = createGameSession();
    expect(restored.restoreSession(snapshot).success).toBe(true);
    expect(
      restored.getState().pgnAnnotations?.moves[2]!.variations[0]![0]!.san
    ).toBe("Rf2");
  });
});

describe("imported side lines after reopening the app (P13-S12)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("TC-P13S12-07: continuing a saved annotated game shows its side lines again", () => {
    const first = render(<App />);
    fireEvent.click(screen.getByTestId("btn-import-pgn"));
    fireEvent.change(screen.getByTestId("pgn-import-textarea"), {
      target: { value: ANNOTATED },
    });
    fireEvent.click(screen.getByTestId("btn-confirm-import-pgn"));
    expect(screen.getByTestId("move-comment-2")).toHaveTextContent("main");
    first.unmount();

    render(<App />);
    fireEvent.click(screen.getByTestId("btn-continue-game"));
    expect(screen.getByTestId("move-comment-2")).toHaveTextContent("main");
    expect(screen.getByTestId("move-cell-4")).toHaveTextContent("Bb5!");
    expect(screen.getByTestId("sideline-move-p2v0.1")).toHaveTextContent(
      "exf4"
    );
  });
});
