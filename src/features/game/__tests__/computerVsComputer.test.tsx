import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import App from "../../../App";
import { NewGameModal } from "../NewGameModal";
import { createGameSession } from "../GameSessionController";
import {
  DEFAULT_ENGINE_VS_ENGINE_DIFFICULTY,
  resolveNewGameSession,
  type ResolvedNewGameSession,
} from "../types";
import { DeterministicFakeTimeProvider } from "../../../domain/clock/timeProvider";
import { MockEngineWorkerBridge } from "../../engine/MockEngineWorkerBridge";
import { EngineServiceImpl } from "../../engine/EngineServiceImpl";
import { setSharedEngineService } from "../../engine/useEngineOpponent";
import type { EngineWorkerRequest } from "../../engine/types";
import { getEngineDifficultyConfig } from "../../engine/difficulty";
import { DEFAULT_STORAGE_KEY } from "../../../domain/persistence/PersistenceService";
import {
  createDefaultPersistedState,
  PersistedActiveGameSchema,
  type PersistedActiveGame,
} from "../../../domain/persistence/schema";
import { chess960StartFen } from "../../../domain/chess/chess960";

/**
 * Phase 13 · Sprint 31: Computer vs Computer
 * Reference: docs/testing/test_cases_catalog_P13_S31.md
 */

// Back-rank fixture: Black plays ...Nb3, then White mates with Re8#.
const BOTH_SIDES_FEN = "6k1/5ppp/4R3/8/8/8/8/n5K1 b - - 0 1";
const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const BLITZ_5_3 = {
  type: "blitz" as const,
  initialMs: 5 * 60 * 1000,
  incrementMs: 3000,
  label: "5 + 3 (Blitz)",
};

function engineVsEngineConfig(levels: { w?: number; b?: number } = {}) {
  return resolveNewGameSession({
    mode: "engine_vs_engine",
    player1Name: "",
    player2Name: "",
    player1Color: "b",
    whiteDifficulty: levels.w,
    blackDifficulty: levels.b,
  });
}

describe("Computer vs Computer setup (P13-S31)", () => {
  it("TC-P13S31-01: both players are engines with their own levels, default names and the board facing White", () => {
    const resolved = engineVsEngineConfig({ w: 2, b: 7 });
    expect(resolved.userOrientation).toBe("w");
    expect(resolved.config.mode).toBe("engine_vs_engine");
    expect(resolved.config.players?.w).toMatchObject({
      name: "Stockfish (White)",
      color: "w",
      type: "engine",
      difficulty: 2,
    });
    expect(resolved.config.players?.b).toMatchObject({
      name: "Stockfish (Black)",
      color: "b",
      type: "engine",
      difficulty: 7,
    });

    // Missing or invalid levels fall back to the default.
    const fallback = resolveNewGameSession({
      mode: "engine_vs_engine",
      player1Name: "Deep",
      player2Name: "Blue",
      player1Color: "w",
      whiteDifficulty: 0,
    });
    expect(fallback.config.players?.w).toMatchObject({
      name: "Deep",
      difficulty: DEFAULT_ENGINE_VS_ENGINE_DIFFICULTY,
    });
    expect(fallback.config.players?.b).toMatchObject({
      name: "Blue",
      difficulty: DEFAULT_ENGINE_VS_ENGINE_DIFFICULTY,
    });
  });

  it("TC-P13S31-07: the dialog offers a third card with a level for each side and no colour choice", () => {
    const onStartGame = vi.fn<(session: ResolvedNewGameSession) => void>();
    render(
      <NewGameModal isOpen onClose={() => {}} onStartGame={onStartGame} />
    );

    // The other modes are unchanged.
    expect(screen.getByTestId("color-choice-white")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("mode-human-vs-engine"));
    expect(screen.getByTestId("select-engine-difficulty")).toBeInTheDocument();
    expect(
      screen.queryByTestId("engine-vs-engine-difficulty-group")
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("mode-engine-vs-engine"));
    expect(screen.getByTestId("mode-engine-vs-engine")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.queryByTestId("color-choice-white")).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("select-engine-difficulty")
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("input-player1-name")).toHaveValue(
      "Stockfish (White)"
    );
    expect(screen.getByTestId("input-player2-name")).toHaveValue(
      "Stockfish (Black)"
    );

    fireEvent.change(screen.getByTestId("select-white-difficulty"), {
      target: { value: "2" },
    });
    fireEvent.change(screen.getByTestId("select-black-difficulty"), {
      target: { value: "8" },
    });
    fireEvent.click(screen.getByTestId("btn-submit-new-game"));

    expect(onStartGame).toHaveBeenCalledTimes(1);
    const resolved = onStartGame.mock.calls[0]![0];
    expect(resolved.userOrientation).toBe("w");
    expect(resolved.config.players?.w).toMatchObject({
      type: "engine",
      difficulty: 2,
    });
    expect(resolved.config.players?.b).toMatchObject({
      type: "engine",
      difficulty: 8,
    });
  });
});

