import { describe, it, expect } from "vitest";
import { GameSessionController, pgnVariant } from "../GameSessionController";
import { resolveNewGameSession, type NewGameConfigOptions } from "../types";
import { isRecoverableSession } from "../useGameRecovery";
import { chess960StartFen } from "../../../domain/chess/chess960";
import { FEN_START_POSITION } from "../../../domain/chess/fen";
import { PersistedActiveGameSchema } from "../../../domain/persistence/schema";
import { computeLegalDestinations } from "../../board/useBoardInteraction";
import { createAdapterForFen } from "../../../domain/chess/adapters/variantAdapter";

const BASE_OPTIONS: NewGameConfigOptions = {
  mode: "human_vs_human",
  player1Name: "Ana",
  player2Name: "Ben",
  player1Color: "w",
};

/** Position 0 (BBQNNRKR): after these moves White can castle kingside. */
function playToCastle(controller: GameSessionController): void {
  for (const [from, to] of [
    ["f2", "f4"],
    ["a7", "a6"],
    ["f1", "f3"],
    ["a6", "a5"],
  ] as const) {
    const result = controller.makeMove({ from, to });
    expect(result.success).toBe(true);
  }
}

describe("Chess960 game sessions (TC-P13S08-05 to -13)", () => {
  it("TC-P13S08-05: a new-game choice of Chess960 resolves to its start position", () => {
    const chosen = resolveNewGameSession({
      ...BASE_OPTIONS,
      variant: "chess960",
      chess960Id: 0,
    });
    expect(chosen.config.variant).toBe("chess960");
    expect(chosen.config.initialFen).toBe(chess960StartFen(0));

    // No number, or an invalid one: a random position from the resolver.
    for (const chess960Id of [undefined, 960, -1, 2.5]) {
      const random = resolveNewGameSession(
        { ...BASE_OPTIONS, variant: "chess960", chess960Id },
        () => 0.5
      );
      expect(random.config.initialFen).toBe(chess960StartFen(480));
    }

    const standard = resolveNewGameSession({
      ...BASE_OPTIONS,
      chess960Id: 0,
    });
    expect(standard.config.variant).toBe("standard");
    expect(standard.config.initialFen).toBeUndefined();
  });

  it("TC-P13S08-06: a Chess960 session castles king onto rook and exports a Chess960 PGN", () => {
    const controller = new GameSessionController({
      variant: "chess960",
      initialFen: chess960StartFen(0),
    });
    expect(controller.getState().variant).toBe("chess960");
    playToCastle(controller);

    const castle = controller.makeMove({ from: "g1", to: "h1" });
    expect(castle.success && castle.data.san).toBe("O-O");
    expect(controller.getPiece("g1")).toEqual({ type: "k", color: "w" });
    expect(controller.getPiece("f1")).toEqual({ type: "r", color: "w" });

    const pgn = controller.exportPgn();
    expect(pgn).toContain('[Variant "Chess960"]');
    expect(pgn).toContain(`[FEN "${chess960StartFen(0)}"]`);
    expect(pgn).toContain("3. O-O");
  });

  it("TC-P13S08-07: reset keeps the Chess960 start, and switches rule sets on request", () => {
    const controller = new GameSessionController({
      variant: "chess960",
      initialFen: chess960StartFen(0),
    });
    playToCastle(controller);

    controller.reset();
    expect(controller.getState().position.fen).toBe(chess960StartFen(0));
    expect(controller.getState().moveHistory).toHaveLength(0);

    controller.reset({ variant: "chess960", initialFen: chess960StartFen(7) });
    expect(controller.getState().position.fen).toBe(chess960StartFen(7));

    controller.reset({ variant: "standard" });
    expect(controller.getState().variant).toBe("standard");
    expect(controller.getState().position.fen).toBe(FEN_START_POSITION);
    expect(controller.makeMove({ from: "e2", to: "e4" }).success).toBe(true);

    controller.reset({ variant: "chess960", initialFen: chess960StartFen(0) });
    expect(controller.getState().variant).toBe("chess960");
    expect(controller.getState().position.fen).toBe(chess960StartFen(0));
  });

  it("TC-P13S08-08: a saved Chess960 game restores with its moves", () => {
    const original = new GameSessionController({
      variant: "chess960",
      initialFen: chess960StartFen(0),
    });
    playToCastle(original);
    original.makeMove({ from: "g1", to: "h1" });

    const snapshot = original.toSnapshot("w");
    expect(snapshot.variant).toBe("chess960");
    expect(snapshot.startFen).toBe(chess960StartFen(0));
    expect(PersistedActiveGameSchema.parse(snapshot)).toEqual(snapshot);

    const restored = new GameSessionController();
    expect(restored.restoreSession(snapshot).success).toBe(true);
    const state = restored.getState();
    expect(state.variant).toBe("chess960");
    expect(state.position.fen).toBe(original.getState().position.fen);
    expect(state.moveHistory.map((m) => m.san)).toEqual(
      snapshot.moveHistorySan
    );
    expect(restored.makeMove({ from: "a5", to: "a4" }).success).toBe(true);

    // Restoring a standard save afterwards goes back to standard rules.
    const standard = new GameSessionController();
    standard.makeMove({ from: "e2", to: "e4" });
    expect(restored.restoreSession(standard.toSnapshot("w")).success).toBe(
      true
    );
    expect(restored.getState().variant).toBe("standard");
    expect(restored.toSnapshot("w").variant).toBeUndefined();
  });

  it("TC-P13S08-09: a Chess960 save without its start position loads the saved position", () => {
    const original = new GameSessionController({
      variant: "chess960",
      initialFen: chess960StartFen(0),
    });
    playToCastle(original);
    const { startFen: _dropped, ...withoutStart } = original.toSnapshot("w");
    expect(_dropped).toBe(chess960StartFen(0));

    const restored = new GameSessionController();
    expect(restored.restoreSession(withoutStart).success).toBe(true);
    expect(restored.getState().position.fen).toBe(
      original.getState().position.fen
    );
    expect(restored.getState().moveHistory).toHaveLength(0);
    // Castling rights survive the X-FEN, so White can still castle.
    expect(restored.makeMove({ from: "g1", to: "h1" }).success).toBe(true);

    const broken = new GameSessionController();
    expect(
      broken.restoreSession({ ...withoutStart, fen: "not a fen" }).success
    ).toBe(false);
  });

  it("TC-P13S08-10: PGN import follows the Variant tag", () => {
    const source = new GameSessionController({
      variant: "chess960",
      initialFen: chess960StartFen(0),
    });
    playToCastle(source);
    source.makeMove({ from: "g1", to: "h1" });
    const pgn = source.exportPgn();

    const target = new GameSessionController();
    const preview = target.validatePgn(pgn);
    expect(preview.success && preview.data.variant).toBe("chess960");
    expect(target.getState().variant).toBe("standard");

    const imported = target.importPgnGame(pgn);
    expect(imported.success).toBe(true);
    expect(target.getState().variant).toBe("chess960");
    expect(target.getState().position.fen).toBe(source.getState().position.fen);
    expect(target.getState().moveHistory).toHaveLength(5);

    const standardPgn = '[Event "Casual"]\n\n1. e4 e5 *';
    expect(target.importPgnGame(standardPgn).success).toBe(true);
    expect(target.getState().variant).toBe("standard");

    // A failed import keeps the game and its rule set.
    target.reset({ variant: "chess960", initialFen: chess960StartFen(0) });
    expect(
      target.importPgnGame('[Variant "Chess960"]\n\n1. e5 *').success
    ).toBe(false);
    expect(target.getState().variant).toBe("chess960");
    expect(target.getState().position.fen).toBe(chess960StartFen(0));
  });

  it("TC-P13S08-11: Variant tag names for Chess960 are recognized", () => {
    for (const name of [
      "Chess960",
      "chess 960",
      "Fischerandom",
      "Fischer Random",
    ]) {
      expect(pgnVariant(`[Variant "${name}"]\n\n*`)).toBe("chess960");
    }
    expect(pgnVariant('[Variant "Standard"]\n\n*')).toBe("standard");
    expect(pgnVariant("1. e4 *")).toBe("standard");
  });

  it("TC-P13S08-12: Chess960 saves with rook-file castling rights are recoverable", () => {
    const controller = new GameSessionController({
      variant: "chess960",
      initialFen: "1r2k1r1/pppppppp/8/8/8/8/PPPPPPPP/1R2K1R1 w GBgb - 0 1",
    });
    controller.makeMove({ from: "a2", to: "a3" });
    const snapshot = controller.toSnapshot("w");
    expect(snapshot.fen.split(" ")[2]).toBe("KQkq");
    expect(isRecoverableSession(snapshot)).toBe(true);

    const shredder = {
      ...snapshot,
      fen: "rr2k3/pppppppp/8/8/8/8/PPPPPPPP/RR2K3 w Bb - 0 1",
    };
    expect(isRecoverableSession(shredder)).toBe(true);
    expect(isRecoverableSession({ ...snapshot, fen: "not a fen" })).toBe(false);
  });

  it("TC-P13S08-13: the board offers Chess960 castling on the rook and on the king's square", () => {
    const game = createAdapterForFen("1r2k2r/8/8/8/8/8/8/1R2K2R w KQkq - 0 1");
    const destinations = computeLegalDestinations("e1", game);

    expect(destinations.get("b1")).toMatchObject({
      targetType: "move",
      move: { isCastling: "queenside" },
    });
    expect(destinations.get("h1")).toMatchObject({
      targetType: "move",
      move: { isCastling: "kingside" },
    });
    // The king's own castling squares, which no ordinary king move reaches.
    expect(destinations.get("c1")?.move?.isCastling).toBe("queenside");
    expect(destinations.get("g1")?.move?.isCastling).toBe("kingside");
    expect(destinations.get("d1")?.move?.isCastling).toBeUndefined();

    // Moving the king to its castling square castles.
    const castle = game.makeMove({ from: "e1", to: "c1" });
    expect(castle.success && castle.data.san).toBe("O-O-O");
    expect(game.getPiece("c1")).toEqual({ type: "k", color: "w" });
    expect(game.getPiece("d1")).toEqual({ type: "r", color: "w" });

    // Captures of enemy pieces stay captures.
    const capture = computeLegalDestinations(
      "b1",
      createAdapterForFen("1r2k2r/8/8/8/8/8/8/1R2K2R w KQkq - 0 1")
    );
    expect(capture.get("b8")?.targetType).toBe("capture");
  });
});
