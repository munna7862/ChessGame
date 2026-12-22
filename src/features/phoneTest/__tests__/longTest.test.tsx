import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { IWorkerLike } from "../../engine/StockfishWorkerBridge";
import {
  formatLongTest,
  loadLongTest,
  runLongTest,
  type LongTest,
} from "../longTest";
import { PhoneTestPage } from "../PhoneTestPage";

/**
 * Phase 14 · Sprint 05: the test app's 30-minute test.
 * Reference: docs/testing/test_cases_catalog_P14_S05.md (TC-P14S05-04)
 */

/** An engine whose every search takes 5 s of the test's own clock. */
function fakeEngine(
  onSearch: (searches: number) => boolean,
  { neverAnswers = false } = {}
) {
  let listener: (event: MessageEvent | ErrorEvent) => void = () => undefined;
  let fail: typeof listener = () => undefined;
  let searches = 0;
  const terminate = vi.fn();
  const worker: IWorkerLike = {
    postMessage: (message) => {
      const command = String(message);
      const say = (data: string) => listener({ data } as MessageEvent<string>);
      if (command === "uci") say("uciok");
      if (command === "isready") say("readyok");
      if (command.startsWith("go ")) {
        searches += 1;
        if (!onSearch(searches)) {
          fail({ message: "wasm trap" } as ErrorEvent);
          return;
        }
        if (neverAnswers) return;
        say("info depth 20 nodes 500000 nps 1 pv e2e4");
        say("bestmove e2e4");
      }
    },
    addEventListener: (type, l) => {
      if (type === "message") listener = l;
      else fail = l;
    },
    removeEventListener: () => undefined,
    terminate,
  };
  return { worker, terminate };
}

const INFO = { phone: "Android 13.0.0; Pixel 8", webView: "159.0" };

