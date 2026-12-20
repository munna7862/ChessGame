import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { useEffect, useState } from "react";
import { renderHook, act, waitFor } from "@testing-library/react";
import { createGameSession } from "../../game/GameSessionController";
import { MockEngineWorkerBridge } from "../MockEngineWorkerBridge";
import { EngineServiceImpl } from "../EngineServiceImpl";
import {
  useEngineOpponent,
  setSharedEngineService,
  chooseLevelMove,
} from "../useEngineOpponent";
import type {
  GameSessionConfig,
  IGameSessionController,
} from "../../game/types";
import { resolveNewGameSession } from "../../game/types";
import { DIFFICULTY_PRESETS, getEngineDifficultyConfig } from "../difficulty";
import type { EngineWorkerRequest } from "../types";
import { EngineSearchCancelledError } from "../types";

describe("useEngineOpponent Hook (TC-HVC-01, TC-HVC-05, TC-HVC-10)", () => {
  let mockBridge: MockEngineWorkerBridge;
  let engineService: EngineServiceImpl;

  beforeEach(() => {
    mockBridge = new MockEngineWorkerBridge({
      autoRespondReady: true,
      autoRespondBestMove: "e7e5",
    });
    engineService = new EngineServiceImpl(mockBridge);
    setSharedEngineService(engineService);
  });

  it("does not trigger engine when active player is human (human vs human)", () => {
    const session = createGameSession({
      mode: "human_vs_human",
    });

    const { result } = renderHook(() =>
      useEngineOpponent({
        sessionController: session,
        sessionState: session.getState(),
        engineService,
      })
    );

    expect(result.current.isEngineThinking).toBe(false);
    expect(result.current.isEngineTurn).toBe(false);
    expect(
      mockBridge.getRequests().filter((r) => r.type === "SEARCH")
    ).toHaveLength(0);
  });

  it("automatically triggers engine search and executes move after human move (TC-HVC-01)", async () => {
    const config: GameSessionConfig = {
      mode: "human_vs_engine",
      players: {
        w: { id: "p1", name: "Human", color: "w", type: "human" },
        b: {
          id: "p2",
          name: "Stockfish",
          color: "b",
          type: "engine",
          difficulty: 3,
        },
      },
    };
    const session = createGameSession(config);

    const { result, rerender } = renderHook(
      ({ state }) =>
        useEngineOpponent({
          sessionController: session,
          sessionState: state,
          engineService,
        }),
      {
        initialProps: { state: session.getState() },
      }
    );

    expect(result.current.isEngineTurn).toBe(false);
    expect(result.current.isEngineThinking).toBe(false);

    // Human makes move 1. e4
    act(() => {
      session.makeMove({ from: "e2", to: "e4" });
    });

    rerender({ state: session.getState() });

    expect(session.getState().turn).toBe("b");

    // Engine should be thinking and then execute e7e5
    await waitFor(() => {
      expect(session.getState().turn).toBe("w");
    });

    const history = session.getHistory();
    expect(history).toHaveLength(2);
    expect(history[0]?.san).toBe("e4");
    expect(history[1]?.from).toBe("e7");
    expect(history[1]?.to).toBe("e5");
    expect(result.current.isEngineThinking).toBe(false);
  });

  it("automatically makes White opening move when Human plays as Black (TC-HVC-05)", async () => {
    mockBridge.setAutoRespondBestMove("d2d4");

    const config: GameSessionConfig = {
      mode: "human_vs_engine",
      players: {
        w: {
          id: "p1",
          name: "Stockfish",
          color: "w",
          type: "engine",
          difficulty: 5,
        },
        b: { id: "p2", name: "Human", color: "b", type: "human" },
      },
    };
    const session = createGameSession(config);

    const { result } = renderHook(() =>
      useEngineOpponent({
        sessionController: session,
        sessionState: session.getState(),
        engineService,
      })
    );

    // Engine should execute White opening move
    await waitFor(() => {
      expect(session.getState().turn).toBe("b");
    });

    const history = session.getHistory();
    expect(history).toHaveLength(1);
    expect(history[0]?.from).toBe("d2");
    expect(history[0]?.to).toBe("d4");
    expect(result.current.isEngineThinking).toBe(false);
  });

  it("passes correct difficulty preset parameters to the engine service (TC-HVC-10)", async () => {
    const config: GameSessionConfig = {
      mode: "human_vs_engine",
      players: {
        w: { id: "p1", name: "Human", color: "w", type: "human" },
        b: {
          id: "p2",
          name: "Stockfish Master",
          color: "b",
          type: "engine",
          difficulty: 8,
        },
      },
    };
    const session = createGameSession(config);

    const { rerender } = renderHook(
      ({ state }) =>
        useEngineOpponent({
          sessionController: session,
          sessionState: state,
          engineService,
        }),
      {
        initialProps: { state: session.getState() },
      }
    );

    act(() => {
      session.makeMove({ from: "e2", to: "e4" });
    });

    rerender({ state: session.getState() });

    await waitFor(() => {
      const searchRequests = mockBridge
        .getRequests()
        .filter((r) => r.type === "SEARCH");
      expect(searchRequests.length).toBeGreaterThan(0);
      const search = searchRequests[0];
      if (search?.type === "SEARCH") {
        expect(search.request.skillLevel).toBe(20);
        expect(search.request.depth).toBe(22);
        expect(search.request.movetimeMs).toBe(5000);
      }
    });
  });

  it("cancelThinking cancels active search cleanly without throwing (TC-HVC-06)", async () => {
    mockBridge.setAutoRespondBestMove(false); // Engine does not respond automatically

    const config: GameSessionConfig = {
      mode: "human_vs_engine",
      players: {
        w: { id: "p1", name: "Human", color: "w", type: "human" },
        b: {
          id: "p2",
          name: "Stockfish",
          color: "b",
          type: "engine",
        },
      },
    };
    const session = createGameSession(config);

    const { result, rerender } = renderHook(
      ({ state }) =>
        useEngineOpponent({
          sessionController: session,
          sessionState: state,
          engineService,
        }),
      {
        initialProps: { state: session.getState() },
      }
    );

    act(() => {
      session.makeMove({ from: "e2", to: "e4" });
    });

    rerender({ state: session.getState() });

    expect(result.current.isEngineThinking).toBe(true);

    await act(async () => {
      await result.current.cancelThinking();
    });

    expect(result.current.isEngineThinking).toBe(false);
  });
});

