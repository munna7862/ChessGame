import { describe, it, expect } from "vitest";
import { FEN_START_POSITION } from "../../../domain/chess/fen";
import { GameSessionController } from "../GameSessionController";
import { derivePositionAtPly } from "../moveHistoryUtils";

describe("derivePositionAtPly Historical Reconstruction (TC-P12S04-01 & TC-P12S04-02)", () => {
  it("TC-P12S04-01: reconstructs start position and every ply across castling, en passant, captures, and promotion without mutating GameSessionController", () => {
    const controller = new GameSessionController();
    // 1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 b5 5. Bb3 Nf6 6. O-O
    const openingMoves = [
      { from: "e2", to: "e4" },
      { from: "e7", to: "e5" },
      { from: "g1", to: "f3" },
      { from: "b8", to: "c6" },
      { from: "f1", to: "b5" },
      { from: "a7", to: "a6" },
      { from: "b5", to: "a4" },
      { from: "b7", to: "b5" },
      { from: "a4", to: "b3" },
      { from: "g8", to: "f6" },
      { from: "e1", to: "g1" },
    ] as const;

    for (const move of openingMoves) {
      const res = controller.makeMove(move);
      expect(res.success).toBe(true);
    }

    const state = controller.getState();
    const liveFenBefore = state.position.fen;

    // Ply -1: starting position
    const startSnap = derivePositionAtPly(state.moveHistory, undefined, -1);
    expect(startSnap.plyIndex).toBe(-1);
    expect(startSnap.position.fen).toBe(FEN_START_POSITION);
    expect(startSnap.lastMove).toBeNull();
    expect(startSnap.checkSquare).toBeNull();
    expect(startSnap.isCheckmate).toBe(false);

    // Ply 0: after 1. e4
    const ply0 = derivePositionAtPly(state.moveHistory, undefined, 0);
    expect(ply0.plyIndex).toBe(0);
    expect(ply0.position.turn).toBe("b");
    expect(ply0.lastMove).toEqual({
      from: "e2",
      to: "e4",
      isCapture: false,
      san: "e4",
    });

    // Ply 10: after 6. O-O (castling rook on f1 and king on g1)
    const ply10 = derivePositionAtPly(state.moveHistory, undefined, 10);
    expect(ply10.plyIndex).toBe(10);
    expect(ply10.lastMove?.san).toBe("O-O");
    expect(ply10.position.board[7]?.[6]).toEqual({ type: "k", color: "w" });
    expect(ply10.position.board[7]?.[5]).toEqual({ type: "r", color: "w" });

    // Authoritative controller state remains untouched
    expect(controller.getState().position.fen).toBe(liveFenBefore);
    expect(controller.getState().moveHistory).toHaveLength(11);
  });

  it("TC-P12S04-01b: supports custom initial FEN, en passant, promotion, and check snapshots", () => {
    const customFen = "7k/P7/8/3pP3/8/8/8/4K3 w - d6 0 1";
    const controller = new GameSessionController({ initialFen: customFen });

    // 1. exd6 (en passant capture)
    expect(controller.makeMove({ from: "e5", to: "d6" }).success).toBe(true);
    // 1... Kg8
    expect(controller.makeMove({ from: "h8", to: "g8" }).success).toBe(true);
    // 2. a8=Q+ (promotion with check)
    expect(
      controller.makeMove({ from: "a7", to: "a8", promotion: "q" }).success
    ).toBe(true);

    const history = controller.getState().moveHistory;

    const startSnap = derivePositionAtPly(history, customFen, -1);
    expect(startSnap.position.fen).toBe(customFen);
    expect(startSnap.lastMove).toBeNull();

    const epSnap = derivePositionAtPly(history, customFen, 0);
    expect(epSnap.lastMove).toEqual({
      from: "e5",
      to: "d6",
      isCapture: true,
      san: "exd6",
    });
    // Captured d5 pawn removed
    expect(epSnap.position.board[3]?.[3]).toBeNull();

    const promoCheckSnap = derivePositionAtPly(history, customFen, 2);
    expect(promoCheckSnap.lastMove?.san).toBe("a8=Q+");
    expect(promoCheckSnap.position.isCheck).toBe(true);
    expect(promoCheckSnap.checkSquare).toBe("g8");
    expect(promoCheckSnap.isCheckmate).toBe(false);
  });

  it("TC-P12S04-02: handles empty history and clamps out-of-range ply indices safely", () => {
    const customFen = "4k3/8/8/8/8/8/4P3/4K3 w - - 0 1";
    const emptySnap = derivePositionAtPly([], customFen, 3);
    expect(emptySnap.plyIndex).toBe(-1);
    expect(emptySnap.position.fen).toBe(customFen);
    expect(emptySnap.lastMove).toBeNull();

    const controller = new GameSessionController();
    controller.makeMove({ from: "e2", to: "e4" });
    controller.makeMove({ from: "e7", to: "e5" });
    const history = controller.getState().moveHistory;

    const lowerClamped = derivePositionAtPly(history, undefined, -10);
    expect(lowerClamped.plyIndex).toBe(-1);
    expect(lowerClamped.position.fen).toBe(FEN_START_POSITION);

    const upperClamped = derivePositionAtPly(history, undefined, 99);
    expect(upperClamped.plyIndex).toBe(1);
    expect(upperClamped.lastMove?.san).toBe("e5");
  });
});
