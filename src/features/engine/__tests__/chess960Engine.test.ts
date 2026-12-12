import { describe, it, expect, beforeEach } from "vitest";
import { StockfishWorkerBridge } from "../StockfishWorkerBridge";
import type { IWorkerLike } from "../StockfishWorkerBridge";
import { EngineServiceImpl } from "../EngineServiceImpl";
import { MockEngineWorkerBridge } from "../MockEngineWorkerBridge";
import { formatPrincipalVariation } from "../principalVariation";
import { getTerminalScore } from "../usePositionEvaluation";
import { chess960StartFen } from "../../../domain/chess/chess960";
import { FEN_START_POSITION } from "../../../domain/chess/fen";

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

const CASTLE_READY = "1r2k2r/8/8/8/8/8/8/1R2K2R w KQkq - 0 1";

describe("Chess960 engine support (TC-P13S08-14 to -17)", () => {
  let worker: FakeWorker;
  let bridge: StockfishWorkerBridge;

  beforeEach(() => {
    worker = new FakeWorker();
    bridge = new StockfishWorkerBridge(() => worker);
    bridge.postMessage({ type: "INIT" });
    worker.emit("uciok\nreadyok\n");
    worker.sent = [];
  });

  it("TC-P13S08-14: the bridge switches UCI_Chess960 only when it changes", () => {
    const fen = chess960StartFen(0);
    bridge.postMessage({
      type: "SEARCH",
      request: { searchToken: "a", fen, chess960: true },
    });
    expect(worker.sent).toContain("setoption name UCI_Chess960 value true");
    expect(
      worker.sent.indexOf("setoption name UCI_Chess960 value true")
    ).toBeLessThan(worker.sent.indexOf(`position fen ${fen}`));
    worker.emit("bestmove g1h1\n");

    worker.sent = [];
    bridge.postMessage({
      type: "SEARCH",
      request: { searchToken: "b", fen, chess960: true },
    });
    expect(worker.sent.some((line) => line.includes("UCI_Chess960"))).toBe(
      false
    );
    worker.emit("bestmove g1h1\n");

    worker.sent = [];
    bridge.postMessage({
      type: "SEARCH",
      request: { searchToken: "c", fen: FEN_START_POSITION },
    });
    expect(worker.sent).toContain("setoption name UCI_Chess960 value false");
  });

  it("TC-P13S08-15: the engine service asks for Chess960 rules only for positions that need them", async () => {
    const mock = new MockEngineWorkerBridge({
      autoRespondReady: true,
      defaultBestMove: "e1b1",
    });
    const engine = new EngineServiceImpl(mock);
    await engine.init();

    const searchRequest = () => {
      const last = [...mock.getRequests()]
        .reverse()
        .find((r) => r.type === "SEARCH");
      return last?.type === "SEARCH" ? last.request : undefined;
    };

    await engine.searchBestMove({ fen: CASTLE_READY, depth: 1 });
    expect(searchRequest()?.chess960).toBe(true);

    await engine.searchBestMove({ fen: FEN_START_POSITION, depth: 1 });
    expect(searchRequest()).not.toHaveProperty("chess960");

    // Position 518 is the standard set-up: no Chess960 mode needed.
    await engine.searchBestMove({ fen: chess960StartFen(518), depth: 1 });
    expect(searchRequest()).not.toHaveProperty("chess960");

    // A caller can still ask for it explicitly.
    await engine.searchBestMove({
      fen: FEN_START_POSITION,
      depth: 1,
      chess960: true,
    });
    expect(searchRequest()?.chess960).toBe(true);
    engine.dispose();
  });

  it("TC-P13S08-16: engine lines with Chess960 castling read as SAN", () => {
    expect(formatPrincipalVariation(CASTLE_READY, ["e1b1", "e8h8"])).toBe(
      "1. O-O-O O-O"
    );
  });

  it("TC-P13S08-17: game-over checks read Chess960 positions", () => {
    expect(getTerminalScore(chess960StartFen(0))).toBeNull();
    // Shredder-FEN castling field on a checkmated position.
    expect(
      getTerminalScore(
        "rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w HAha - 1 3"
      )
    ).toEqual({ kind: "mate", winner: "b", moves: 0 });
  });
});
