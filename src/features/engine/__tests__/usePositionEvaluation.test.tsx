import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { MockEngineWorkerBridge } from "../MockEngineWorkerBridge";
import { EngineServiceImpl } from "../EngineServiceImpl";
import type { EngineWorkerRequest } from "../types";
import {
  usePositionEvaluation,
  EVAL_DEBOUNCE_MS,
  EVAL_MOVETIME_MS,
  EVAL_WATCHDOG_GRACE_MS,
  type UsePositionEvaluationOptions,
} from "../usePositionEvaluation";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const AFTER_E4 = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1";
const AFTER_E4_E5 =
  "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2";
const FOOLS_MATE =
  "rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3";
const STALEMATE = "7k/5Q2/6K1/8/8/8/8/8 b - - 0 1";

type SearchRequest = Extract<EngineWorkerRequest, { type: "SEARCH" }>;

describe("Phase 12 · Sprint 05B: usePositionEvaluation with MockEngineWorkerBridge (TC-P12S05B-09 to -16)", () => {
  let bridge: MockEngineWorkerBridge;
  let engine: EngineServiceImpl;

  const searches = (): SearchRequest[] =>
    bridge.getRequests().filter((r): r is SearchRequest => r.type === "SEARCH");
  const stops = (): number =>
    bridge.getRequests().filter((r) => r.type === "STOP").length;
  const lastToken = (): string => {
    const last = searches().at(-1);
    if (!last) throw new Error("no search posted");
    return last.request.searchToken;
  };

  const renderEval = (initial: Partial<UsePositionEvaluationOptions>) =>
    renderHook(
      (props: Partial<UsePositionEvaluationOptions>) =>
        usePositionEvaluation({
          fen: START,
          enabled: true,
          paused: false,
          engineService: engine,
          ...props,
        }),
      { initialProps: initial }
    );

  const advance = async (ms: number) => {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(ms);
    });
  };

  beforeEach(() => {
    vi.useFakeTimers();
    bridge = new MockEngineWorkerBridge({
      autoRespondReady: true,
      autoRespondBestMove: false,
    });
    engine = new EngineServiceImpl(bridge);
  });

  afterEach(() => {
    // Unmount before disposing, so no hook reacts to the disposal outside act.
    cleanup();
    engine.dispose();
    vi.useRealTimers();
  });

  it("TC-P12S05B-09: does nothing while the setting is off", async () => {
    const { result } = renderEval({ enabled: false });
    await advance(2000);
    expect(searches()).toHaveLength(0);
    expect(engine.state).toBe("idle");
    expect(result.current).toEqual({
      score: null,
      depth: null,
      status: "off",
      lines: [],
    });
  });

  it("TC-P12S05B-10: debounces rapid scrubbing to one search for the settled position", async () => {
    const { result, rerender } = renderEval({ fen: START });
    await advance(100);
    rerender({ fen: AFTER_E4 });
    await advance(100);
    rerender({ fen: AFTER_E4_E5 });
    await advance(EVAL_DEBOUNCE_MS - 1);
    expect(searches()).toHaveLength(0);
    await advance(1);

    expect(searches()).toHaveLength(1);
    expect(searches()[0]?.request.fen).toBe(AFTER_E4_E5);
    expect(searches()[0]?.request.skillLevel).toBe(20);
    expect(result.current.status).toBe("analyzing");

    await act(async () => {
      bridge.respondSearchInfo({
        searchToken: lastToken(),
        depth: 9,
        scoreCp: 31,
      });
    });
    expect(result.current.score).toEqual({ kind: "cp", value: 31 });
    expect(result.current.depth).toBe(9);
    expect(result.current.status).toBe("analyzing");

    await act(async () => {
      bridge.respondSearchInfo({
        searchToken: lastToken(),
        depth: 14,
        scoreCp: 24,
      });
      bridge.respondBestMove(lastToken(), "g1f3");
    });
    expect(result.current).toEqual({
      score: { kind: "cp", value: 24 },
      depth: 14,
      status: "ready",
      // These info lines carry no moves, so no engine line is listed.
      lines: [],
    });
  });

  it("TC-P12S05B-11: cancels an in-flight search when the position changes and ignores its late output", async () => {
    const { result, rerender } = renderEval({ fen: START });
    await advance(EVAL_DEBOUNCE_MS);
    const firstToken = lastToken();
    expect(engine.state).toBe("thinking");

    rerender({ fen: AFTER_E4 });
    expect(stops()).toBe(1);
    expect(engine.state).toBe("ready");

    await act(async () => {
      bridge.respondSearchInfo({
        searchToken: firstToken,
        depth: 20,
        scoreCp: 900,
      });
      bridge.respondBestMove(firstToken, "e2e4");
    });
    expect(result.current.score).toBeNull();

    await advance(EVAL_DEBOUNCE_MS);
    expect(searches()).toHaveLength(2);
    expect(searches()[1]?.request.fen).toBe(AFTER_E4);
  });

  it("TC-P12S05B-12: reports scores from White's side when Black is to move", async () => {
    const { result } = renderEval({ fen: AFTER_E4 });
    await advance(EVAL_DEBOUNCE_MS);
    await act(async () => {
      bridge.respondSearchInfo({
        searchToken: lastToken(),
        depth: 12,
        scoreCp: 50,
      });
    });
    expect(result.current.score).toEqual({ kind: "cp", value: -50 });

    await act(async () => {
      bridge.respondSearchInfo({
        searchToken: lastToken(),
        depth: 13,
        mate: -4,
      });
      bridge.respondBestMove(lastToken(), "e7e5");
    });
    expect(result.current.score).toEqual({
      kind: "mate",
      winner: "w",
      moves: 4,
    });
    expect(result.current.status).toBe("ready");
  });

  it("TC-P12S05B-13: yields to the engine opponent: no search while paused, and pausing frees the engine at once", async () => {
    const { result, rerender } = renderEval({ fen: START, paused: true });
    await advance(2000);
    expect(searches()).toHaveLength(0);
    expect(result.current.status).toBe("paused");

    rerender({ fen: START, paused: false });
    await advance(EVAL_DEBOUNCE_MS);
    expect(searches()).toHaveLength(1);

    // Opponent's turn begins: the evaluation search is stopped in the same commit.
    rerender({ fen: AFTER_E4, paused: true });
    expect(stops()).toBe(1);
    expect(engine.state).toBe("ready");
    expect(result.current.status).toBe("paused");

    // The opponent can search immediately and gets its move.
    let opponentMove = "";
    const opponentSearch = engine
      .searchBestMove({ fen: AFTER_E4, skillLevel: 5 })
      .then((r) => {
        opponentMove = r.bestMoveUci;
      });
    await act(async () => {
      bridge.respondBestMove(lastToken(), "e7e5");
      await opponentSearch;
    });
    expect(opponentMove).toBe("e7e5");
    await advance(2000);
    expect(searches()).toHaveLength(2);
  });

  it("TC-P12S05B-14: scores checkmate and stalemate locally without searching", async () => {
    const { result, rerender } = renderEval({ fen: FOOLS_MATE });
    await advance(2000);
    expect(searches()).toHaveLength(0);
    expect(result.current.status).toBe("terminal");
    expect(result.current.score).toEqual({
      kind: "mate",
      winner: "b",
      moves: 0,
    });

    rerender({ fen: STALEMATE });
    expect(result.current.score).toEqual({ kind: "cp", value: 0 });
    await advance(2000);
    expect(searches()).toHaveLength(0);
  });

  it("TC-P12S05B-15: stops a search that never answers and keeps the depth reached", async () => {
    const { result } = renderEval({ fen: START });
    await advance(EVAL_DEBOUNCE_MS);
    await act(async () => {
      bridge.respondSearchInfo({
        searchToken: lastToken(),
        depth: 7,
        scoreCp: 18,
      });
    });
    await advance(EVAL_MOVETIME_MS + EVAL_WATCHDOG_GRACE_MS);
    expect(stops()).toBe(1);
    expect(engine.state).toBe("ready");
    expect(result.current).toEqual({
      score: { kind: "cp", value: 18 },
      depth: 7,
      status: "ready",
      lines: [],
    });
  });

  it("TC-P12S05B-16: reports an error when the engine crashes mid-search", async () => {
    const { result } = renderEval({ fen: START });
    await advance(EVAL_DEBOUNCE_MS);
    await act(async () => {
      bridge.simulateWorkerCrash("worker exploded");
    });
    expect(result.current.status).toBe("error");
  });
});
