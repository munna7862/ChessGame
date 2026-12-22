import { afterEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { IWorkerLike } from "../../engine/StockfishWorkerBridge";
import {
  BENCHMARK_POSITIONS,
  describePhone,
  formatBenchmark,
  parseSearchInfo,
  phoneFromUserAgent,
  runEngineBenchmark,
} from "../engineBenchmark";
import { PhoneTestPage } from "../PhoneTestPage";

/**
 * Phase 14 · Sprint 01: the test app's measuring page.
 * Reference: docs/testing/test_cases_catalog_P14_S01.md (TC-P14S01-04, -07)
 */

const PIXEL =
  "Mozilla/5.0 (Linux; Android 16; Pixel 8 Build/BP2A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/158.0.7300.12 Mobile Safari/537.36";

type Listener = (event: MessageEvent | ErrorEvent) => void;

/** Answers UCI commands as Stockfish does, or fails at the first search. */
function fakeEngine(
  options: { failsAtSearch?: boolean; neverAnswers?: boolean } = {}
) {
  const listeners: Record<string, Set<Listener>> = {
    message: new Set(),
    error: new Set(),
  };
  const say = (line: string) =>
    listeners["message"]?.forEach((l) =>
      l({ data: line } as MessageEvent<string>)
    );
  const sent: string[] = [];
  const terminate = vi.fn();
  const worker: IWorkerLike = {
    postMessage: (message) => {
      const command = String(message);
      sent.push(command);
      if (command === "uci") say("uciok");
      if (command === "isready") say("readyok");
      if (command.startsWith("go ")) {
        if (options.neverAnswers) return;
        if (options.failsAtSearch) {
          listeners["error"]?.forEach((l) =>
            l({ message: "wasm trap" } as ErrorEvent)
          );
          return;
        }
        say("info string Network replica 1: Local memory.");
        say("info depth 13 seldepth 20 nodes 50000 nps 1 pv e2e4");
        say("info depth 14 seldepth 21 nodes 100000 nps 1 pv e2e4");
        say("bestmove e2e4");
      }
    },
    addEventListener: (type, l) => void listeners[type]?.add(l),
    removeEventListener: (type, l) => void listeners[type]?.delete(l),
    terminate,
  };
  return { worker, sent, terminate };
}

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("Engine measurement (TC-P14S01-07)", () => {
  it("reads depth and nodes only from search lines", () => {
    expect(parseSearchInfo("info depth 14 seldepth 2 nodes 97 nps 6")).toEqual({
      depth: 14,
      nodes: 97,
    });
    expect(parseSearchInfo("info string depth 3 nodes")).toBeNull();
    expect(parseSearchInfo("bestmove e2e4")).toBeNull();
  });

  it("measures each position from the command to the best move", async () => {
    const { worker, sent, terminate } = fakeEngine();
    let clock = 0;
    const results = await runEngineBenchmark(() => worker, {
      now: () => (clock += 250),
    });
    expect(results).toEqual(
      BENCHMARK_POSITIONS.map((p) => ({
        name: p.name,
        depth: 14,
        timeMs: 250,
        positionsPerSecond: 400_000,
      }))
    );
    expect(sent.filter((c) => c.startsWith("go "))).toEqual(
      BENCHMARK_POSITIONS.map(() => "go depth 14 movetime 10000")
    );
    expect(terminate).toHaveBeenCalledTimes(1);
  });

  it("ends the worker and reports the reason when the engine fails", async () => {
    const { worker, terminate } = fakeEngine({ failsAtSearch: true });
    await expect(runEngineBenchmark(() => worker)).rejects.toThrow("wasm trap");
    expect(terminate).toHaveBeenCalledTimes(1);
  });

  it("ends the engine when the page is closed during a run", async () => {
    const { worker, sent, terminate } = fakeEngine({ neverAnswers: true });
    const { unmount } = render(
      <PhoneTestPage onClose={vi.fn()} createWorker={() => worker} />
    );
    fireEvent.click(screen.getByTestId("btn-run-benchmark"));
    await waitFor(() =>
      expect(sent.some((c) => c.startsWith("go "))).toBe(true)
    );
    expect(terminate).not.toHaveBeenCalled();
    unmount();
    await waitFor(() => expect(terminate).toHaveBeenCalledTimes(1));
  });

  it("asks a newer WebView, whose user agent hides the phone, for details", async () => {
    const userAgent =
      "Mozilla/5.0 (Linux; Android 10; K; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/158.0.0.0 Mobile Safari/537.36";
    const getHighEntropyValues = vi.fn().mockResolvedValue({
      model: "Pixel 8",
      platformVersion: "17.0.0",
      fullVersionList: [
        { brand: "Not A Brand", version: "99.0.0.0" },
        { brand: "Android WebView", version: "158.0.7300.12" },
      ],
    });
    expect(
      await describePhone({
        userAgent,
        userAgentData: { getHighEntropyValues },
      })
    ).toEqual({ phone: "Android 17.0.0; Pixel 8", webView: "158.0.7300.12" });
    getHighEntropyValues.mockRejectedValue(new Error("NotAllowedError"));
    expect(
      await describePhone({
        userAgent,
        userAgentData: { getHighEntropyValues },
      })
    ).toEqual({ phone: "Android 10; K; wv", webView: "158.0.0.0" });
  });

  it("names the phone and the WebView in the text to paste", () => {
    expect(
      formatBenchmark(
        [
          {
            name: "Start",
            depth: 14,
            timeMs: 800,
            positionsPerSecond: 121_300,
          },
        ],
        phoneFromUserAgent(PIXEL),
        "1.4.0"
      )
    ).toBe(
      [
        "ChessForge 1.4.0 phone check",
        "Phone: Android 16; Pixel 8 Build/BP2A; wv",
        "WebView: 158.0.7300.12",
        "Start: depth 14 in 800 ms, 121,300 positions a second",
      ].join("\n")
    );
  });

  it("shows the results and copies them", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { userAgent: PIXEL, clipboard: { writeText } });
    render(
      <PhoneTestPage
        onClose={vi.fn()}
        createWorker={() => fakeEngine().worker}
      />
    );
    expect(screen.getByTestId("btn-copy-benchmark")).toBeDisabled();
    fireEvent.click(screen.getByTestId("btn-run-benchmark"));
    const report = await screen.findByTestId("benchmark-report");
    expect(report).toHaveTextContent("Endgame: depth 14");
    fireEvent.click(screen.getByTestId("btn-copy-benchmark"));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText.mock.calls[0]?.[0]).toBe(report.textContent);
    vi.unstubAllGlobals();
  });

  it("says how to copy by hand when copying is refused", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("NotAllowedError"));
    vi.stubGlobal("navigator", { userAgent: PIXEL, clipboard: { writeText } });
    render(
      <PhoneTestPage
        onClose={vi.fn()}
        createWorker={() => fakeEngine().worker}
      />
    );
    fireEvent.click(screen.getByTestId("btn-run-benchmark"));
    await screen.findByTestId("benchmark-report");
    fireEvent.click(screen.getByTestId("btn-copy-benchmark"));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Press and hold the text"
    );
    vi.unstubAllGlobals();
  });

  it("says why when the engine does not run", async () => {
    render(
      <PhoneTestPage
        onClose={vi.fn()}
        createWorker={() => fakeEngine({ failsAtSearch: true }).worker}
      />
    );
    fireEvent.click(screen.getByTestId("btn-run-benchmark"));
    expect(await screen.findByTestId("benchmark-report")).toHaveTextContent(
      "The engine did not run: wasm trap"
    );
    expect(screen.getByTestId("btn-copy-benchmark")).toBeDisabled();
  });
});

describe("Opening the measuring page (TC-P14S01-04)", () => {
  /** Gives the page, which loads when first needed, time to appear. */
  async function letPageLoad() {
    await act(async () => {
      await import("../PhoneTestPage");
      await Promise.resolve();
    });
  }

  async function tapVersion(times: number) {
    const { App } = await import("../../../App");
    render(<App />);
    for (let i = 0; i < times; i += 1) {
      fireEvent.click(screen.getByTestId("app-version"));
    }
  }

  it("opens after five taps on the version in the phone test mode", async () => {
    vi.stubEnv("MODE", "phone-test");
    vi.resetModules();
    await tapVersion(4);
    await letPageLoad();
    expect(screen.queryByTestId("phone-test-page")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("app-version"));
    expect(await screen.findByTestId("phone-test-page")).toBeInTheDocument();
  });

  it("does nothing in any other mode", async () => {
    vi.stubEnv("MODE", "production");
    vi.resetModules();
    await tapVersion(10);
    await letPageLoad();
    expect(screen.queryByTestId("phone-test-page")).not.toBeInTheDocument();
  });
});
