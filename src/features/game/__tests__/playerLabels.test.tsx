import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { GameResultModal } from "../GameResultModal";
import { GameRecoveryModal } from "../GameRecoveryModal";
import {
  formatNameWithColor,
  formatPlyCount,
  nameEndsWithColor,
} from "../playerLabels";
import type { GameStatus } from "../../../domain/chess/types";
import type { PersistedActiveGame } from "../../../domain/persistence/schema";
import type { PlayerConfig } from "../types";

const ENGINE_PLAYERS: { w: PlayerConfig; b: PlayerConfig } = {
  w: {
    id: "e1",
    name: "Stockfish (White)",
    color: "w",
    type: "engine",
    difficulty: 4,
  },
  b: {
    id: "e2",
    name: "Stockfish (Black)",
    color: "b",
    type: "engine",
    difficulty: 4,
  },
};

const HUMAN_PLAYERS: { w: PlayerConfig; b: PlayerConfig } = {
  w: { id: "p1", name: "Ana", color: "w", type: "human" },
  b: { id: "p2", name: "Ben", color: "b", type: "human" },
};

const CHECKMATE: GameStatus = {
  state: "checkmate",
  isOver: true,
  winner: "w",
  isCheck: true,
  inDraw: false,
  drawReason: null,
  description: "Checkmate",
};

function savedGame(
  players: { w: PlayerConfig; b: PlayerConfig },
  moveHistorySan: string[]
): PersistedActiveGame {
  return {
    id: "game-s35",
    mode: "engine_vs_engine",
    fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    moveHistorySan,
    players,
    userOrientation: "w",
    startedAt: 1600000000000,
    updatedAt: 1600000050000,
  };
}

function renderResult(
  players: { w: PlayerConfig; b: PlayerConfig },
  moveCount: number
) {
  return render(
    <GameResultModal
      isOpen={true}
      status={CHECKMATE}
      players={players}
      moveCount={moveCount}
      onClose={vi.fn()}
      onRematch={vi.fn()}
      onNewGame={vi.fn()}
    />
  );
}

function renderRecovery(game: PersistedActiveGame) {
  return render(
    <GameRecoveryModal
      isOpen={true}
      activeGame={game}
      onContinue={vi.fn()}
      onDiscard={vi.fn()}
      onClose={vi.fn()}
    />
  );
}

describe("P13-S35 names and move counts (TC-P13S35-05, -06)", () => {
  it("formats names and counts", () => {
    expect(nameEndsWithColor("Stockfish (White)", "w")).toBe(true);
    expect(nameEndsWithColor("stockfish (white) ", "w")).toBe(true);
    expect(nameEndsWithColor("Stockfish (White)", "b")).toBe(false);
    expect(formatNameWithColor("Stockfish (Black)", "b")).toBe(
      "Stockfish (Black)"
    );
    expect(formatNameWithColor("Ben", "b")).toBe("Ben (Black)");
    expect(formatPlyCount(0)).toBe("0 plies (0 moves)");
    expect(formatPlyCount(1)).toBe("1 ply (1 move)");
    expect(formatPlyCount(2)).toBe("2 plies (1 move)");
    expect(formatPlyCount(21)).toBe("21 plies (11 moves)");
    expect(formatPlyCount(114)).toBe("114 plies (57 moves)");
  });

  it("TC-P13S35-05: the result dialog shows each name once with its colour", () => {
    const { unmount } = renderResult(ENGINE_PLAYERS, 114);
    const summary = screen.getByTestId("game-result-summary");
    expect(summary).toHaveTextContent(
      /^Stockfish \(White\)\s*vs\s*Stockfish \(Black\)$/
    );
    unmount();

    renderResult(HUMAN_PLAYERS, 12);
    expect(screen.getByTestId("game-result-summary")).toHaveTextContent(
      /^Ana\s*\(White\)\s*vs\s*Ben\s*\(Black\)$/
    );
  });

  it("TC-P13S35-05: the resume dialog shows each name once with its colour", () => {
    const { unmount } = renderRecovery(savedGame(ENGINE_PLAYERS, ["e4"]));
    expect(screen.getByTestId("recovery-players")).toHaveTextContent(
      /^Stockfish \(White\) vs Stockfish \(Black\)$/
    );
    unmount();

    renderRecovery(savedGame(HUMAN_PLAYERS, ["e4"]));
    expect(screen.getByTestId("recovery-players")).toHaveTextContent(
      /^Ana \(White\) vs Ben \(Black\)$/
    );
  });

  it("TC-P13S35-06: both dialogs count plies and moves", () => {
    const plies = (n: number) => Array.from({ length: n }, () => "e4");

    for (const [count, text] of [
      [21, "21 plies (11 moves)"],
      [1, "1 ply (1 move)"],
      [0, "0 plies (0 moves)"],
    ] as const) {
      const { unmount } = renderRecovery(
        savedGame(HUMAN_PLAYERS, plies(count))
      );
      expect(screen.getByTestId("recovery-move-count")).toHaveTextContent(
        new RegExp(`^${text.replace(/[()]/g, "\\$&")}$`)
      );
      unmount();
    }

    for (const [count, text] of [
      [1, "1 ply (1 move)"],
      [114, "114 plies (57 moves)"],
    ] as const) {
      const { unmount } = renderResult(HUMAN_PLAYERS, count);
      expect(screen.getByTestId("game-result-stats")).toHaveTextContent(
        new RegExp(`^${text.replace(/[()]/g, "\\$&")}$`)
      );
      unmount();
    }
  });
});