/**
 * Phase 13 · Sprint 31: Computer vs Computer
 * Reference: docs/testing/test_cases_catalog_P13_S31.md
 */
describe("useEngineOpponent with two engines (P13-S31)", () => {
  // Back-rank fixture: Black plays ...Nb3, then White mates with Re8#.
  const BOTH_SIDES_FEN = "6k1/5ppp/4R3/8/8/8/8/n5K1 b - - 0 1";

  let mockBridge: MockEngineWorkerBridge;
  let engineService: EngineServiceImpl;

  beforeEach(() => {
    vi.useFakeTimers();
    mockBridge = new MockEngineWorkerBridge({
      autoRespondReady: true,
      autoRespondBestMove: false,
    });
    engineService = new EngineServiceImpl(mockBridge);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function engineVsEngine(
    initialFen?: string,
    levels: { w: number; b: number } = { w: 4, b: 4 }
  ): IGameSessionController {
    return createGameSession(
      resolveNewGameSession({
        mode: "engine_vs_engine",
        player1Name: "",
        player2Name: "",
        player1Color: "w",
        initialFen,
        whiteDifficulty: levels.w,
        blackDifficulty: levels.b,
      }).config
    );
  }

  /** Feeds the hook live session state, as the app does. */
  function renderLive(
    session: IGameSessionController,
    initial: { paused?: boolean; moveDelayMs?: number } = {}
  ) {
    return renderHook(
      (props: { paused?: boolean; moveDelayMs?: number }) => {
        const [state, setState] = useState(() => session.getState());
        useEffect(() => session.subscribe(setState), []);
        return useEngineOpponent({
          sessionController: session,
          sessionState: state,
          engineService,
          paused: props.paused,
          moveDelayMs: props.moveDelayMs,
        });
      },
      { initialProps: initial }
    );
  }

  /** Lets timers run and promises settle. */
  async function advance(ms = 0): Promise<void> {
    await act(async () => {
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

  function answerLastSearch(uciMove: string): void {
    const last = searches().at(-1);
    if (!last) throw new Error("no search to answer");
    act(() => {
      mockBridge.respondBestMove(last.request.searchToken, uciMove);
    });
  }

  it("TC-P13S31-03: each side searches at its own level and the game plays on to checkmate", async () => {
    mockBridge.setAutoRespondBestMove((req) =>
      req.type === "SEARCH" && req.request.fen.split(" ")[1] === "b"
        ? "a1b3"
        : "e6e8"
    );
    const session = engineVsEngine(BOTH_SIDES_FEN, { w: 2, b: 7 });
    renderLive(session);

    for (let i = 0; i < 10 && !session.getState().isGameOver; i++) {
      await advance();
    }

    const state = session.getState();
    expect(state.moveHistory.map((m) => m.san)).toEqual(["Nb3", "Re8#"]);
    expect(state.isCheckmate).toBe(true);
    expect(searches().map((s) => s.request.skillLevel)).toEqual([
      getEngineDifficultyConfig(7).skillLevel,
      getEngineDifficultyConfig(2).skillLevel,
    ]);
  });

  it("TC-P13S31-04: paused starts no search, cancels a running one without playing it, and resuming searches the same position", async () => {
    const session = engineVsEngine(BOTH_SIDES_FEN);
    const { rerender, result } = renderLive(session, { paused: true });
    await advance(5_000);
    expect(searches()).toHaveLength(0);

    rerender({ paused: false });
    await advance();
    expect(searches()).toHaveLength(1);
    expect(result.current.isEngineThinking).toBe(true);
    const running = searches()[0]!;

    rerender({ paused: true });
    await advance();
    expect(mockBridge.getRequests().at(-1)?.type).toBe("STOP");
    expect(result.current.isEngineThinking).toBe(false);

    // The cancelled search's answer arrives late: nothing is played.
    act(() => {
      mockBridge.respondBestMove(running.request.searchToken, "a1b3");
    });
    await advance(5_000);
    expect(session.getState().moveHistory).toHaveLength(0);
    expect(searches()).toHaveLength(1);

    rerender({ paused: false });
    await advance();
    expect(searches()).toHaveLength(2);
    expect(searches()[1]!.request.fen).toBe(running.request.fen);
    answerLastSearch("a1b3");
    await advance();
    expect(session.getState().moveHistory.map((m) => m.san)).toEqual(["Nb3"]);
  });

  it("TC-P13S31-05: no move comes before the delay; a new delay applies from the next move", async () => {
    mockBridge.setAutoRespondBestMove((req) =>
      req.type === "SEARCH" && req.request.fen.split(" ")[1] === "b"
        ? "a1b3"
        : "e6e8"
    );
    const session = engineVsEngine(BOTH_SIDES_FEN);
    const { rerender } = renderLive(session, { moveDelayMs: 1_000 });

    await advance(999);
    expect(searches()).toHaveLength(0);
    expect(session.getState().moveHistory).toHaveLength(0);

    // Changing the speed mid-wait keeps this move's delay.
    rerender({ moveDelayMs: 2_000 });
    await advance(1);
    expect(session.getState().moveHistory.map((m) => m.san)).toEqual(["Nb3"]);

    // The next move waits for the new delay.
    await advance(1_999);
    expect(session.getState().moveHistory).toHaveLength(1);
    await advance(1);
    expect(session.getState().moveHistory.map((m) => m.san)).toEqual([
      "Nb3",
      "Re8#",
    ]);
  });

  it("TC-P13S31-06: a search that ends after a new game, after game over or after a pause plays nothing", async () => {
    // After a new game.
    const session = engineVsEngine(BOTH_SIDES_FEN);
    renderLive(session);
    await advance();
    const oldGameSearch = searches().at(-1)!;
    act(() => {
      session.reset(
        resolveNewGameSession({
          mode: "engine_vs_engine",
          player1Name: "",
          player2Name: "",
          player1Color: "w",
        }).config
      );
    });
    await advance();
    act(() => {
      mockBridge.respondBestMove(oldGameSearch.request.searchToken, "a1b3");
    });
    await advance();
    expect(session.getState().moveHistory).toHaveLength(0);
    expect(session.getState().position.fen.startsWith("rnbqkbnr/")).toBe(true);

    // After game over: the side to move resigns while its engine searches.
    const over = engineVsEngine(BOTH_SIDES_FEN);
    renderLive(over);
    await advance();
    const lastSearch = searches().at(-1)!;
    act(() => {
      over.resign("b");
    });
    act(() => {
      mockBridge.respondBestMove(lastSearch.request.searchToken, "a1b3");
    });
    await advance(5_000);
    expect(over.getState().isGameOver).toBe(true);
    expect(over.getState().moveHistory).toHaveLength(0);
  });

  it("TC-P13S31-14: after a cancel, restartTurn searches an unchanged position again and the cancelled answer plays nothing", async () => {
    const session = engineVsEngine(BOTH_SIDES_FEN);
    const { result } = renderLive(session, { moveDelayMs: 1_000 });
    await advance(1_000);
    expect(searches()).toHaveLength(1);
    const cancelled = searches()[0]!;

    // The position is loaded again exactly as it was: same game, FEN and turn.
    await act(async () => {
      await result.current.cancelThinking();
      expect(session.loadFen(BOTH_SIDES_FEN).success).toBe(true);
      result.current.restartTurn();
    });
    expect(mockBridge.getRequests().at(-1)?.type).toBe("STOP");
    act(() => {
      mockBridge.respondBestMove(cancelled.request.searchToken, "a1b3");
    });
    await advance(999);
    expect(session.getState().moveHistory).toHaveLength(0);
    expect(searches()).toHaveLength(1);

    // The new turn waits its delay, then searches the same position.
    await advance(1);
    expect(searches()).toHaveLength(2);
    expect(searches()[1]!.request.fen).toBe(cancelled.request.fen);
    answerLastSearch("a1b3");
    await advance();
    expect(session.getState().moveHistory.map((m) => m.san)).toEqual(["Nb3"]);
  });

  it("TC-P13S31-15: a search cancelled by a pause does not show as thinking while the next turn waits its delay", async () => {
    const session = engineVsEngine(BOTH_SIDES_FEN);
    const { rerender, result } = renderLive(session, { moveDelayMs: 1_000 });
    await advance(1_000);
    expect(searches()).toHaveLength(1);
    expect(result.current.isEngineThinking).toBe(true);

    rerender({ paused: true, moveDelayMs: 1_000 });
    await advance();
    expect(mockBridge.getRequests().at(-1)?.type).toBe("STOP");

    rerender({ paused: false, moveDelayMs: 1_000 });
    await advance(300);
    expect(result.current.isEngineThinking).toBe(false);
    await advance(699);
    expect(result.current.isEngineThinking).toBe(false);
    expect(searches()).toHaveLength(1);

    await advance(1);
    expect(searches()).toHaveLength(2);
    expect(result.current.isEngineThinking).toBe(true);
  });
});

describe("useEngineOpponent with Elo opponents (TC-P13S37-13)", () => {
  let mockBridge: MockEngineWorkerBridge;
  let engineService: EngineServiceImpl;

  beforeEach(() => {
    mockBridge = new MockEngineWorkerBridge({
      autoRespondReady: true,
      autoRespondBestMove: "e7e5",
    });
    engineService = new EngineServiceImpl(mockBridge);
    setSharedEngineService(engineService);
  });

  function eloGame(
    elo: number,
    timeControl?: GameSessionConfig["timeControl"]
  ): IGameSessionController {
    return createGameSession({
      mode: "human_vs_engine",
      ...(timeControl ? { timeControl } : {}),
      players: {
        w: { id: "p1", name: "Human", color: "w", type: "human" },
        b: { id: "p2", name: "Stockfish", color: "b", type: "engine", elo },
      },
    });
  }

  it("an Elo player with no level sends its Elo, never Level 3's skill", async () => {
    const session = eloGame(1800);
    const { rerender } = renderHook(
      ({ state }) =>
        useEngineOpponent({
          sessionController: session,
          sessionState: state,
          engineService,
        }),
      { initialProps: { state: session.getState() } }
    );
    act(() => {
      session.makeMove({ from: "e2", to: "e4" });
    });
    rerender({ state: session.getState() });
    await waitFor(() => {
      expect(session.getState().turn).toBe("w");
    });

    const searches = mockBridge
      .getRequests()
      .filter(
        (r): r is Extract<EngineWorkerRequest, { type: "SEARCH" }> =>
          r.type === "SEARCH"
      );
    expect(searches).toHaveLength(1);
    expect(searches[0]?.request.elo).toBe(1800);
    expect(searches[0]?.request.skillLevel).toBeUndefined();
    expect(searches[0]?.request.depth).toBe(4);
    expect(searches[0]?.request.movetimeMs).toBe(2000);
  });

  it("waits at least 300 ms before a quick Elo reply in an untimed game", async () => {
    const session = eloGame(1400);
    const { rerender } = renderHook(
      ({ state }) =>
        useEngineOpponent({
          sessionController: session,
          sessionState: state,
          engineService,
        }),
      { initialProps: { state: session.getState() } }
    );
    const started = Date.now();
    act(() => {
      session.makeMove({ from: "e2", to: "e4" });
    });
    rerender({ state: session.getState() });
    await waitFor(
      () => {
        expect(session.getState().turn).toBe("w");
      },
      { timeout: 2000 }
    );
    expect(Date.now() - started).toBeGreaterThanOrEqual(290);
  });

  it("does not wait in a timed game", async () => {
    const session = eloGame(1400, {
      type: "blitz",
      initialMs: 300_000,
      incrementMs: 0,
    });
    const { rerender } = renderHook(
      ({ state }) =>
        useEngineOpponent({
          sessionController: session,
          sessionState: state,
          engineService,
          clockRemainingMs: 300_000,
        }),
      { initialProps: { state: session.getState() } }
    );
    const started = Date.now();
    act(() => {
      session.makeMove({ from: "e2", to: "e4" });
    });
    rerender({ state: session.getState() });
    await waitFor(() => {
      expect(session.getState().turn).toBe("w");
    });
    expect(Date.now() - started).toBeLessThan(250);
  });
});

describe("useEngineOpponent cancelThinking on a shared engine (P13-S37)", () => {
  it("leaves another search running when the opponent is not searching", async () => {
    const bridge = new MockEngineWorkerBridge({
      autoRespondReady: true,
      autoRespondBestMove: false,
    });
    const service = new EngineServiceImpl(bridge);
    setSharedEngineService(service);
    await service.init();

    const session = createGameSession({
      mode: "human_vs_engine",
      players: {
        w: { id: "p1", name: "Human", color: "w", type: "human" },
        b: {
          id: "p2",
          name: "Stockfish",
          color: "b",
          type: "engine",
          elo: 1600,
        },
      },
    });
    const { result } = renderHook(() =>
      useEngineOpponent({
        sessionController: session,
        sessionState: session.getState(),
        engineService: service,
      })
    );

    // The evaluation bar's search, on the human's turn.
    const evaluation = service
      .searchBestMove({
        fen: session.exportFen(),
        movetimeMs: 700,
        skillLevel: 20,
      })
      .then(() => null)
      .catch((err: unknown) => err);
    expect(service.state).toBe("thinking");

    await act(async () => {
      await result.current.cancelThinking();
    });

    expect(service.state).toBe("thinking");
    expect(bridge.getRequests().some((r) => r.type === "STOP")).toBe(false);

    await act(async () => {
      await service.cancelSearch();
    });
    expect(await evaluation).toBeInstanceOf(EngineSearchCancelledError);
  });
});

describe("Random moves at the lowest levels (TC-P13S37-15)", () => {
  const e7e5 = { from: "e7", to: "e5" } as const;
  const legal = [
    { from: "a7", to: "a6" },
    { from: "b7", to: "b6" },
    { from: "c7", to: "c6" },
  ] as const;

  it("plays Stockfish's move when the rate is 0 or the draw misses", () => {
    expect(chooseLevelMove(e7e5, 0, legal, () => 0)).toEqual(e7e5);
    expect(chooseLevelMove(e7e5, 0.1, legal, () => 0.1)).toEqual(e7e5);
    expect(chooseLevelMove(e7e5, 0.1, [], () => 0)).toEqual(e7e5);
  });

  it("plays a random legal move when the draw hits", () => {
    const draws = [0.05, 0.7];
    const next = (): number => draws.shift() ?? 0;
    expect(chooseLevelMove(e7e5, 0.1, legal, next)).toEqual(legal[2]);
    expect(chooseLevelMove(null, 1, legal, () => 0.999999)).toEqual(legal[2]);
  });

  let mockBridge: MockEngineWorkerBridge;
  let engineService: EngineServiceImpl;

  beforeEach(() => {
    mockBridge = new MockEngineWorkerBridge({
      autoRespondReady: true,
      autoRespondBestMove: "e7e5",
    });
    engineService = new EngineServiceImpl(mockBridge);
    setSharedEngineService(engineService);
  });

  const randomLevel = DIFFICULTY_PRESETS.find((p) => p.randomMoveRate > 0);

  function blackComputer(
    strength: { difficulty: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 } | { elo: number }
  ): IGameSessionController {
    return createGameSession({
      mode: "human_vs_engine",
      players: {
        w: { id: "p1", name: "Human", color: "w", type: "human" },
        b: {
          id: "p2",
          name: "Stockfish",
          color: "b",
          type: "engine",
          ...strength,
        },
      },
    });
  }

  async function replyAfterE4(
    session: IGameSessionController,
    random: () => number
  ): Promise<string | undefined> {
    const { rerender } = renderHook(
      ({ state }) =>
        useEngineOpponent({
          sessionController: session,
          sessionState: state,
          engineService,
          random,
        }),
      { initialProps: { state: session.getState() } }
    );
    act(() => {
      session.makeMove({ from: "e2", to: "e4" });
    });
    rerender({ state: session.getState() });
    await waitFor(() => {
      expect(session.getState().turn).toBe("w");
    });
    const history = session.getState().moveHistory;
    return history[history.length - 1]?.lan;
  }

  it("a level with random moves plays the drawn legal move in place of Stockfish's", async () => {
    expect(randomLevel).toBeDefined();
    const session = blackComputer({ difficulty: randomLevel!.level });
    // First draw: below any rate above 0. Second draw: the first legal move.
    const draws = [0, 0];
    const lan = await replyAfterE4(session, () => draws.shift() ?? 0.99);
    expect(lan).not.toBe("e7e5");
    expect(lan).toMatch(/^[a-h][1-8][a-h][1-8]/);
  });

  it("the same level plays Stockfish's move when the draw misses", async () => {
    const session = blackComputer({ difficulty: randomLevel!.level });
    expect(await replyAfterE4(session, () => 0.999)).toBe("e7e5");
  });

  it("an Elo player never plays a random move", async () => {
    const session = blackComputer({ elo: 1400 });
    expect(await replyAfterE4(session, () => 0)).toBe("e7e5");
  });

  it("Level 4 and above never play random moves", () => {
    for (const preset of DIFFICULTY_PRESETS.filter((p) => p.level >= 4)) {
      expect(preset.randomMoveRate).toBe(0);
    }
  });
});
