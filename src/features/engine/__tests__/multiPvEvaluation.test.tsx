import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  act,
  cleanup,
  render,
  renderHook,
  screen,
} from "@testing-library/react";
import { MockEngineWorkerBridge } from "../MockEngineWorkerBridge";
import { EngineServiceImpl } from "../EngineServiceImpl";
import type { EngineWorkerRequest } from "../types";
import {
  usePositionEvaluation,
  clampMultiPv,
  EVAL_DEBOUNCE_MS,
  type EvaluationLine,
  type UsePositionEvaluationOptions,
} from "../usePositionEvaluation";
import { EngineLinesPanel } from "../EngineLinesPanel";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const AFTER_E4 = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1";

type SearchRequest = Extract<EngineWorkerRequest, { type: "SEARCH" }>;

describe("Multi-line evaluation hook (TC-P13S02-06 to -10)", () => {
  let bridge: MockEngineWorkerBridge;
  let engine: EngineServiceImpl;

  const searches = (): SearchRequest[] =>
    bridge.getRequests().filter((r): r is SearchRequest => r.type === "SEARCH");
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

  it("TC-P13S02-06: asks the engine for the requested number of lines", async () => {
    renderEval({ multiPv: 3 });
    await advance(EVAL_DEBOUNCE_MS);
    expect(searches()).toHaveLength(1);
    expect(searches()[0]?.request.multiPv).toBe(3);
  });

  it("TC-P13S02-07: keeps one line per rank, best first, and only rank 1 moves the score", async () => {
    const { result } = renderEval({ multiPv: 3 });
    await advance(EVAL_DEBOUNCE_MS);
    const token = lastToken();

    await act(async () => {
      bridge.respondSearchInfo({
        searchToken: token,
        depth: 10,
        scoreCp: 12,
        multipv: 2,
        pv: ["d2d4", "d7d5"],
      });
      bridge.respondSearchInfo({
        searchToken: token,
        depth: 10,
        scoreCp: 35,
        multipv: 1,
        pv: ["e2e4", "e7e5"],
      });
      bridge.respondSearchInfo({
        searchToken: token,
        depth: 10,
        scoreCp: 5,
        multipv: 3,
        pv: ["g1f3"],
      });
    });

    expect(result.current.score).toEqual({ kind: "cp", value: 35 });
    expect(result.current.depth).toBe(10);
    expect(result.current.lines.map((l) => [l.rank, l.pv[0]])).toEqual([
      [1, "e2e4"],
      [2, "d2d4"],
      [3, "g1f3"],
    ]);

    await act(async () => {
      bridge.respondSearchInfo({
        searchToken: token,
        depth: 11,
        scoreCp: 8,
        multipv: 2,
        pv: ["c2c4"],
      });
    });
    expect(result.current.lines).toHaveLength(3);
    expect(result.current.lines[1]).toEqual({
      rank: 2,
      score: { kind: "cp", value: 8 },
      depth: 11,
      pv: ["c2c4"],
    });
    expect(result.current.score).toEqual({ kind: "cp", value: 35 });
    expect(result.current.depth).toBe(10);
  });

  it("TC-P13S02-08: ignores lines beyond the requested count and lines without moves", async () => {
    const { result } = renderEval({ multiPv: 2 });
    await advance(EVAL_DEBOUNCE_MS);
    await act(async () => {
      bridge.respondSearchInfo({
        searchToken: lastToken(),
        depth: 9,
        scoreCp: 20,
        multipv: 3,
        pv: ["b1c3"],
      });
      bridge.respondSearchInfo({
        searchToken: lastToken(),
        depth: 9,
        scoreCp: 20,
        multipv: 1,
      });
    });
    expect(result.current.lines).toEqual([]);
    expect(result.current.score).toEqual({ kind: "cp", value: 20 });
  });

  it("TC-P13S02-09: scores lines from White's side and clears them for a new position", async () => {
    const { result, rerender } = renderEval({ fen: AFTER_E4, multiPv: 2 });
    await advance(EVAL_DEBOUNCE_MS);
    await act(async () => {
      bridge.respondSearchInfo({
        searchToken: lastToken(),
        depth: 8,
        scoreCp: 40,
        multipv: 1,
        pv: ["c7c5"],
      });
    });
    expect(result.current.lines[0]?.score).toEqual({ kind: "cp", value: -40 });

    rerender({ fen: START, multiPv: 2 });
    expect(result.current.lines).toEqual([]);
  });

  it("TC-P13S02-10: clamps the line count into the engine's range", () => {
    expect(clampMultiPv(0)).toBe(1);
    expect(clampMultiPv(3.9)).toBe(3);
    expect(clampMultiPv(9)).toBe(5);
    expect(clampMultiPv(Number.NaN)).toBe(1);
  });
});

describe("Engine lines panel (TC-P13S02-11 to -12)", () => {
  const lines: EvaluationLine[] = [
    {
      rank: 1,
      score: { kind: "cp", value: 35 },
      depth: 14,
      pv: ["e2e4", "e7e5", "g1f3"],
    },
    {
      rank: 2,
      score: { kind: "mate", winner: "b", moves: 3 },
      depth: 14,
      pv: ["f2f3"],
    },
  ];

  it("TC-P13S02-11: shows each line with its score and numbered moves", () => {
    render(
      <EngineLinesPanel
        fen={START}
        lines={lines}
        status="analyzing"
        lineCount={3}
      />
    );
    expect(screen.getByTestId("engine-lines-panel")).toHaveAttribute(
      "data-status",
      "analyzing"
    );
    expect(screen.getByTestId("engine-lines-status")).toHaveTextContent(
      "Depth 14"
    );
    expect(screen.getByTestId("engine-line-moves-1")).toHaveTextContent(
      "1. e4 e5 2. Nf3"
    );
    expect(screen.getByTestId("engine-line-score-1")).toHaveTextContent("+0.3");
    expect(screen.getByTestId("engine-line-moves-2")).toHaveTextContent(
      "1. f3"
    );
    expect(screen.getByTestId("engine-line-score-2").textContent).toBe("-M3");
    expect(screen.queryByTestId("engine-line-3")).toBeNull();
  });

  it("TC-P13S02-12: explains why no lines are shown", () => {
    const { rerender } = render(
      <EngineLinesPanel fen={START} lines={[]} status="paused" lineCount={1} />
    );
    expect(screen.getByTestId("engine-lines-status")).toHaveTextContent(
      "Paused while the engine plays"
    );
    expect(screen.getByTestId("engine-lines-empty")).toBeInTheDocument();

    rerender(
      <EngineLinesPanel fen={START} lines={[]} status="error" lineCount={1} />
    );
    expect(screen.getByTestId("engine-lines-status")).toHaveTextContent(
      "Engine unavailable"
    );

    rerender(
      <EngineLinesPanel
        fen={START}
        lines={[]}
        status="terminal"
        lineCount={1}
      />
    );
    expect(screen.getByTestId("engine-lines-status")).toHaveTextContent(
      "Game over: no moves to analyze"
    );
  });
});
