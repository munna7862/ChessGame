import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import App from "../../../App";
import { MockEngineWorkerBridge } from "../../engine/MockEngineWorkerBridge";
import { EngineServiceImpl } from "../../engine/EngineServiceImpl";
import { setSharedEngineService } from "../../engine/useEngineOpponent";
import type { EngineWorkerRequest } from "../../engine/types";
import { EVAL_DEBOUNCE_MS } from "../../engine/usePositionEvaluation";
import { GameAnalysisPanel } from "../GameAnalysisPanel";
import {
  buildGameAnalysis,
  type GameAnalysisReport,
} from "../moveClassification";

type SearchRequest = Extract<EngineWorkerRequest, { type: "SEARCH" }>;

const REPORT = buildGameAnalysis(
  [
    {
      san: "f3",
      lan: "f2f3",
      beforeFen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    },
    {
      san: "e5",
      lan: "e7e5",
      beforeFen: "rnbqkbnr/pppppppp/8/8/8/5P2/PPPPP1PP/RNBQKBNR b KQkq - 0 1",
    },
    {
      san: "g4",
      lan: "g2g4",
      beforeFen: "rnbqkbnr/pppp1ppp/8/4p3/8/5P2/PPPPP1PP/RNBQKBNR w KQkq - 0 2",
    },
  ],
  [
    {
      score: { kind: "cp", value: 30 },
      bestMoveUci: "e2e4",
      bestMoveSan: "e4",
    },
    {
      score: { kind: "cp", value: -60 },
      bestMoveUci: "e7e5",
      bestMoveSan: "e5",
    },
    {
      score: { kind: "cp", value: -90 },
      bestMoveUci: "e2e4",
      bestMoveSan: "e4",
    },
    { score: { kind: "mate", winner: "b", moves: 1 } },
  ]
) as GameAnalysisReport;

describe("Game analysis panel (TC-P13S03-12 to -13)", () => {
  const baseProps = {
    analysed: 0,
    total: 4,
    report: null,
    whiteName: "Alice",
    blackName: "Bob",
    onStart: vi.fn(),
    onCancel: vi.fn(),
    onSelectPly: vi.fn(),
  };

  it("TC-P13S03-12: offers to start, shows progress with a cancel button, and explains a failure", () => {
    const { rerender } = render(
      <GameAnalysisPanel {...baseProps} status="idle" />
    );
    fireEvent.click(screen.getByTestId("btn-analyze-game"));
    expect(baseProps.onStart).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("btn-analyze-game")).toHaveTextContent(
      "Analyze game"
    );

    rerender(
      <GameAnalysisPanel {...baseProps} status="running" analysed={2} />
    );
    expect(screen.getByTestId("analysis-progress")).toHaveAttribute(
      "value",
      "2"
    );
    expect(screen.getByTestId("analysis-progress-text")).toHaveTextContent(
      "Analyzing position 3 of 4"
    );
    fireEvent.click(screen.getByTestId("btn-cancel-analysis"));
    expect(baseProps.onCancel).toHaveBeenCalledTimes(1);

    rerender(<GameAnalysisPanel {...baseProps} status="error" />);
    expect(screen.getByTestId("analysis-error")).toBeInTheDocument();
    expect(screen.getByTestId("btn-analyze-game")).toHaveTextContent(
      "Analyze again"
    );
  });

  it("TC-P13S03-13: lists accuracy per player and each marked move, which jumps to that move", () => {
    const onSelectPly = vi.fn();
    render(
      <GameAnalysisPanel
        {...baseProps}
        status="done"
        analysed={4}
        report={REPORT}
        activePlyIndex={2}
        onSelectPly={onSelectPly}
      />
    );
    expect(screen.getByTestId("analysis-row-w")).toHaveTextContent("Alice");
    expect(screen.getByTestId("analysis-accuracy-b")).toHaveTextContent(
      "100.0%"
    );
    expect(screen.getByTestId("analysis-inaccuracies-w")).toHaveTextContent(
      "1"
    );
    expect(screen.getByTestId("analysis-blunders-w")).toHaveTextContent("1");
    expect(screen.getByTestId("analysis-blunders-b")).toHaveTextContent("0");

    const blunder = screen.getByTestId("analysis-move-2");
    expect(blunder).toHaveTextContent("2. g4??");
    expect(blunder).toHaveTextContent("Blunder");
    expect(blunder).toHaveAttribute("aria-current", "step");
    expect(screen.getByTestId("analysis-best-2")).toHaveTextContent("Best: e4");
    expect(screen.getByTestId("analysis-move-0")).toHaveTextContent("1. f3?!");
    expect(screen.queryByTestId("analysis-move-1")).toBeNull();

    fireEvent.click(blunder);
    expect(onSelectPly).toHaveBeenCalledWith(2);
  });
});

