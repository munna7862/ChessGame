import type { IWorkerLike } from "../engine/StockfishWorkerBridge";

/**
 * Measures the bundled engine on the phone it runs on (P14-S01, CHK-P14-01).
 * Only the test app contains this folder (`vite build --mode phone-test`).
 */

export interface BenchmarkPosition {
  readonly name: string;
  readonly fen: string;
}

/** The positions measured on a server on 2026-12-22, in the sprint plan. */
export const BENCHMARK_POSITIONS: readonly BenchmarkPosition[] = [
  {
    name: "Start",
    fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  },
  {
    name: "Middlegame",
    fen: "r2q1rk1/pp2bppp/2n1bn2/3p4/3N4/2N1B3/PPP1BPPP/R2Q1RK1 w - - 0 11",
  },
  { name: "Endgame", fen: "8/5pk1/6p1/1p2P3/1P3P2/6K1/8/3r1B2 w - - 0 40" },
];

export const BENCHMARK_DEPTH = 14;
/** A slow phone stops here, short of the depth. */
export const BENCHMARK_LIMIT_MS = 10_000;

export interface BenchmarkResult {
  readonly name: string;
  readonly depth: number;
  readonly timeMs: number;
  readonly positionsPerSecond: number;
}

/** Depth and nodes from an engine `info` line, or null for other lines. */
export function parseSearchInfo(
  line: string
): { readonly depth: number; readonly nodes: number } | null {
  const depth = /^info .*\bdepth (\d+)/.exec(line)?.[1];
  const nodes = /\bnodes (\d+)/.exec(line)?.[1];
  if (depth === undefined || nodes === undefined) return null;
  return { depth: Number(depth), nodes: Number(nodes) };
}

/**
 * Runs the positions one after another on an engine of their own and reports
 * each. Times are taken here, not from the engine, so they include what a
 * player would wait for.
 */
export async function runEngineBenchmark(
  createWorker: () => IWorkerLike,
  now: () => number = () => performance.now()
): Promise<BenchmarkResult[]> {
  const worker = createWorker();
  let onLine: (line: string) => void = () => undefined;
  let onFailure: (error: Error) => void = () => undefined;
  const handleMessage = (event: MessageEvent | ErrorEvent) => {
    onLine(String((event as MessageEvent).data));
  };
  const handleError = (event: MessageEvent | ErrorEvent) => {
    onFailure(new Error((event as ErrorEvent).message || "Engine error"));
  };
  worker.addEventListener("message", handleMessage);
  worker.addEventListener("error", handleError);

  /** Sends commands and collects lines up to the one that `ends` matches. */
  const ask = (commands: readonly string[], ends: RegExp): Promise<string[]> =>
    new Promise((resolve, reject) => {
      const lines: string[] = [];
      onFailure = reject;
      onLine = (line) => {
        lines.push(line);
        if (ends.test(line)) resolve(lines);
      };
      for (const command of commands) worker.postMessage(command);
    });

  try {
    await ask(["uci"], /^uciok/);
    const results: BenchmarkResult[] = [];
    for (const position of BENCHMARK_POSITIONS) {
      await ask(["ucinewgame", "isready"], /^readyok/);
      const startedAt = now();
      const lines = await ask(
        [
          `position fen ${position.fen}`,
          `go depth ${BENCHMARK_DEPTH} movetime ${BENCHMARK_LIMIT_MS}`,
        ],
        /^bestmove/
      );
      const timeMs = Math.max(1, Math.round(now() - startedAt));
      let depth = 0;
      let nodes = 0;
      for (const line of lines) {
        const info = parseSearchInfo(line);
        if (info) ({ depth, nodes } = info);
      }
      results.push({
        name: position.name,
        depth,
        timeMs,
        positionsPerSecond: Math.round((nodes * 1000) / timeMs),
      });
    }
    return results;
  } finally {
    worker.removeEventListener("message", handleMessage);
    worker.removeEventListener("error", handleError);
    worker.terminate();
  }
}

/** The WebView's Chromium version, from the browser's own description. */
export function webViewVersion(userAgent: string): string {
  return /Chrome\/([\d.]+)/.exec(userAgent)?.[1] ?? "unknown";
}

/** The Android version and phone model, as far as the browser tells them. */
export function phoneDescription(userAgent: string): string {
  return /\((?:Linux; )?(Android[^)]*)\)/.exec(userAgent)?.[1] ?? "unknown";
}

/** What Copy puts on the clipboard, ready to paste on the pull request. */
export function formatBenchmark(
  results: readonly BenchmarkResult[],
  userAgent: string,
  appVersion: string
): string {
  return [
    `ChessForge ${appVersion} phone check`,
    `Phone: ${phoneDescription(userAgent)}`,
    `WebView: ${webViewVersion(userAgent)}`,
    ...results.map(
      (r) =>
        `${r.name}: depth ${r.depth} in ${r.timeMs} ms, ${r.positionsPerSecond.toLocaleString("en-US")} positions a second`
    ),
  ].join("\n");
}
