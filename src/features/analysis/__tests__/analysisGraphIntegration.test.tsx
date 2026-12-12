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

type SearchRequest = Extract<EngineWorkerRequest, { type: "SEARCH" }>;

describe("analysis graph and move marks in the app (P13-S06)", () => {
  let bridge: MockEngineWorkerBridge;
  let engine: EngineServiceImpl;

  const searches = (): SearchRequest[] =>
    bridge.getRequests().filter((r): r is SearchRequest => r.type === "SEARCH");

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

  it("TC-P13S06-12: a finished analysis marks the move list and graph; the marker opens review; a new move clears both", async () => {
    render(<App />);
    play("e2", "e4");
    play("e7", "e5");
    play("g1", "f3");
    expect(screen.queryByTestId("move-mark-1")).toBeNull();

    fireEvent.click(screen.getByTestId("btn-analyze-game"));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    await answer(30, "e2e4");
    await answer(-25, "c7c5");
    await answer(400, "g1f3");
    await answer(-400, "b8c6");
    expect(screen.getByTestId("game-analysis-panel")).toHaveAttribute(
      "data-status",
      "done"
    );

    // 1...e5 is the one marked move.
    expect(screen.getByTestId("move-cell-1")).toHaveTextContent("e5??");
    expect(screen.queryByTestId("move-mark-0")).toBeNull();
    expect(screen.getByTestId("advantage-graph-plot")).toHaveAttribute(
      "data-points",
      "4"
    );
    expect(screen.getByTestId("advantage-cursor")).toHaveAttribute(
      "data-ply",
      "2"
    );

    fireEvent.click(screen.getByTestId("advantage-marker-1"));
    expect(screen.getByTestId("btn-jump-to-live")).toBeInTheDocument();
    expect(screen.getByTestId("move-cell-1")).toHaveAttribute(
      "aria-current",
      "step"
    );
    expect(screen.getByTestId("advantage-cursor")).toHaveAttribute(
      "data-ply",
      "1"
    );

    fireEvent.click(screen.getByTestId("btn-jump-to-live"));
    play("b8", "c6");
    expect(screen.queryByTestId("move-mark-1")).toBeNull();
    expect(screen.queryByTestId("advantage-graph")).toBeNull();
  });
});
