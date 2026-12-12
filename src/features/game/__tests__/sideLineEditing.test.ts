import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { createGameSession } from "../GameSessionController";
import { sideLinePathNodes } from "../pgnAnnotations";
import {
  addSideLineMove,
  nodeFromMove,
  treeForHistory,
} from "../sideLineEditing";
import {
  checkPgnTree,
  formatPgnGameTree,
  parsePgnGameTree,
} from "../../../domain/chess/pgnTree";
import { createChessAdapter } from "../../../domain/chess";
import { chess960StartFen } from "../../../domain/chess/chess960";
import type { Square } from "../../../domain/chess/types";

/**
 * Phase 13 · Sprint 14: the user's own side lines (BL-1103 part C)
 * Reference: docs/testing/test_cases_catalog_P13_S14.md
 */

const ANNOTATED = `[Event "Training"]
[White "Ana"]
[Black "Ben"]
[Result "*"]

{Opening notes} 1. e4 e5 2. Nf3 {main} (2. f4 exf4 (2... d5 $1) 3. Nf3) 2... Nc6
3. Bb5! a6?! *`;

function playedSession(moves: readonly string[]) {
  const session = createGameSession();
  for (const uci of moves) {
    const result = session.makeMove({
      from: uci.slice(0, 2) as Square,
      to: uci.slice(2, 4) as Square,
    });
    if (!result.success) throw new Error(`Illegal test move ${uci}`);
  }
  return session;
}

const sansOf = (tree: Parameters<typeof sideLinePathNodes>[0], path: string) =>
  sideLinePathNodes(tree, path)?.map((node) => node.san);

