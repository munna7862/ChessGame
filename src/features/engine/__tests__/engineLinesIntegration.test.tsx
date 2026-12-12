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
import { DEFAULT_PERSISTED_SETTINGS } from "../../../domain/persistence/schema";
import {
  sanitizeSettings,
  validatePartialSettings,
} from "../../../domain/persistence/settings/settingsValidation";
import { isErr, isOk } from "../../../domain/persistence/errors";

type SearchRequest = Extract<EngineWorkerRequest, { type: "SEARCH" }>;

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

describe("Engine lines setting (TC-P13S02-13)", () => {
  it("TC-P13S02-13: is off by default, accepts 0 to 5 and repairs bad values to off", () => {
    expect(DEFAULT_PERSISTED_SETTINGS.engineLines).toBe(0);
    expect(isOk(validatePartialSettings({ engineLines: 5 }))).toBe(true);
    expect(isErr(validatePartialSettings({ engineLines: 6 }))).toBe(true);
    expect(isErr(validatePartialSettings({ engineLines: 2.5 }))).toBe(true);
    expect(sanitizeSettings({ engineLines: -1 }).engineLines).toBe(0);
    expect(sanitizeSettings({ engineLines: "3" }).engineLines).toBe(0);
    expect(sanitizeSettings({ engineLines: 3 }).engineLines).toBe(3);
  });
});

describe("Engine lines in the app (TC-P13S02-14 to -16)", () => {
  let bridge: MockEngineWorkerBridge;
  let engine: EngineServiceImpl;

  const searches = (): SearchRequest[] =>
    bridge.getRequests().filter((r): r is SearchRequest => r.type === "SEARCH");

  const advance = async (ms: number) => {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(ms);
    });
  };

  const chooseLines = (count: 0 | 1 | 3 | 5) => {
    fireEvent.click(screen.getByTestId("btn-open-settings"));
    fireEvent.click(screen.getByTestId("tab-gameplay"));
    const option = screen.getByTestId(`engine-lines-${count}`);
    fireEvent.click(option);
    expect(option).toHaveAttribute("aria-checked", "true");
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

  it("TC-P13S02-14: no panel and no engine work until lines are turned on", async () => {
    render(<App />);
    await advance(2000);
    expect(screen.queryByTestId("engine-lines-panel")).toBeNull();
    expect(searches()).toHaveLength(0);
  });

  it("TC-P13S02-15: choosing three lines persists, searches with MultiPV 3 and lists the lines", async () => {
    render(<App />);
    chooseLines(3);

    const stored = window.localStorage.getItem(DEFAULT_STORAGE_KEY) ?? "";
    expect(stored).toContain('"engineLines":3');
    expect(screen.getByTestId("engine-lines-panel")).toBeInTheDocument();
    // The evaluation bar keeps its own setting.
    expect(screen.queryByTestId("evaluation-bar")).toBeNull();

    await advance(EVAL_DEBOUNCE_MS);
    expect(searches()).toHaveLength(1);
    expect(searches()[0]?.request.fen).toBe(START);
    expect(searches()[0]?.request.multiPv).toBe(3);

    const token = searches()[0]?.request.searchToken ?? "";
    await act(async () => {
      bridge.respondSearchInfo({
        searchToken: token,
        depth: 12,
        scoreCp: 30,
        multipv: 1,
        pv: ["e2e4", "e7e5"],
      });
      bridge.respondSearchInfo({
        searchToken: token,
        depth: 12,
        scoreCp: 25,
        multipv: 2,
        pv: ["d2d4", "g8f6"],
      });
    });
    expect(screen.getByTestId("engine-line-moves-1")).toHaveTextContent(
      "1. e4 e5"
    );
    expect(screen.getByTestId("engine-line-moves-2")).toHaveTextContent(
      "1. d4 Nf6"
    );
    expect(screen.getByTestId("engine-lines-status")).toHaveTextContent(
      "Depth 12"
    );

    chooseLines(0);
    expect(screen.queryByTestId("engine-lines-panel")).toBeNull();
  });

  it("TC-P13S02-16: the engine opponent searches a single line and the panel pauses meanwhile", async () => {
    render(<App />);
    chooseLines(5);

    fireEvent.click(screen.getByTestId("btn-reset-game"));
    fireEvent.click(screen.getByTestId("mode-human-vs-engine"));
    fireEvent.click(screen.getByTestId("btn-submit-new-game"));
    await advance(EVAL_DEBOUNCE_MS);
    expect(searches().at(-1)?.request.multiPv).toBe(5);

    fireEvent.click(screen.getByTestId("board-square-e2"));
    fireEvent.click(screen.getByTestId("board-square-e4"));
    await act(async () => {
      await Promise.resolve();
    });

    const opponentSearch = searches().at(-1);
    expect(opponentSearch?.request.skillLevel).not.toBe(EVAL_SKILL_LEVEL);
    expect(opponentSearch?.request.multiPv).toBeUndefined();
    expect(screen.getByTestId("engine-lines-panel")).toHaveAttribute(
      "data-status",
      "paused"
    );
  });
});
