import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { createChessAdapter } from "../../../domain/chess/adapters/chessJsAdapter";
import type { Move } from "../../../domain/chess/types";
import { MockEngineWorkerBridge } from "../../engine/MockEngineWorkerBridge";
import { EngineServiceImpl } from "../../engine/EngineServiceImpl";
import type { EngineWorkerRequest } from "../../engine/types";
import { parseUciMoveToInput } from "../../engine/uciProtocol";
import {
  EVAL_SKILL_LEVEL,
  EVAL_WATCHDOG_GRACE_MS,
} from "../../engine/usePositionEvaluation";
import {
  ANALYSIS_MOVETIME_MS,
  useGameAnalysis,
  type UseGameAnalysisOptions,
} from "../useGameAnalysis";

type SearchRequest = Extract<EngineWorkerRequest, { type: "SEARCH" }>;

/** Plays moves given as UCI ("e2e4") from the starting position. */
function playMoves(ucis: readonly string[]): Move[] {
  const adapter = createChessAdapter();
  return ucis.map((uci) => {
    const input = parseUciMoveToInput(uci);
    const result = input ? adapter.makeMove(input) : null;
    if (!result || !result.success) throw new Error(`illegal ${uci}`);
    return result.data;
  });
}

const FOOLS_MATE = playMoves(["f2f3", "e7e5", "g2g4", "d8h4"]);
const OPEN_GAME = playMoves(["e2e4", "e7e5"]);

describe("Post-game analysis hook (TC-P13S03-07 to -11)", () => {
  let bridge: MockEngineWorkerBridge;
  let engine: EngineServiceImpl;

  const searches = (): SearchRequest[] =>
    bridge.getRequests().filter((r): r is SearchRequest => r.type === "SEARCH");
  const stops = (): number =>
    bridge.getRequests().filter((r) => r.type === "STOP").length;

  const renderAnalysis = (initial: Partial<UseGameAnalysisOptions>) =>
    renderHook(
      (props: Partial<UseGameAnalysisOptions>) =>
        useGameAnalysis({
          moveHistory: FOOLS_MATE,
          available: true,
          engineService: engine,
          ...props,
        }),
      { initialProps: initial }
    );

  const flush = async () => {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
  };

  /** Answers the newest search with a score (side to move) and best move. */
  const answer = async (
    scoreCp: number | null,
    bestMove: string,
    mateIn?: number
  ) => {
    const token = searches().at(-1)?.request.searchToken ?? "";
    await act(async () => {
      bridge.respondSearchInfo({
        searchToken: token,
        depth: 12,
        ...(scoreCp !== null ? { scoreCp } : {}),
        ...(mateIn !== undefined ? { mate: mateIn } : {}),
      });
      bridge.respondBestMove(token, bestMove);
      await vi.advanceTimersByTimeAsync(0);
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
    engine.dispose();
    vi.useRealTimers();
  });

  it("TC-P13S03-07: searches each position in order and reports the moves", async () => {
    const { result } = renderAnalysis({});
    expect(result.current.status).toBe("idle");
    expect(result.current.total).toBe(5);

    act(() => result.current.start());
    expect(result.current.status).toBe("running");
    await flush();

    expect(searches()).toHaveLength(1);
    expect(searches()[0]?.request).toMatchObject({
      fen: FOOLS_MATE[0]?.beforeFen,
      skillLevel: EVAL_SKILL_LEVEL,
      movetimeMs: ANALYSIS_MOVETIME_MS,
    });

    await answer(30, "e2e4"); // start, White to move
    expect(result.current.analysed).toBe(1);
    await answer(60, "e7e5"); // after 1. f3, Black to move: +60 for Black
    await answer(-90, "e2e4"); // after 1...e5, White to move
    await answer(null, "d8h4", 1); // after 2. g4, Black mates in 1

    // The final position is checkmate and is scored without a search.
    expect(searches()).toHaveLength(4);
    expect(searches().map((s) => s.request.fen)).toEqual(
      FOOLS_MATE.slice(0, 4).map((move) => move.beforeFen)
    );
    expect(result.current.status).toBe("done");
    expect(result.current.analysed).toBe(5);
    expect(result.current.report?.moves.map((m) => m.quality)).toEqual([
      "inaccuracy",
      "good",
      "blunder",
      "good",
    ]);
    expect(result.current.report?.moves[2]?.bestMoveSan).toBe("e4");
  });

  it("TC-P13S03-08: a new move stops the running analysis and frees the engine", async () => {
    const { result, rerender } = renderAnalysis({ moveHistory: OPEN_GAME });
    act(() => result.current.start());
    await flush();
    expect(searches()).toHaveLength(1);
    expect(engine.state).toBe("thinking");

    rerender({ moveHistory: playMoves(["e2e4", "e7e5", "g1f3"]) });
    expect(stops()).toBe(1);
    expect(engine.state).toBe("ready");
    expect(result.current.status).toBe("idle");
    expect(result.current.report).toBeNull();
    expect(result.current.total).toBe(4);

    await flush();
    expect(searches()).toHaveLength(1);
  });

  it("TC-P13S03-09: losing availability or cancelling stops at once; a finished report goes stale with the game", async () => {
    const { result, rerender } = renderAnalysis({ moveHistory: OPEN_GAME });
    act(() => result.current.start());
    await flush();
    rerender({ moveHistory: OPEN_GAME, available: false });
    expect(engine.state).toBe("ready");
    expect(result.current.status).toBe("idle");

    rerender({ moveHistory: OPEN_GAME, available: true });
    act(() => result.current.start());
    await flush();
    act(() => result.current.cancel());
    expect(engine.state).toBe("ready");
    expect(result.current.status).toBe("idle");

    act(() => result.current.start());
    await flush();
    await answer(30, "e2e4");
    await answer(-30, "e7e5");
    await answer(30, "g1f3");
    expect(result.current.status).toBe("done");

    rerender({
      moveHistory: playMoves(["e2e4", "e7e5", "g1f3"]),
      available: true,
    });
    expect(result.current.status).toBe("idle");
    expect(result.current.report).toBeNull();
  });

  it("TC-P13S03-10: an engine that goes quiet ends the analysis with an error", async () => {
    const { result } = renderAnalysis({ moveHistory: OPEN_GAME });
    act(() => result.current.start());
    await flush();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(
        ANALYSIS_MOVETIME_MS + EVAL_WATCHDOG_GRACE_MS
      );
    });
    expect(stops()).toBe(1);
    expect(result.current.status).toBe("error");
    expect(result.current.report).toBeNull();
  });

  it("TC-P13S03-11: does nothing without moves or while unavailable", async () => {
    const empty = renderAnalysis({ moveHistory: [] });
    act(() => empty.result.current.start());
    await flush();
    expect(empty.result.current.status).toBe("idle");

    const blocked = renderAnalysis({ available: false });
    act(() => blocked.result.current.start());
    await flush();
    expect(blocked.result.current.status).toBe("idle");
    expect(searches()).toHaveLength(0);
  });
});