describe("the user's own side lines (P13-S14)", () => {
  it("TC-P13S14-01: a move from a reviewed position of a plain game starts a side line", () => {
    const session = playedSession(["e2e4", "e7e5", "g1f3", "b8c6"]);
    const result = session.addSideLineMove(
      { kind: "main", ply: 1 },
      { from: "f2", to: "f4" }
    );
    expect(result).toMatchObject({
      success: true,
      data: { kind: "side", path: "p2v0.0", node: { san: "f4" } },
    });
    const tree = session.getState().pgnAnnotations!;
    expect(tree.moves.map((node) => node.san)).toEqual([
      "e4",
      "e5",
      "Nf3",
      "Nc6",
    ]);
    expect(sansOf(tree, "p2v0.0")).toEqual(["e4", "e5", "f4"]);
    // The live game is unchanged.
    expect(session.getState().moveHistory.map((m) => m.san)).toEqual([
      "e4",
      "e5",
      "Nf3",
      "Nc6",
    ]);
    expect(session.exportPgn()).toContain("1. e4 e5 2. Nf3 (2. f4) 2... Nc6 *");
  });

  it("TC-P13S14-02: moves continue, branch inside and follow existing side lines", () => {
    const session = createGameSession();
    expect(session.importPgnGame(ANNOTATED).success).toBe(true);

    // After 2. f4 exf4, 3. Bc4 replaces 3. Nf3 as a nested side line.
    expect(
      session.addSideLineMove(
        { kind: "side", path: "p2v0.1" },
        { from: "f1", to: "c4" }
      )
    ).toMatchObject({ success: true, data: { path: "p2v0.2v0.0" } });
    // Continuing at the end of a line appends to it.
    expect(
      session.addSideLineMove(
        { kind: "side", path: "p2v0.2" },
        { from: "g7", to: "g5" }
      )
    ).toMatchObject({ success: true, data: { path: "p2v0.3" } });
    // Playing the move that is already there goes to it.
    expect(
      session.addSideLineMove(
        { kind: "side", path: "p2v0.0" },
        { from: "e5", to: "f4" }
      )
    ).toMatchObject({ success: true, data: { path: "p2v0.1" } });
    expect(
      session.addSideLineMove(
        { kind: "main", ply: 1 },
        { from: "f2", to: "f4" }
      )
    ).toMatchObject({ success: true, data: { path: "p2v0.0" } });
    expect(
      session.addSideLineMove(
        { kind: "main", ply: 1 },
        { from: "g1", to: "f3" }
      )
    ).toEqual({ success: true, data: { kind: "main", ply: 2 } });

    const tree = session.getState().pgnAnnotations!;
    expect(sansOf(tree, "p2v0.3")).toEqual([
      "e4",
      "e5",
      "f4",
      "exf4",
      "Nf3",
      "g5",
    ]);
    expect(sansOf(tree, "p2v0.2v0.0")).toEqual([
      "e4",
      "e5",
      "f4",
      "exf4",
      "Bc4",
    ]);
    expect(session.exportPgn()).toContain(
      "(2. f4 exf4 (2... d5 $1) 3. Nf3 (3. Bc4) 3... g5)"
    );
  });

  it("TC-P13S14-03: illegal moves, the live position and unknown positions are refused", () => {
    const session = playedSession(["e2e4", "e7e5"]);
    expect(
      session.addSideLineMove(
        { kind: "main", ply: 0 },
        { from: "e5", to: "e4" }
      ).success
    ).toBe(false);
    expect(
      session.addSideLineMove(
        { kind: "main", ply: 1 },
        { from: "g1", to: "f3" }
      ).success
    ).toBe(false);
    expect(
      session.addSideLineMove(
        { kind: "side", path: "p1v0.0" },
        { from: "g1", to: "f3" }
      ).success
    ).toBe(false);
    expect(session.getState().pgnAnnotations).toBeUndefined();
  });

  it("TC-P13S14-04: the user's side lines are saved and restored, and a new game drops them", () => {
    const session = playedSession(["e2e4", "e7e5", "g1f3"]);
    session.addSideLineMove(
      { kind: "main", ply: -1 },
      { from: "d2", to: "d4" }
    );
    const snapshot = session.toSnapshot("w");
    expect(snapshot.pgnAnnotations).toContain("1. e4 (1. d4) 1... e5 2. Nf3");

    const restored = createGameSession();
    expect(restored.restoreSession(snapshot).success).toBe(true);
    expect(sansOf(restored.getState().pgnAnnotations!, "p0v0.0")).toEqual([
      "d4",
    ]);
    restored.reset();
    expect(restored.getState().pgnAnnotations).toBeUndefined();
  });

  it("TC-P13S14-05: moves played after a side line extend the tree's main line", () => {
    const session = playedSession(["e2e4", "e7e5"]);
    session.addSideLineMove({ kind: "main", ply: 0 }, { from: "c7", to: "c5" });
    session.makeMove({ from: "g1", to: "f3" });
    session.addSideLineMove({ kind: "main", ply: 1 }, { from: "b1", to: "c3" });
    const tree = session.getState().pgnAnnotations!;
    expect(tree.moves.map((node) => node.san)).toEqual(["e4", "e5", "Nf3"]);
    expect(sansOf(tree, "p2v0.0")).toEqual(["e4", "e5", "Nc3"]);
    expect(session.exportPgn()).toContain(
      "1. e4 e5 (1... c5) 2. Nf3 (2. Nc3) *"
    );
  });

  it("TC-P13S14-06: a Chess960 game's side lines check by its own rules after a restart", () => {
    const fen = chess960StartFen(0);
    const session = createGameSession();
    session.reset({ variant: "chess960", initialFen: fen });
    for (const [from, to] of [
      ["f2", "f4"],
      ["a7", "a6"],
      ["f1", "f3"],
      ["a6", "a5"],
    ] as const) {
      expect(session.makeMove({ from, to }).success).toBe(true);
    }
    // 2. Rf2 in place of 2. Rf3.
    expect(
      session.addSideLineMove(
        { kind: "main", ply: 1 },
        { from: "f1", to: "f2" }
      )
    ).toMatchObject({ success: true, data: { path: "p2v0.0" } });
    const restored = createGameSession();
    expect(restored.restoreSession(session.toSnapshot("w")).success).toBe(true);
    expect(
      restored.getState().pgnAnnotations?.moves[2]!.variations
    ).toHaveLength(1);
  });

  it("TC-P13S14-07: every added side line stays a valid PGN tree (property)", () => {
    const start = createChessAdapter();
    const game = ["e2e4", "e7e5", "g1f3", "b8c6", "f1b5"];
    for (const uci of game) {
      start.makeMove({
        from: uci.slice(0, 2) as Square,
        to: uci.slice(2, 4) as Square,
      });
    }
    const history = start.getHistory();
    fc.assert(
      fc.property(
        fc.array(
          fc.tuple(fc.integer({ min: -1, max: 3 }), fc.nat(), fc.nat(3)),
          {
            maxLength: 6,
          }
        ),
        (steps) => {
          let tree = treeForHistory(history, null);
          for (const [ply, choice, depth] of steps) {
            const fen =
              ply < 0 ? history[0]!.beforeFen : history[ply]!.afterFen;
            const adapter = createChessAdapter(fen);
            const moves: string[] = [];
            for (let d = 0; d <= depth; d += 1) {
              const legal = adapter.getLegalMoves();
              if (legal.length === 0) break;
              const move = legal[(choice + d) % legal.length]!;
              adapter.makeMove({
                from: move.from,
                to: move.to,
                promotion: "q",
              });
              moves.push(move.lan);
            }
            // Add the first move from the main line, then continue its line.
            let anchor: Parameters<typeof addSideLineMove>[1] = {
              kind: "main",
              ply,
            };
            const replay = createChessAdapter(fen);
            for (const lan of moves) {
              const played = replay.makeMove({
                from: lan.slice(0, 2) as Square,
                to: lan.slice(2, 4) as Square,
                promotion: "q",
              });
              if (!played.success) break;
              const edit = addSideLineMove(
                tree,
                anchor,
                nodeFromMove(played.data)
              );
              expect(edit).not.toBeNull();
              tree = edit!.tree;
              if (edit!.target.kind === "main") {
                anchor = { kind: "main", ply: edit!.target.ply };
                if (edit!.target.ply >= history.length - 1) break;
              } else {
                anchor = { kind: "side", path: edit!.target.path };
              }
            }
          }
          const reparsed = parsePgnGameTree(formatPgnGameTree(tree));
          expect(reparsed.success).toBe(true);
          if (reparsed.success) {
            expect(checkPgnTree(reparsed.data).success).toBe(true);
          }
        }
      ),
      { numRuns: 50 }
    );
  });
});
