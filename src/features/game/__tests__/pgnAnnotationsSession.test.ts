import { describe, it, expect } from "vitest";
import { createGameSession } from "../GameSessionController";
import {
  annotationsByPly,
  nagText,
  sideLineMoveLabel,
  sideLineSnapshot,
} from "../pgnAnnotations";
import { parsePgnGameTree } from "../../../domain/chess/pgnTree";

/**
 * Phase 13 · Sprint 10: side lines from imported PGN (BL-1103 part B)
 * Reference: docs/testing/test_cases_catalog_P13_S10.md
 */

const ANNOTATED = `[Event "Training"]
[White "Ana"]
[Black "Ben"]
[Result "*"]

{Opening notes} 1. e4 e5 2. Nf3 {main} (2. f4 exf4 (2... d5 $1) 3. Nf3) 2... Nc6
3. Bb5! a6?! *`;

const PLAIN = `[Event "Plain"]
[Result "*"]

1. e4 e5 2. Nf3 Nc6 *`;

describe("imported PGN annotations in the session (TC-P13S10-01 to -08)", () => {
  it("TC-P13S10-01: an annotated import keeps its tree in the session state", () => {
    const session = createGameSession();
    const res = session.importPgnGame(ANNOTATED);
    expect(res.success).toBe(true);
    const tree = session.getState().pgnAnnotations;
    expect(tree).toBeDefined();
    expect(tree!.moves[0]!.commentBefore).toBe("Opening notes");
    expect(tree!.moves.map((m) => m.san)).toEqual([
      "e4",
      "e5",
      "Nf3",
      "Nc6",
      "Bb5",
      "a6",
    ]);
    expect(tree!.moves[2]!.variations[0]![0]!.san).toBe("f4");
  });

  it("TC-P13S10-02: a plain import, a new game and a restored game carry none", () => {
    const session = createGameSession();
    session.importPgnGame(PLAIN);
    expect(session.getState().pgnAnnotations).toBeUndefined();
    const snapshot = session.toSnapshot("w");
    expect(snapshot.pgnAnnotations).toBeUndefined();

    session.importPgnGame(ANNOTATED);
    session.reset();
    expect(session.getState().pgnAnnotations).toBeUndefined();

    session.importPgnGame(ANNOTATED);
    expect(session.restoreSession(snapshot).success).toBe(true);
    expect(session.getState().pgnAnnotations).toBeUndefined();
  });

  it("TC-P13S10-03: annotations stay through undo and moves that follow the main line", () => {
    const session = createGameSession();
    session.importPgnGame(ANNOTATED);
    session.undo();
    session.undo();
    expect(session.getState().pgnAnnotations).toBeDefined();
    // 3. Bb5 is the imported main-line move.
    expect(session.makeMove({ from: "f1", to: "b5" }).success).toBe(true);
    expect(session.getState().pgnAnnotations).toBeDefined();
  });

  it("TC-P13S10-04: a move off the main line keeps the old continuation as its side line (updated in P13-S19)", () => {
    const session = createGameSession();
    session.importPgnGame(ANNOTATED);
    session.undo();
    session.undo();
    expect(session.makeMove({ from: "f1", to: "c4" }).success).toBe(true);
    const tree = session.getState().pgnAnnotations!;
    expect(tree.moves.map((node) => node.san)).toEqual([
      "e4",
      "e5",
      "Nf3",
      "Nc6",
      "Bc4",
    ]);
    expect(session.exportPgn()).toContain(
      "2. Nf3 {main} (2. f4 exf4 (2... d5 $1) 3. Nf3) 2... Nc6 3. Bc4 (3. Bb5 $1 a6 $6) *"
    );
    session.undo();
    expect(session.getState().pgnAnnotations).toBeDefined();
    expect(session.exportPgn()).toContain("2... Nc6 *");
  });

  it("TC-P13S10-05: export writes the side lines, comments and NAGs back with current tags", () => {
    const session = createGameSession();
    session.importPgnGame(ANNOTATED);
    const pgn = session.exportPgn({ Event: "Club night" });
    expect(pgn).toContain('[Event "Club night"]');
    expect(pgn).toContain('[White "Ana"]');
    expect(pgn).toContain(
      "{Opening notes} 1. e4 e5 2. Nf3 {main} (2. f4 exf4 (2... d5 $1) 3. Nf3) 2... Nc6 3. Bb5 $1 a6 $6 *"
    );
    // The export reads back into the same tree.
    const again = parsePgnGameTree(pgn);
    expect(again.success).toBe(true);
  });

  it("TC-P13S10-06: export keeps the annotations of the moves played when the game is shorter or longer (updated in P13-S12)", () => {
    const session = createGameSession();
    session.importPgnGame(ANNOTATED);
    session.undo();
    const shorter = session.exportPgn();
    expect(shorter).toContain(
      "{Opening notes} 1. e4 e5 2. Nf3 {main} (2. f4 exf4 (2... d5 $1) 3. Nf3) 2... Nc6 3. Bb5 $1 *"
    );
    session.makeMove({ from: "a7", to: "a6" });
    session.makeMove({ from: "b5", to: "a4" });
    const longer = session.exportPgn();
    expect(session.getState().pgnAnnotations).toBeDefined();
    expect(longer).toContain("(2. f4 exf4 (2... d5 $1) 3. Nf3)");
    expect(longer).toContain("3. Bb5 $1 a6 $6 4. Ba4 *");
  });

  it("TC-P13S10-07: annotations by ply, NAG symbols and move labels", () => {
    const session = createGameSession();
    session.importPgnGame(ANNOTATED);
    const tree = session.getState().pgnAnnotations!;
    const byPly = annotationsByPly(tree);
    expect([...byPly.keys()]).toEqual([0, 2, 4, 5]);
    expect(byPly.get(0)!.commentBefore).toBe("Opening notes");
    expect(byPly.get(2)!.comment).toBe("main");
    expect(byPly.get(2)!.variations).toHaveLength(1);
    expect(nagText(byPly.get(4)!.nags)).toBe("!");
    expect(nagText([6, 14, 146])).toBe("?! ⩲ $146");

    const f4 = tree.moves[2]!.variations[0]![0]!;
    const exf4 = tree.moves[2]!.variations[0]![1]!;
    expect(sideLineMoveLabel(f4, false)).toBe("2. f4");
    expect(sideLineMoveLabel(exf4, false)).toBe("exf4");
    expect(sideLineMoveLabel(exf4, true)).toBe("2... exf4");
  });

  it("TC-P13S10-08: a side-line move's snapshot shows the position after it", () => {
    const session = createGameSession();
    session.importPgnGame(ANNOTATED);
    const tree = session.getState().pgnAnnotations!;
    const exf4 = tree.moves[2]!.variations[0]![1]!;
    const snap = sideLineSnapshot(exf4);
    expect(snap.position.fen).toBe(exf4.fenAfter);
    expect(snap.position.turn).toBe("w");
    expect(snap.lastMove).toEqual({
      from: "e5",
      to: "f4",
      isCapture: true,
      san: "exf4",
    });
    expect(snap.checkSquare).toBeNull();
  });
});
