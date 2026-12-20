import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { NewGameModal } from "../NewGameModal";
import { PlayerPanel } from "../PlayerPanel";
import { GameResultModal } from "../GameResultModal";
import { GameRecoveryModal } from "../GameRecoveryModal";
import { GameSessionController } from "../GameSessionController";
import { resolveNewGameSession, type ResolvedNewGameSession } from "../types";
import {
  PersistedPlayerConfigSchema,
  type PersistedActiveGame,
} from "../../../domain/persistence/schema";
import {
  STORAGE_KEY_ENGINE_STRENGTH,
  loadDefaultEngineStrength,
  resetDefaultEngineStrengthCache,
} from "../../engine/useEngineStrength";
import { STORAGE_KEY_ENGINE_DIFFICULTY } from "../../engine/difficulty";
import { SettingsModal, SettingsProvider } from "../../settings";
import { SettingsService } from "../../../domain/persistence/settings/SettingsService";
import { PersistenceService } from "../../../domain/persistence/PersistenceService";
import { InMemoryPersistenceAdapter } from "../../../domain/persistence/adapters/InMemoryPersistenceAdapter";

/** Phase 13 · Sprint 37: Elo opponents in the game and its dialogs. */

function startGame(onStart = vi.fn()): ReturnType<typeof vi.fn> {
  render(
    <NewGameModal isOpen={true} onClose={vi.fn()} onStartGame={onStart} />
  );
  return onStart;
}

function lastSession(fn: ReturnType<typeof vi.fn>): ResolvedNewGameSession {
  return fn.mock.calls.at(-1)?.[0] as ResolvedNewGameSession;
}

beforeEach(() => {
  window.localStorage.clear();
  resetDefaultEngineStrengthCache();
});