describe("watching a Computer vs Computer game in the app (P13-S31)", () => {
  let fakeTime: DeterministicFakeTimeProvider;
  let mockBridge: MockEngineWorkerBridge;

  beforeEach(() => {
    vi.useFakeTimers();
    fakeTime = new DeterministicFakeTimeProvider(1_000_000);
    mockBridge = new MockEngineWorkerBridge({
      autoRespondReady: true,
      autoRespondBestMove: false,
    });
    setSharedEngineService(new EngineServiceImpl(mockBridge));
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    setSharedEngineService(null);
  });

  /** Advances the clock's time and the timers together, letting promises settle. */
  async function advance(ms: number): Promise<void> {
    await act(async () => {
      fakeTime.advanceBy(ms);
      await vi.advanceTimersByTimeAsync(ms);
    });
  }

  function searches(): Extract<EngineWorkerRequest, { type: "SEARCH" }>[] {
    return mockBridge
      .getRequests()
      .filter(
        (r): r is Extract<EngineWorkerRequest, { type: "SEARCH" }> =>
          r.type === "SEARCH"
      );
  }

  async function answerLastSearch(uciMove: string): Promise<void> {
    const last = searches().at(-1);
    if (!last) throw new Error("no search to answer");
    await act(async () => {
      mockBridge.respondBestMove(last.request.searchToken, uciMove);
      await vi.advanceTimersByTimeAsync(0);
    });
  }

  function startEngineGame(presetTestId?: string): void {
    fireEvent.click(screen.getByTestId("btn-reset-game"));
    fireEvent.click(screen.getByTestId("mode-engine-vs-engine"));
    if (presetTestId) {
      fireEvent.click(screen.getByTestId(presetTestId));
    }
    fireEvent.click(screen.getByTestId("btn-submit-new-game"));
  }

  it("TC-P13S31-08: the playback bar shows only in this mode; Pause stops the clocks and Resume restarts them; three speeds", async () => {
    render(<App timeProvider={fakeTime} />);
    expect(screen.queryByTestId("engine-playback-bar")).not.toBeInTheDocument();

    startEngineGame("preset-5---3--blitz-");
    expect(screen.getByTestId("engine-playback-bar")).toBeInTheDocument();
    expect(screen.getByTestId("engine-playback-status")).toHaveTextContent(
      "Playing"
    );
    expect(screen.getByTestId("btn-engine-speed-normal")).toHaveAttribute(
      "aria-checked",
      "true"
    );

    // Normal speed: the first search starts after one second.
    await advance(999);
    expect(searches()).toHaveLength(0);
    await advance(1);
    expect(searches()).toHaveLength(1);
    await answerLastSearch("e2e4");

    // Black's clock runs while it thinks.
    await advance(2000);
    expect(screen.getByTestId("clock-time-b")).toHaveTextContent("4:58");

    fireEvent.click(screen.getByTestId("btn-engine-playback-toggle"));
    expect(screen.getByTestId("engine-playback-status")).toHaveTextContent(
      "Paused"
    );
    expect(screen.getByTestId("turn-indicator")).toHaveTextContent("Paused");
    await advance(10_000);
    expect(screen.getByTestId("clock-time-b")).toHaveTextContent("4:58");
    expect(screen.getByTestId("clock-time-w")).toHaveTextContent("5:00");

    fireEvent.click(screen.getByTestId("btn-engine-playback-toggle"));
    expect(screen.getByTestId("engine-playback-status")).toHaveTextContent(
      "Playing"
    );
    await advance(1000);
    expect(screen.getByTestId("clock-time-b")).toHaveTextContent("4:57");
    expect(screen.getByTestId("clock-time-w")).toHaveTextContent("5:00");

    fireEvent.click(screen.getByTestId("btn-engine-speed-fast"));
    expect(screen.getByTestId("btn-engine-speed-fast")).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.getByTestId("btn-engine-speed-slow")).toHaveAttribute(
      "aria-checked",
      "false"
    );
  });

  it("TC-P13S31-09: the board takes no input, player actions are hidden, and the moves can be stepped through while paused", async () => {
    render(<App timeProvider={fakeTime} />);
    startEngineGame();
    await advance(1000);
    await answerLastSearch("e2e4");
    await advance(1000);
    await answerLastSearch("e7e5");

    expect(screen.queryByTestId("btn-undo-move")).not.toBeInTheDocument();
    expect(screen.queryByTestId("btn-offer-draw")).not.toBeInTheDocument();
    expect(screen.queryByTestId("btn-resign-game")).not.toBeInTheDocument();
    expect(screen.getByTestId("btn-reset-game")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("btn-engine-playback-toggle"));

    // Clicking a white piece does nothing: no one plays from the board.
    fireEvent.click(screen.getByTestId("board-square-g1"));
    fireEvent.click(screen.getByTestId("board-square-f3"));
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("2");

    // The undo shortcut does nothing either.
    fireEvent.keyDown(window, { key: "z", ctrlKey: true });
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("2");

    fireEvent.click(screen.getByTestId("move-cell-0"));
    expect(screen.getByTestId("history-review-banner")).toBeInTheDocument();
    await advance(5000);
    expect(searches()).toHaveLength(2);
  });

  it("TC-P13S35-04: stepping back while the engines play pauses the game; Resume returns to the live position", async () => {
    render(<App timeProvider={fakeTime} />);
    startEngineGame("preset-5---3--blitz-");
    await advance(1000);
    await answerLastSearch("e2e4");
    await advance(1000);
    await answerLastSearch("e7e5");
    // White is thinking about its second move.
    await advance(1000);
    expect(searches()).toHaveLength(3);
    const status = screen.getByTestId("engine-playback-status");
    expect(status).toHaveTextContent("Playing");

    fireEvent.click(screen.getByTestId("move-cell-0"));
    expect(status).toHaveTextContent("Paused");
    expect(screen.getByTestId("history-review-banner")).toBeInTheDocument();
    const whiteClock = screen.getByTestId("clock-time-w").textContent;
    const blackClock = screen.getByTestId("clock-time-b").textContent;

    // The search that was running is not played, nothing else starts, the
    // clocks stop and the board stays on the chosen move.
    await answerLastSearch("g1f3");
    await advance(5000);
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("2");
    expect(searches()).toHaveLength(3);
    expect(screen.getByTestId("history-review-banner")).toBeInTheDocument();
    expect(screen.getByTestId("clock-time-w")).toHaveTextContent(whiteClock!);
    expect(screen.getByTestId("clock-time-b")).toHaveTextContent(blackClock!);

    // Stepping while paused keeps it paused.
    fireEvent.click(screen.getByTestId("history-btn-start"));
    expect(status).toHaveTextContent("Paused");
    expect(screen.getByTestId("history-review-banner")).toBeInTheDocument();

    // Resume shows the live position and the engines play on.
    fireEvent.click(screen.getByTestId("btn-engine-playback-toggle"));
    expect(status).toHaveTextContent("Playing");
    expect(
      screen.queryByTestId("history-review-banner")
    ).not.toBeInTheDocument();
    await advance(1000);
    expect(searches()).toHaveLength(4);
    await answerLastSearch("g1f3");
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("3");
  });

  it("TC-P13S31-10: a recovered timed game is labelled, starts paused and keeps its clocks until Resume", async () => {
    const session = createGameSession(
      engineVsEngineConfig({ w: 3, b: 6 }).config
    );
    session.makeMove({ from: "e2", to: "e4" });
    session.makeMove({ from: "e7", to: "e5" });
    const base = session.toSnapshot("w", {
      whiteMs: 41_000,
      blackMs: 57_000,
      timeControl: BLITZ_5_3,
    });
    const snapshot: PersistedActiveGame = {
      ...base,
      clock: { whiteMs: 41_000, blackMs: 57_000, timeControl: BLITZ_5_3 },
    };
    expect(PersistedActiveGameSchema.safeParse(snapshot).success).toBe(true);
    window.localStorage.setItem(
      DEFAULT_STORAGE_KEY,
      JSON.stringify({
        ...createDefaultPersistedState(),
        activeGame: snapshot,
      })
    );

    render(<App timeProvider={fakeTime} />);
    expect(screen.getByTestId("recovery-game-mode")).toHaveTextContent(
      "Computer vs Computer"
    );
    fireEvent.click(screen.getByTestId("btn-continue-game"));

    expect(screen.getByTestId("engine-playback-status")).toHaveTextContent(
      "Paused"
    );
    expect(screen.getByTestId("clock-time-w")).toHaveTextContent("0:41");
    expect(screen.getByTestId("clock-time-b")).toHaveTextContent("0:57");

    // Well past the move delay: nothing moves and no time is used.
    await advance(5000);
    expect(screen.getByTestId("clock-time-w")).toHaveTextContent("0:41");
    expect(screen.getByTestId("clock-time-b")).toHaveTextContent("0:57");
    expect(searches()).toHaveLength(0);
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("2");

    // After Resume only White, the side to move, counts down until it moves.
    fireEvent.click(screen.getByTestId("btn-engine-playback-toggle"));
    await advance(3000);
    expect(screen.getByTestId("clock-time-w")).toHaveTextContent("0:38");
    expect(screen.getByTestId("clock-time-b")).toHaveTextContent("0:57");
    expect(searches()).toHaveLength(1);
    expect(searches()[0]!.request.skillLevel).toBe(
      getEngineDifficultyConfig(3).skillLevel
    );

    await answerLastSearch("g1f3");
    await advance(2000);
    // White got its 3 s increment; now Black's clock runs.
    expect(screen.getByTestId("clock-time-w")).toHaveTextContent("0:41");
    expect(screen.getByTestId("clock-time-b")).toHaveTextContent("0:55");
  });

  it("TC-P13S31-11: after an engine error, continuing as two players makes both sides human", async () => {
    render(<App timeProvider={fakeTime} />);
    startEngineGame();
    await advance(1000);
    expect(searches()).toHaveLength(1);

    await act(async () => {
      mockBridge.simulateWorkerCrash("Worker crashed during search", true);
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(screen.getByTestId("engine-error-banner")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("btn-engine-fallback-2p"));
    expect(screen.queryByTestId("engine-playback-bar")).not.toBeInTheDocument();
    expect(screen.getByTestId("btn-undo-move")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("board-square-e2"));
    fireEvent.click(screen.getByTestId("board-square-e4"));
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("1");
    expect(screen.getByTestId("turn-indicator")).toHaveTextContent(
      "Black to move"
    );
  });

  it("TC-P13S31-16: loading the current FEN again during a search ignores the old answer and plays on", async () => {
    render(<App timeProvider={fakeTime} />);
    startEngineGame();
    await advance(1000);
    expect(searches()).toHaveLength(1);
    const cancelled = searches()[0]!;

    fireEvent.click(screen.getByTestId("btn-fen-workflow"));
    fireEvent.change(screen.getByTestId("fen-input-textarea"), {
      target: { value: START_FEN },
    });
    fireEvent.click(screen.getByTestId("btn-load-fen"));
    expect(mockBridge.getRequests().at(-1)?.type).toBe("STOP");

    // The cancelled search answers late: nothing is played.
    await act(async () => {
      mockBridge.respondBestMove(cancelled.request.searchToken, "e2e4");
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("0");

    // The loaded position is a new turn: it waits the delay, then searches.
    await advance(999);
    expect(searches()).toHaveLength(1);
    await advance(1);
    expect(searches()).toHaveLength(2);
    expect(searches()[1]!.request.fen).toBe(START_FEN);
    expect(screen.getByTestId("engine-playback-status")).toHaveTextContent(
      "Playing"
    );
    await answerLastSearch("d2d4");
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("1");
    expect(screen.getByTestId("move-cell-0")).toHaveTextContent("d4");
  });

  it("TC-P13S31-17: a PGN imported while paused keeps both clocks stopped until Resume starts the side to move", async () => {
    render(<App timeProvider={fakeTime} />);
    startEngineGame("preset-5---3--blitz-");
    fireEvent.click(screen.getByTestId("btn-engine-playback-toggle"));
    expect(screen.getByTestId("engine-playback-status")).toHaveTextContent(
      "Paused"
    );

    fireEvent.click(screen.getByTestId("btn-import-pgn"));
    fireEvent.change(screen.getByTestId("pgn-import-textarea"), {
      target: { value: "1. e4 e5 *" },
    });
    fireEvent.click(screen.getByTestId("btn-confirm-import-pgn"));
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("2");

    // Paused: no time is used on either side and no engine searches.
    await advance(5000);
    expect(screen.getByTestId("engine-playback-status")).toHaveTextContent(
      "Paused"
    );
    expect(screen.getByTestId("clock-time-w")).toHaveTextContent("5:00");
    expect(screen.getByTestId("clock-time-b")).toHaveTextContent("5:00");
    expect(searches()).toHaveLength(0);

    // After Resume only White, the side to move, counts down.
    fireEvent.click(screen.getByTestId("btn-engine-playback-toggle"));
    await advance(5000);
    expect(screen.getByTestId("clock-time-w")).toHaveTextContent("4:55");
    expect(screen.getByTestId("clock-time-b")).toHaveTextContent("5:00");
    expect(searches()).toHaveLength(1);
  });

  it("TC-P13S31-18: a new game or a restart replaces the saved one even before its first move", async () => {
    const { unmount } = render(<App timeProvider={fakeTime} />);
    fireEvent.click(screen.getByTestId("board-square-e2"));
    fireEvent.click(screen.getByTestId("board-square-e4"));
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("1");
    const storedGame = () =>
      (
        JSON.parse(
          window.localStorage.getItem(DEFAULT_STORAGE_KEY) ?? "{}"
        ) as { activeGame?: PersistedActiveGame | null }
      ).activeGame;
    expect(storedGame()?.moveHistorySan).toEqual(["e4"]);

    fireEvent.click(screen.getByTestId("btn-reset-game"));
    fireEvent.click(screen.getByTestId("mode-engine-vs-engine"));
    fireEvent.change(screen.getByTestId("input-player1-name"), {
      target: { value: "Deep Thought" },
    });
    fireEvent.click(screen.getByTestId("btn-submit-new-game"));
    fireEvent.click(screen.getByTestId("btn-engine-playback-toggle"));
    await advance(5000);
    expect(searches()).toHaveLength(0);
    expect(storedGame()).toBeNull();
    unmount();

    // The next launch offers nothing to recover.
    render(<App timeProvider={fakeTime} />);
    expect(screen.queryByTestId("btn-continue-game")).not.toBeInTheDocument();
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("0");

    // Restarting a game forgets its save too.
    startEngineGame();
    await advance(1000);
    await answerLastSearch("e2e4");
    expect(storedGame()?.moveHistorySan).toEqual(["e4"]);
    fireEvent.click(screen.getByTestId("btn-restart-game"));
    fireEvent.click(screen.getByTestId("btn-confirm-restart"));
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("0");
    expect(storedGame()).toBeNull();
  });
});

describe("recovery keeps a custom start (P13-S31)", () => {
  const moveText = (pgn: string) => pgn.slice(pgn.indexOf("\n\n") + 2).trim();

  it("TC-P13S31-12: a game from a custom position keeps its moves and numbering through recovery and export", () => {
    const session = createGameSession({
      mode: "human_vs_human",
      initialFen: BOTH_SIDES_FEN,
    });
    expect(session.makeMove({ from: "a1", to: "b3" }).success).toBe(true);
    const snapshot = session.toSnapshot("w");
    expect(snapshot.startFen).toBe(BOTH_SIDES_FEN);
    expect(PersistedActiveGameSchema.safeParse(snapshot).success).toBe(true);

    const restored = createGameSession();
    expect(restored.restoreSession(snapshot).success).toBe(true);
    expect(restored.getState().moveHistory.map((m) => m.san)).toEqual(["Nb3"]);
    expect(restored.makeMove({ from: "e6", to: "e8" }).success).toBe(true);
    const pgn = restored.exportPgn();
    expect(pgn).toContain('[SetUp "1"]');
    expect(pgn).toContain(`[FEN "${BOTH_SIDES_FEN}"]`);
    expect(moveText(pgn)).toBe("1... Nb3 2. Re8# 1-0");

    // A save without a start position keeps the existing fallback: the
    // position without its history.
    const legacy = createGameSession();
    const { startFen: _dropped, ...withoutStart } = snapshot;
    expect(_dropped).toBe(BOTH_SIDES_FEN);
    expect(legacy.restoreSession(withoutStart).success).toBe(true);
    expect(legacy.getState().position.fen).toBe(snapshot.fen);
    expect(legacy.getState().moveHistory).toHaveLength(0);

    // A game from the initial position saves no start position.
    const standard = createGameSession();
    standard.makeMove({ from: "e2", to: "e4" });
    expect(standard.toSnapshot("w").startFen).toBeUndefined();

    // Chess960 saves keep their own replay.
    const chess960 = createGameSession({
      variant: "chess960",
      initialFen: chess960StartFen(0),
    });
    chess960.makeMove({ from: "e2", to: "e4" });
    const saved960 = chess960.toSnapshot("w");
    expect(saved960.variant).toBe("chess960");
    expect(saved960.startFen).toBe(chess960StartFen(0));
    const restored960 = createGameSession();
    expect(restored960.restoreSession(saved960).success).toBe(true);
    expect(restored960.getState().variant).toBe("chess960");
    expect(restored960.getState().moveHistory.map((m) => m.san)).toEqual([
      "e4",
    ]);
  });
});
