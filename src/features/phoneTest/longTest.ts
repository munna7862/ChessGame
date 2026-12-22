import type { PhoneCondition } from "../../platform/phoneCondition";
import type { IWorkerLike } from "../engine/StockfishWorkerBridge";
import {
  BENCHMARK_POSITIONS,
  openEngine,
  parseSearchInfo,
  type OpenEngine,
  type PhoneInfo,
} from "./engineBenchmark";

/**
 * The long test (P14-S05, CHK-P14-05): the engine analyses without a break and
 * the phone's condition is noted every minute. Every minute is stored, so a
 * test that Android ended still says how far it came.
 */

export const LONG_TEST_MINUTES = 30;
const SEARCH_MS = 5_000;
/** A minute of the test is this much analysis. */
const SEARCHES_A_MINUTE = 12;
const STORAGE_KEY = "chessforge_long_test";

export interface LongTestMinute extends PhoneCondition {
  readonly positionsPerSecond: number;
}

export interface LongTest {
  /** "running" in storage while no test runs: the app was ended meanwhile. */
  readonly state: "running" | "finished" | "stopped" | "failed";
  readonly plannedMinutes: number;
  readonly start: PhoneCondition;
  readonly minutes: readonly LongTestMinute[];
  /** Time in which the phone did not let the app work, in the background. */
  readonly pausedSeconds: number;
}

export function loadLongTest(storage: Storage = localStorage): LongTest | null {
  try {
    const value: unknown = JSON.parse(storage.getItem(STORAGE_KEY) ?? "null");
    return typeof value === "object" && value !== null && "minutes" in value
      ? (value as LongTest)
      : null;
  } catch {
    return null;
  }
}

export interface LongTestOptions {
  readonly readCondition: () => Promise<PhoneCondition>;
  readonly onMinute: (test: LongTest) => void;
  readonly signal: AbortSignal;
  readonly plannedMinutes?: number;
  readonly now?: () => number;
  readonly storage?: Storage;
}

export async function runLongTest(
  createWorker: () => IWorkerLike,
  {
    readCondition,
    onMinute,
    signal,
    plannedMinutes = LONG_TEST_MINUTES,
    now = () => performance.now(),
    storage = localStorage,
  }: LongTestOptions
): Promise<LongTest> {
  let test: LongTest = {
    state: "running",
    plannedMinutes,
    start: await readCondition(),
    minutes: [],
    pausedSeconds: 0,
  };
  const note = (change: Partial<LongTest>) => {
    test = { ...test, ...change };
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(test));
    } catch {
      // Full storage: the page still shows the result.
    }
    onMinute(test);
  };
  note({});
  let engine: OpenEngine | null = null;
  try {
    engine = openEngine(createWorker, signal);
    await engine.ask(["uci"], /^uciok/);
    let searches = 0;
    while (test.minutes.length < plannedMinutes) {
      let nodes = 0;
      let searchedMs = 0;
      for (let i = 0; i < SEARCHES_A_MINUTE; i += 1) {
        const position =
          BENCHMARK_POSITIONS[searches % BENCHMARK_POSITIONS.length]!;
        searches += 1;
        // Nothing remembered, so every minute has the same work.
        await engine.ask(["ucinewgame", "isready"], /^readyok/);
        const startedAt = now();
        const lines = await engine.ask(
          [`position fen ${position.fen}`, `go movetime ${SEARCH_MS}`],
          /^bestmove/
        );
        const tookMs = now() - startedAt;
        // Far longer than asked for: the phone let the app sleep.
        if (tookMs > 2 * SEARCH_MS) {
          test = {
            ...test,
            pausedSeconds:
              test.pausedSeconds + Math.round((tookMs - SEARCH_MS) / 1000),
          };
        }
        searchedMs += tookMs;
        nodes += lines.reduce(
          (most, line) => Math.max(most, parseSearchInfo(line)?.nodes ?? 0),
          0
        );
      }
      note({
        minutes: [
          ...test.minutes,
          {
            ...(await readCondition()),
            positionsPerSecond: Math.round(
              (nodes * 1000) / Math.max(1, searchedMs)
            ),
          },
        ],
      });
    }
    note({ state: "finished" });
  } catch {
    note({ state: signal.aborted ? "stopped" : "failed" });
  } finally {
    engine?.close();
  }
  return test;
}

const ENDINGS: Readonly<Record<LongTest["state"], string>> = {
  running: "Ended by the phone",
  finished: "Finished",
  stopped: "Stopped by hand",
  failed: "The engine failed",
};

const speed = (value: number) => value.toLocaleString("en-US");

/** From the start over the most extreme minute to the last one. */
function range(
  test: LongTest,
  field: "batteryPercent" | "batteryCelsius" | "freeMemoryMb",
  unit: string,
  extreme?: { readonly name: string; readonly pick: (v: number[]) => number }
): string {
  const values = [test.start, ...test.minutes]
    .map((entry) => entry[field])
    .filter((value) => value !== undefined);
  if (values.length === 0) return "not known";
  const text = `${values[0]}${unit} to ${values[values.length - 1]}${unit}`;
  return extreme
    ? `${text}, ${extreme.name} ${extreme.pick(values)}${unit}`
    : text;
}

/** What Copy puts on the clipboard. `isRunning` is about this very moment. */
export function formatLongTest(
  test: LongTest,
  info: PhoneInfo,
  appVersion: string,
  isRunning = false
): string {
  const speeds = test.minutes.map((m) => m.positionsPerSecond);
  const wasCharging = [test.start, ...test.minutes].some((m) => m.charging);
  return [
    `ChessForge ${appVersion} long test`,
    `Phone: ${info.phone}`,
    `WebView: ${info.webView}`,
    `${isRunning ? "Running" : ENDINGS[test.state]}: ${test.minutes.length} of ${test.plannedMinutes} minutes`,
    ...(speeds.length === 0
      ? []
      : [
          `Speed: ${speed(speeds[0]!)} to ${speed(speeds[speeds.length - 1]!)} positions a second, slowest ${speed(Math.min(...speeds))}`,
        ]),
    ...(test.pausedSeconds > 0
      ? [
          `Paused by the phone for ${test.pausedSeconds} s: run it again with the page open`,
        ]
      : []),
    `Battery: ${range(test, "batteryPercent", "%")}${wasCharging ? ", charging" : ""}`,
    `Heat: ${range(test, "batteryCelsius", " °C", { name: "highest", pick: (v) => Math.max(...v) })}`,
    `Free memory: ${range(test, "freeMemoryMb", " MB", { name: "lowest", pick: (v) => Math.min(...v) })}`,
  ].join("\n");
}