describe("Game analysis in the app (TC-P13S03-14 to -15)", () => {
  let bridge: MockEngineWorkerBridge;
  let engine: EngineServiceImpl;

  const searches = (): SearchRequest[] =>
    bridge.getRequests().filter((r): r is SearchRequest => r.type === "SEARCH");

  const advance = async (ms: number) => {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(ms);
    });
  };

  const play = (from: string, to: string) => {
    fireEvent.click(screen.getByTestId(`board-square-${from}`));
    fireEvent.click(screen.getByTestId(`board-square-${to}`));
  };

  const answer = async (scoreCp: number, bestMove: string) => {
    const token = searches().at(-1)?.request.searchToken ?? "";
    await act(async () => {
      bridge.respondSearchInfo({ searchToken: token, depth: 12, scoreCp });
      bridge.respondBestMove(token, bestMove);
      await vi.advanceTimersByTimeAsync(0);
    });
  };

  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
    bridge = new MockEngineWorkerBridge({
      autoRespondReady: true,
      autoRespondBestMove: false,
    });
    engine = new EngineServiceImpl(bridge);
    setSharedEngineService(engine);
  });

  afterEach(() => {
    // Unmount before disposing, so no hook reacts to the disposal outside act.
    cleanup();
    setSharedEngineService(null);
    engine.dispose();
    vi.useRealTimers();
  });

  it("TC-P13S03-14: a two-player game can be analysed; a marked move opens that position for review", async () => {
    render(<App />);
    expect(screen.queryByTestId("game-analysis-panel")).toBeNull();

    play("e2", "e4");
    play("e7", "e5");
    play("g1", "f3");
    const panel = screen.getByTestId("game-analysis-panel");
    expect(panel).toHaveAttribute("data-status", "idle");

    fireEvent.click(screen.getByTestId("btn-analyze-game"));
    await advance(0);
    expect(panel).toHaveAttribute("data-status", "running");
    await answer(30, "e2e4"); // start
    await answer(-25, "c7c5"); // after 1. e4: the engine prefers 1...c5
    await answer(400, "g1f3"); // after 1...e5: White is much better
    await answer(-400, "b8c6"); // after 2. Nf3, Black to move
    expect(panel).toHaveAttribute("data-status", "done");
    expect(searches()).toHaveLength(4);
    expect(screen.queryByTestId("analysis-move-2")).toBeNull();

    // 1...e5 lost about 28 points of Black's winning chances: a blunder.
    const marked = screen.getByTestId("analysis-move-1");
    expect(marked).toHaveTextContent("1... e5??");
    expect(screen.getByTestId("analysis-best-1")).toHaveTextContent("Best: c5");
    fireEvent.click(marked);
    expect(screen.getByTestId("btn-jump-to-live")).toBeInTheDocument();
    expect(marked).toHaveAttribute("aria-current", "step");

    // A new move makes the report stale.
    fireEvent.click(screen.getByTestId("btn-jump-to-live"));
    play("b8", "c6");
    expect(screen.getByTestId("game-analysis-panel")).toHaveAttribute(
      "data-status",
      "idle"
    );
  });

  it("TC-P13S03-15: the evaluation bar waits during analysis, and a game in progress against the engine offers none", async () => {
    render(<App />);
    fireEvent.click(screen.getByTestId("btn-open-settings"));
    fireEvent.click(screen.getByTestId("tab-gameplay"));
    fireEvent.click(screen.getByTestId("switch-eval-bar"));
    fireEvent.click(screen.getByTestId("btn-done-settings"));

    play("e2", "e4");
    play("e7", "e5");
    await advance(EVAL_DEBOUNCE_MS);
    const evalSearches = searches().length;
    expect(evalSearches).toBe(1);

    fireEvent.click(screen.getByTestId("btn-analyze-game"));
    await advance(0);
    expect(screen.getByTestId("evaluation-bar")).toHaveAttribute(
      "data-status",
      "paused"
    );
    // The evaluation search was replaced by the first analysis search.
    expect(bridge.getRequests().some((r) => r.type === "STOP")).toBe(true);
    expect(searches()).toHaveLength(evalSearches + 1);
    await advance(EVAL_DEBOUNCE_MS * 2);
    expect(searches()).toHaveLength(evalSearches + 1);

    fireEvent.click(screen.getByTestId("btn-reset-game"));
    fireEvent.click(screen.getByTestId("mode-human-vs-engine"));
    fireEvent.click(screen.getByTestId("btn-submit-new-game"));
    play("e2", "e4");
    expect(screen.queryByTestId("game-analysis-panel")).toBeNull();
  });
});
