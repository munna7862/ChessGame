import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import App from "../../../App";
import { MockEngineWorkerBridge } from "../MockEngineWorkerBridge";
import { EngineServiceImpl } from "../EngineServiceImpl";
import { setSharedEngineService } from "../useEngineOpponent";
import type { EngineWorkerRequest } from "../types";
import { EVAL_DEBOUNCE_MS, EVAL_SKILL_LEVEL } from "../usePositionEvaluation";
import { DEFAULT_STORAGE_KEY } from "../../../domain/persistence/PersistenceService";

type SearchRequest = Extract<EngineWorkerRequest, { type: "SEARCH" }>;

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

describe("Phase 12 · Sprint 05B: evaluation bar in the app (TC-P12S05B-17 to -19)", () => {
  let bridge: MockEngineWorkerBridge;
  let engine: EngineServiceImpl;

  const searches = (): SearchRequest[] =>
    bridge.getRequests().filter((r): r is SearchRequest => r.type === "SEARCH");

  const advance = async (ms: number) => {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(ms);
    });
  };

  const enableEvalBar = () => {
    fireEvent.click(screen.getByTestId("btn-open-settings"));
    fireEvent.click(screen.getByTestId("tab-gameplay"));
    const toggle = screen.getByTestId("switch-eval-bar");
    expect(toggle).toHaveAttribute("aria-checked", "false");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByTestId("btn-done-settings"));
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

  it("TC-P12S05B-17: the bar is off by default and starts no engine work", async () => {
    render(<App />);
    await advance(2000);
    expect(screen.queryByTestId("evaluation-bar")).toBeNull();
    expect(screen.getByTestId("board-with-eval")).not.toHaveClass(
      "board-with-eval--active"
    );
    expect(searches()).toHaveLength(0);
  });

  it("TC-P12S05B-18: turning the bar on in Settings persists it and evaluates the position", async () => {
    render(<App />);
    enableEvalBar();

    const bar = screen.getByTestId("evaluation-bar");
    expect(bar).toHaveAttribute("data-orientation", "w");
    expect(screen.getByTestId("board-with-eval")).toHaveClass(
      "board-with-eval--active"
    );
    const stored = window.localStorage.getItem(DEFAULT_STORAGE_KEY) ?? "";
    expect(stored).toContain('"showEvalBar":true');

    await advance(EVAL_DEBOUNCE_MS);
    expect(searches()).toHaveLength(1);
    expect(searches()[0]?.request.fen).toBe(START);

    const token = searches()[0]?.request.searchToken ?? "";
    await act(async () => {
      bridge.respondSearchInfo({ searchToken: token, depth: 11, scoreCp: 35 });
    });
    expect(screen.getByTestId("evaluation-bar-label")).toHaveTextContent(
      "+0.3"
    );
    expect(screen.getByRole("meter")).toHaveAttribute(
      "aria-valuetext",
      "Evaluation: White is better by 0.3 pawns, depth 11"
    );

    fireEvent.click(screen.getByTestId("btn-flip-board"));
    expect(screen.getByTestId("evaluation-bar")).toHaveAttribute(
      "data-orientation",
      "b"
    );
  });

  it("TC-P12S05B-19: the engine opponent always gets the engine; the bar resumes after its move", async () => {
    render(<App />);
    enableEvalBar();

    fireEvent.click(screen.getByTestId("btn-reset-game"));
    fireEvent.click(screen.getByTestId("mode-human-vs-engine"));
    fireEvent.click(screen.getByTestId("btn-submit-new-game"));

    await advance(EVAL_DEBOUNCE_MS);
    const evalSearches = searches().length;
    expect(evalSearches).toBeGreaterThanOrEqual(1);
    expect(searches().at(-1)?.request.skillLevel).toBe(EVAL_SKILL_LEVEL);

    // Human plays 1. e4; the engine opponent takes over.
    fireEvent.click(screen.getByTestId("board-square-e2"));
    fireEvent.click(screen.getByTestId("board-square-e4"));
    await act(async () => {
      await Promise.resolve();
    });

    expect(bridge.getRequests().some((r) => r.type === "STOP")).toBe(true);
    expect(screen.queryByTestId("engine-error-banner")).toBeNull();
    expect(screen.getByTestId("evaluation-bar")).toHaveAttribute(
      "data-status",
      "paused"
    );

    const opponentSearch = searches().at(-1);
    expect(searches()).toHaveLength(evalSearches + 1);
    expect(opponentSearch?.request.fen).toContain(" b ");
    expect(opponentSearch?.request.skillLevel).not.toBe(EVAL_SKILL_LEVEL);

    // No evaluation search starts while the opponent is thinking.
    await advance(2000);
    expect(searches()).toHaveLength(evalSearches + 1);

    await act(async () => {
      bridge.respondBestMove(opponentSearch?.request.searchToken ?? "", "e7e5");
    });
    expect(screen.getByTestId("turn-indicator")).toHaveTextContent(
      "White to move"
    );

    await advance(EVAL_DEBOUNCE_MS);
    expect(searches()).toHaveLength(evalSearches + 2);
    expect(searches().at(-1)?.request.fen).toBe(
      "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2"
    );
    expect(screen.queryByTestId("engine-error-banner")).toBeNull();
  });
});
