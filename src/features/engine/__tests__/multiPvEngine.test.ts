import { describe, it, expect, beforeEach } from "vitest";
import { StockfishWorkerBridge } from "../StockfishWorkerBridge";
import type { IWorkerLike } from "../StockfishWorkerBridge";
import { parseUciLine } from "../uciProtocol";
import { formatPrincipalVariation } from "../principalVariation";
import type { EngineWorkerResponse } from "../types";

class FakeWorker implements IWorkerLike {
  public sent: string[] = [];
  private listeners: ((e: MessageEvent) => void)[] = [];
  postMessage(message: unknown): void {
    if (typeof message === "string") this.sent.push(message);
  }
  addEventListener(
    type: string,
    listener: (event: MessageEvent | ErrorEvent) => void
  ): void {
    if (type === "message") {
      this.listeners.push(listener as (e: MessageEvent) => void);
    }
  }
  removeEventListener(): void {}
  terminate(): void {}
  emit(data: string): void {
    for (const listener of this.listeners) {
      listener({ data } as MessageEvent);
    }
  }
}

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

describe("Multi-line engine protocol (TC-P13S02-01 to -04)", () => {
  let worker: FakeWorker;
  let bridge: StockfishWorkerBridge;
  let responses: EngineWorkerResponse[];

  beforeEach(() => {
    worker = new FakeWorker();
    bridge = new StockfishWorkerBridge(() => worker);
    responses = [];
    bridge.onMessage((r) => responses.push(r));
    bridge.postMessage({ type: "INIT" });
    worker.emit("uciok\nreadyok\n");
    worker.sent = [];
  });

  it("TC-P13S02-01: parses the multipv field of info lines", () => {
    expect(
      parseUciLine(
        "info depth 12 seldepth 16 multipv 3 score cp -24 nodes 9000 pv d2d4 d7d5"
      )
    ).toMatchObject({
      type: "INFO",
      depth: 12,
      multipv: 3,
      scoreCp: -24,
      pv: ["d2d4", "d7d5"],
    });
    const plain = parseUciLine("info depth 8 score cp 10 pv e2e4");
    expect(plain).not.toHaveProperty("multipv");
    expect(parseUciLine("info multipv 0 depth 1")).not.toHaveProperty(
      "multipv"
    );
  });

  it("TC-P13S02-02: sets MultiPV before a multi-line search and back to 1 for the next plain search", () => {
    bridge.postMessage({
      type: "SEARCH",
      request: { searchToken: "eval", fen: START, multiPv: 3 },
    });
    expect(worker.sent).toEqual([
      "setoption name MultiPV value 3",
      `position fen ${START}`,
      expect.stringMatching(/^go /),
    ]);
    worker.emit("bestmove e2e4\n");

    worker.sent = [];
    bridge.postMessage({
      type: "SEARCH",
      request: { searchToken: "opponent", fen: START, skillLevel: 5 },
    });
    expect(worker.sent).toContain("setoption name MultiPV value 1");
    expect(worker.sent.indexOf("setoption name MultiPV value 1")).toBeLessThan(
      worker.sent.findIndex((line) => line.startsWith("go "))
    );
  });

  it("TC-P13S02-03: does not resend MultiPV when the value is unchanged", () => {
    bridge.postMessage({
      type: "SEARCH",
      request: { searchToken: "a", fen: START },
    });
    worker.emit("bestmove e2e4\n");
    bridge.postMessage({
      type: "SEARCH",
      request: { searchToken: "b", fen: START, multiPv: 1 },
    });
    expect(worker.sent.some((line) => line.includes("MultiPV"))).toBe(false);
  });

  it("TC-P13S02-04: passes each line's rank through on SEARCH_INFO", () => {
    bridge.postMessage({
      type: "SEARCH",
      request: { searchToken: "eval", fen: START, multiPv: 2 },
    });
    worker.emit(
      "info depth 10 multipv 1 score cp 30 pv e2e4 e7e5\ninfo depth 10 multipv 2 score cp 22 pv d2d4 d7d5\n"
    );
    const infos = responses.filter((r) => r.type === "SEARCH_INFO");
    expect(infos).toEqual([
      expect.objectContaining({
        multipv: 1,
        scoreCp: 30,
        pv: ["e2e4", "e7e5"],
      }),
      expect.objectContaining({
        multipv: 2,
        scoreCp: 22,
        pv: ["d2d4", "d7d5"],
      }),
    ]);
  });
});

describe("Principal variation formatting (TC-P13S02-05)", () => {
  it("TC-P13S02-05: numbers moves from the position and stops at an illegal move", () => {
    expect(formatPrincipalVariation(START, ["e2e4", "e7e5", "g1f3"])).toBe(
      "1. e4 e5 2. Nf3"
    );
    expect(
      formatPrincipalVariation(
        "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 12",
        ["c7c5", "g1f3", "d7d6"]
      )
    ).toBe("12... c5 13. Nf3 d6");
    expect(formatPrincipalVariation(START, ["e2e4", "e2e4", "d2d4"])).toBe(
      "1. e4"
    );
    expect(
      formatPrincipalVariation(START, ["e2e4", "e7e5", "g1f3", "b8c6"], 2)
    ).toBe("1. e4 e5");
    expect(formatPrincipalVariation("not a fen", ["e2e4"])).toBe("");
  });
});