describe("The long test (TC-P14S05-04)", () => {
  let clock = 0;
  beforeEach(() => {
    clock = 0;
    localStorage.clear();
  });
  afterEach(cleanup);

  const conditions = () => {
    let reads = 0;
    return async () => {
      const value = {
        batteryPercent: 80 - reads,
        batteryCelsius: [30, 38.5, 36][reads] ?? 36,
        charging: false,
        freeMemoryMb: [2000, 1700, 1800][reads] ?? 1800,
      };
      reads += 1;
      return value;
    };
  };

  it("notes speed, battery, heat and memory every minute, and stores each", async () => {
    const engine = fakeEngine(() => {
      clock += 5_000;
      return true;
    });
    const stored: number[] = [];
    const test = await runLongTest(() => engine.worker, {
      plannedMinutes: 2,
      now: () => clock,
      signal: new AbortController().signal,
      readCondition: conditions(),
      onMinute: () => stored.push(loadLongTest()?.minutes.length ?? -1),
    });
    expect(stored).toEqual([0, 1, 2, 2]);
    expect(engine.terminate).toHaveBeenCalledTimes(1);
    expect(loadLongTest()).toEqual(test);
    expect(formatLongTest(test, INFO, "1.4.0")).toBe(
      [
        "ChessForge 1.4.0 long test",
        "Phone: Android 13.0.0; Pixel 8",
        "WebView: 159.0",
        "Finished: 2 of 2 minutes",
        "Speed: 100,000 to 100,000 positions a second, slowest 100,000",
        "Battery: 80% to 78%",
        "Heat: 30 °C to 36 °C, highest 38.5 °C",
        "Free memory: 2000 MB to 1800 MB, lowest 1700 MB",
      ].join("\n")
    );
  });

  it("says how far it came when the phone ended the app, the engine failed or the player stopped", async () => {
    const minute = { positionsPerSecond: 90_000 };
    const interrupted: LongTest = {
      state: "running",
      plannedMinutes: 30,
      start: {},
      minutes: [minute, minute],
      pausedSeconds: 0,
    };
    expect(formatLongTest(interrupted, INFO, "1.4.0")).toContain(
      "Ended by the phone: 2 of 30 minutes"
    );
    expect(formatLongTest(interrupted, INFO, "1.4.0")).toContain(
      "Battery: not known"
    );

    const options = {
      plannedMinutes: 2,
      now: () => clock,
      readCondition: async () => ({}),
      onMinute: () => undefined,
    };
    const failing = fakeEngine((searches) => {
      clock += 5_000;
      return searches < 14;
    });
    const failed = await runLongTest(() => failing.worker, {
      ...options,
      signal: new AbortController().signal,
    });
    expect(failed).toMatchObject({ state: "failed" });
    expect(failed.minutes).toHaveLength(1);
    expect(failing.terminate).toHaveBeenCalledTimes(1);

    const player = new AbortController();
    const stopped = await runLongTest(
      () =>
        fakeEngine((searches) => {
          clock += 5_000;
          if (searches === 5) player.abort();
          return true;
        }).worker,
      { ...options, signal: player.signal }
    );
    expect(stopped.state).toBe("stopped");
  });

  it("says that the phone paused the test, which then proves nothing", async () => {
    const test = await runLongTest(
      () =>
        fakeEngine((searches) => {
          clock += searches === 3 ? 28 * 60_000 : 5_000;
          return true;
        }).worker,
      {
        plannedMinutes: 2,
        now: () => clock,
        signal: new AbortController().signal,
        readCondition: async () => ({}),
        onMinute: () => undefined,
      }
    );
    expect(formatLongTest(test, INFO, "1.4.0")).toContain(
      "Paused by the phone for 1675 s"
    );
  });

  it("ends as failed when the engine cannot start, also with full storage", async () => {
    const full = {
      ...localStorage,
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    } as unknown as Storage;
    const seen: string[] = [];
    const test = await runLongTest(
      () => {
        throw new Error("no worker");
      },
      {
        plannedMinutes: 1,
        signal: new AbortController().signal,
        readCondition: async () => ({}),
        onMinute: ({ state }) => seen.push(state),
        storage: full,
      }
    );
    expect(test.state).toBe("failed");
    expect(seen).toEqual(["running", "failed"]);
  });

  it("shows the last test again, also after the app was ended", async () => {
    localStorage.setItem(
      "chessforge_long_test",
      JSON.stringify({
        state: "running",
        plannedMinutes: 30,
        start: {},
        minutes: [{ positionsPerSecond: 90_000 }],
      })
    );
    render(<PhoneTestPage onClose={vi.fn()} />);
    fireEvent.click(screen.getByTestId("btn-last-long-test"));
    expect(await screen.findByTestId("benchmark-report")).toHaveTextContent(
      "Ended by the phone: 1 of 30 minutes"
    );
    expect(screen.getByTestId("btn-copy-benchmark")).toBeEnabled();
    // A newer result, not the one from when the page opened.
    localStorage.setItem(
      "chessforge_long_test",
      JSON.stringify({
        state: "finished",
        plannedMinutes: 30,
        start: {},
        minutes: [],
        pausedSeconds: 0,
      })
    );
    fireEvent.click(screen.getByTestId("btn-last-long-test"));
    await waitFor(() =>
      expect(screen.getByTestId("benchmark-report")).toHaveTextContent(
        "Finished"
      )
    );
  });

  it("ends the engine when the page is closed during the test", async () => {
    let searches = 0;
    const engine = fakeEngine(
      () => {
        searches += 1;
        return true;
      },
      { neverAnswers: true }
    );
    const { unmount } = render(
      <PhoneTestPage onClose={vi.fn()} createWorker={() => engine.worker} />
    );
    fireEvent.click(screen.getByTestId("btn-run-long-test"));
    await waitFor(() => expect(searches).toBeGreaterThan(0));
    unmount();
    await waitFor(() => expect(engine.terminate).toHaveBeenCalledTimes(1));
    expect(loadLongTest()?.state).toBe("stopped");
  });
});