describe("P13-S37: Elo opponents", () => {
  describe("TC-P13S37-07: saved players", () => {
    const base = {
      id: "p",
      name: "Stockfish",
      color: "b" as const,
      type: "engine" as const,
    };

    it("a v1.3.0 player without elo parses unchanged", () => {
      const v130 = { ...base, difficulty: 4 };
      expect(PersistedPlayerConfigSchema.parse(v130)).toEqual(v130);
    });

    it.each([1320, 3190])("accepts Elo %i", (elo) => {
      expect(
        PersistedPlayerConfigSchema.safeParse({ ...base, elo }).success
      ).toBe(true);
    });

    it.each([1319, 3191, 1800.5])("rejects Elo %s", (elo) => {
      expect(
        PersistedPlayerConfigSchema.safeParse({ ...base, elo }).success
      ).toBe(false);
    });
  });

  describe("TC-P13S37-08: New Game, vs Computer", () => {
    it("switches between Level and Elo and starts an Elo opponent", () => {
      const onStart = startGame();
      fireEvent.click(screen.getByTestId("mode-human-vs-engine"));
      expect(
        screen.getByTestId("select-engine-difficulty")
      ).toBeInTheDocument();

      fireEvent.click(screen.getByTestId("engine-strength-elo"));
      expect(screen.getByTestId("engine-strength-elo")).toHaveAttribute(
        "aria-checked",
        "true"
      );
      expect(
        screen.queryByTestId("select-engine-difficulty")
      ).not.toBeInTheDocument();
      expect(screen.getByTestId("engine-elo-note")).toHaveTextContent(
        "Stockfish's engine rating (CCRL blitz scale), approximate. Not a FIDE or online rating."
      );

      const range = screen.getByTestId("engine-elo-range") as HTMLInputElement;
      expect(range.min).toBe("1350");
      expect(range.max).toBe("3150");
      expect(range.step).toBe("50");

      fireEvent.click(screen.getByTestId("engine-elo-pick-2200"));
      const number = screen.getByTestId(
        "engine-elo-number"
      ) as HTMLInputElement;
      expect(number.value).toBe("2200");
      expect(range.value).toBe("2200");

      fireEvent.change(number, { target: { value: "1800" } });
      expect(range.value).toBe("1800");

      fireEvent.click(screen.getByTestId("btn-submit-new-game"));
      const { config } = lastSession(onStart);
      const engine = config.players!.b;
      expect(engine).toMatchObject({
        type: "engine",
        name: "Stockfish",
        elo: 1800,
      });
      expect(engine.difficulty).toBeUndefined();
    });

    it("the Level and Elo choice moves with the arrow keys and is one tab stop", () => {
      startGame();
      fireEvent.click(screen.getByTestId("mode-human-vs-engine"));
      const level = screen.getByTestId("engine-strength-level");
      const elo = screen.getByTestId("engine-strength-elo");
      expect(level).toHaveAttribute("tabindex", "0");
      expect(elo).toHaveAttribute("tabindex", "-1");

      level.focus();
      fireEvent.keyDown(level, { key: "ArrowRight" });
      const eloAfter = screen.getByTestId("engine-strength-elo");
      expect(eloAfter).toHaveAttribute("aria-checked", "true");
      expect(eloAfter).toHaveAttribute("tabindex", "0");
      expect(eloAfter).toHaveFocus();

      fireEvent.keyDown(eloAfter, { key: "ArrowLeft" });
      expect(screen.getByTestId("engine-strength-level")).toHaveAttribute(
        "aria-checked",
        "true"
      );
      expect(screen.getByTestId("engine-strength-level")).toHaveFocus();
    });

    it("ignores an Elo typed outside the range until it is valid", () => {
      startGame();
      fireEvent.click(screen.getByTestId("mode-human-vs-engine"));
      fireEvent.click(screen.getByTestId("engine-strength-elo"));
      const number = screen.getByTestId(
        "engine-elo-number"
      ) as HTMLInputElement;
      const range = screen.getByTestId("engine-elo-range") as HTMLInputElement;
      fireEvent.change(number, { target: { value: "12" } });
      expect(range.value).toBe("1600");
      fireEvent.blur(number);
      expect(number.value).toBe("1600");
    });

    it("keeps a name the user typed for the computer", () => {
      const onStart = startGame();
      fireEvent.click(screen.getByTestId("mode-human-vs-engine"));
      fireEvent.change(screen.getByTestId("input-player2-name"), {
        target: { value: "Deep Thought" },
      });
      fireEvent.click(screen.getByTestId("engine-strength-elo"));
      fireEvent.click(screen.getByTestId("btn-submit-new-game"));
      expect(lastSession(onStart).config.players!.b).toMatchObject({
        name: "Deep Thought",
        elo: 1600,
      });
    });
  });

  describe("TC-P13S37-09: Computer vs Computer", () => {
    it("each side can use Level or Elo on its own", () => {
      const onStart = startGame();
      fireEvent.click(screen.getByTestId("mode-engine-vs-engine"));
      fireEvent.click(screen.getByTestId("white-strength-elo"));
      fireEvent.click(screen.getByTestId("white-elo-pick-2500"));
      fireEvent.change(screen.getByTestId("select-black-difficulty"), {
        target: { value: "6" },
      });
      fireEvent.click(screen.getByTestId("btn-submit-new-game"));
      const { players } = lastSession(onStart).config;
      expect(players!.w).toMatchObject({
        elo: 2500,
        name: "Stockfish (White)",
      });
      expect(players!.w.difficulty).toBeUndefined();
      expect(players!.b).toMatchObject({
        difficulty: 6,
        name: "Stockfish (Black)",
      });
      expect(players!.b.elo).toBeUndefined();
    });

    it("a game started from a FEN keeps each side's Elo", () => {
      const resolved = resolveNewGameSession({
        mode: "engine_vs_engine",
        player1Name: "",
        player2Name: "",
        player1Color: "w",
        whiteElo: 1800,
        blackDifficulty: 2,
      });
      expect(resolved.config.players!.w.elo).toBe(1800);
      expect(resolved.config.players!.b).toMatchObject({ difficulty: 2 });
    });
  });

  describe("TC-P13S37-14: starting from the current position keeps the computer's own strength", () => {
    it("an Elo 1800 opponent stays Elo 1800 when the stored default is Level 5", () => {
      window.localStorage.setItem(
        STORAGE_KEY_ENGINE_STRENGTH,
        JSON.stringify({ kind: "level", level: 5, elo: 1600 })
      );
      resetDefaultEngineStrengthCache();
      const onStart = vi.fn();
      render(
        <NewGameModal
          isOpen={true}
          onClose={vi.fn()}
          onStartGame={onStart}
          initialValues={{
            mode: "human_vs_engine",
            player1Name: "You",
            player2Name: "Stockfish",
            player1Color: "w",
            initialFen:
              "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1",
            elo: 1800,
            blackElo: 1800,
          }}
        />
      );
      expect(screen.getByTestId("engine-strength-elo")).toHaveAttribute(
        "aria-checked",
        "true"
      );
      expect(
        (screen.getByTestId("engine-elo-number") as HTMLInputElement).value
      ).toBe("1800");
      fireEvent.click(screen.getByTestId("btn-submit-new-game"));
      const engine = lastSession(onStart).config.players!.b;
      expect(engine.elo).toBe(1800);
      expect(engine.difficulty).toBeUndefined();
      // The stored default is not changed by this game.
      expect(loadDefaultEngineStrength()).toMatchObject({
        kind: "level",
        level: 5,
      });
    });

    it("a change in that dialog applies to the game and leaves the default alone", () => {
      const onStart = vi.fn();
      render(
        <NewGameModal
          isOpen={true}
          onClose={vi.fn()}
          onStartGame={onStart}
          initialValues={{
            mode: "human_vs_engine",
            player1Name: "You",
            player2Name: "Stockfish",
            player1Color: "w",
            difficulty: 2,
          }}
        />
      );
      expect(
        (screen.getByTestId("select-engine-difficulty") as HTMLSelectElement)
          .value
      ).toBe("2");
      fireEvent.click(screen.getByTestId("engine-strength-elo"));
      fireEvent.click(screen.getByTestId("engine-elo-pick-2200"));
      fireEvent.click(screen.getByTestId("btn-submit-new-game"));
      expect(lastSession(onStart).config.players!.b.elo).toBe(2200);
      expect(loadDefaultEngineStrength().kind).toBe("level");
    });
  });

  describe("TC-P13S37-10: one default strength", () => {
    it("is seeded on first run from New Game's stored level", () => {
      window.localStorage.setItem(STORAGE_KEY_ENGINE_DIFFICULTY, "6");
      expect(loadDefaultEngineStrength()).toEqual({
        kind: "level",
        level: 6,
        elo: 1600,
      });
    });

    it("is seeded from v1.3.0's Settings › Engine level when New Game kept none (CHK-40-01)", () => {
      window.localStorage.setItem(
        "chessforge_state_v1",
        JSON.stringify({ version: 1, settings: { engineDifficulty: 5 } })
      );
      expect(loadDefaultEngineStrength()).toEqual({
        kind: "level",
        level: 5,
        elo: 1600,
      });
      // New Game's level, the one v1.3.0's games used, comes first.
      window.localStorage.setItem(STORAGE_KEY_ENGINE_DIFFICULTY, "2");
      expect(loadDefaultEngineStrength().level).toBe(2);
      // A damaged or missing settings level falls back to Level 3.
      window.localStorage.removeItem(STORAGE_KEY_ENGINE_DIFFICULTY);
      window.localStorage.setItem("chessforge_state_v1", "{oops");
      expect(loadDefaultEngineStrength().level).toBe(3);
      window.localStorage.setItem(
        "chessforge_state_v1",
        JSON.stringify({ version: 1, settings: { engineDifficulty: 42 } })
      );
      expect(loadDefaultEngineStrength().level).toBe(3);
    });

    it("remembers New Game's Strength choice for the next New Game", () => {
      startGame();
      fireEvent.click(screen.getByTestId("mode-human-vs-engine"));
      fireEvent.click(screen.getByTestId("engine-strength-elo"));
      fireEvent.click(screen.getByTestId("engine-elo-pick-2000"));
      expect(
        JSON.parse(window.localStorage.getItem(STORAGE_KEY_ENGINE_STRENGTH)!)
      ).toEqual({ kind: "elo", level: 3, elo: 2000 });
    });

    it("Settings › Engine shows and changes the same default", () => {
      window.localStorage.setItem(
        STORAGE_KEY_ENGINE_STRENGTH,
        JSON.stringify({ kind: "elo", level: 3, elo: 2200 })
      );
      const service = new SettingsService({
        persistenceService: new PersistenceService({
          adapter: new InMemoryPersistenceAdapter(),
        }),
      });
      const { unmount } = render(
        <SettingsProvider service={service}>
          <SettingsModal isOpen={true} onClose={vi.fn()} defaultTab="engine" />
        </SettingsProvider>
      );
      expect(screen.getByTestId("settings-strength-elo")).toHaveAttribute(
        "aria-checked",
        "true"
      );
      expect(
        (screen.getByTestId("settings-elo-number") as HTMLInputElement).value
      ).toBe("2200");
      fireEvent.click(screen.getByTestId("settings-strength-level"));
      fireEvent.change(screen.getByTestId("slider-engine-difficulty"), {
        target: { value: "5" },
      });
      unmount();

      const onStart = startGame();
      fireEvent.click(screen.getByTestId("mode-human-vs-engine"));
      expect(
        (screen.getByTestId("select-engine-difficulty") as HTMLSelectElement)
          .value
      ).toBe("5");
      fireEvent.click(screen.getByTestId("btn-submit-new-game"));
      expect(lastSession(onStart).config.players!.b).toMatchObject({
        difficulty: 5,
      });
    });
  });

  describe("TC-P13S37-11: strength in the panel, dialogs and PGN", () => {
    const eloEngine = {
      id: "player-b",
      name: "Stockfish",
      color: "b" as const,
      type: "engine" as const,
      elo: 1800,
    };
    const human = {
      id: "player-w",
      name: "Ana",
      color: "w" as const,
      type: "human" as const,
    };

    it("the player panel's rating chip reads Elo 1800", () => {
      render(<PlayerPanel player={eloEngine} isTurn={false} />);
      expect(screen.getByTestId("player-rating-b")).toHaveTextContent(
        "Elo 1800"
      );
      expect(screen.getByTestId("player-name-b")).toHaveTextContent(
        /^Stockfish$/
      );
    });

    it("the result dialog adds the Elo after the name", () => {
      render(
        <GameResultModal
          isOpen={true}
          status={{
            state: "checkmate",
            isOver: true,
            winner: "w",
            isCheck: true,
            inDraw: false,
            drawReason: null,
            description: "Checkmate",
          }}
          players={{ w: human, b: eloEngine }}
          moveCount={20}
          onClose={vi.fn()}
          onRematch={vi.fn()}
          onNewGame={vi.fn()}
        />
      );
      expect(screen.getByTestId("result-player-strength-b")).toHaveTextContent(
        "· Elo 1800"
      );
      expect(
        screen.queryByTestId("result-player-strength-w")
      ).not.toBeInTheDocument();
    });

    it("the resume dialog adds the Elo once, also in Computer vs Computer", () => {
      const game: PersistedActiveGame = {
        id: "g1",
        mode: "engine_vs_engine",
        fen: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1",
        moveHistorySan: ["e4"],
        players: {
          w: {
            ...eloEngine,
            id: "player-w",
            color: "w",
            name: "Stockfish (White)",
          },
          b: {
            id: "player-b",
            name: "Stockfish (Black)",
            color: "b",
            type: "engine",
            difficulty: 4,
          },
        },
        userOrientation: "w",
        startedAt: 1,
        updatedAt: 2,
      };
      render(
        <GameRecoveryModal
          isOpen={true}
          activeGame={game}
          onContinue={vi.fn()}
          onDiscard={vi.fn()}
          onClose={vi.fn()}
        />
      );
      expect(screen.getByTestId("recovery-players")).toHaveTextContent(
        "Stockfish (White), Elo 1800 vs Stockfish (Black)"
      );
    });

    it("PGN export keeps the names and writes no Elo tags", () => {
      const controller = new GameSessionController({
        mode: "human_vs_engine",
        players: { w: human, b: eloEngine },
      });
      controller.makeMove({ from: "e2", to: "e4" });
      const pgn = controller.exportPgn();
      expect(pgn).toContain('[Black "Stockfish"]');
      expect(pgn).not.toMatch(/WhiteElo|BlackElo/);
    });
  });

  describe("TC-P13S37-12: recovery keeps the Elo", () => {
    it("a saved game with an Elo opponent restores it", () => {
      const controller = new GameSessionController({
        mode: "human_vs_engine",
        players: {
          w: {
            id: "player-w",
            name: "Ana",
            color: "w",
            type: "human",
          },
          b: {
            id: "player-b",
            name: "Stockfish",
            color: "b",
            type: "engine",
            elo: 2400,
          },
        },
      });
      controller.makeMove({ from: "e2", to: "e4" });
      const snapshot = controller.toSnapshot("w");
      expect(PersistedPlayerConfigSchema.parse(snapshot.players.b).elo).toBe(
        2400
      );

      const restored = new GameSessionController();
      expect(restored.restoreSession(snapshot).success).toBe(true);
      expect(restored.getState().players.b.elo).toBe(2400);
      expect(restored.getState().players.b.difficulty).toBeUndefined();
    });
  });
});
