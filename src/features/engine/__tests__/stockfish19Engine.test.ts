import { describe, it, expect, beforeEach } from "vitest";
import {
  StockfishWorkerBridge,
  STOCKFISH_WORKER_SCRIPT,
  type IWorkerLike,
} from "../StockfishWorkerBridge";
import { EngineServiceImpl } from "../EngineServiceImpl";
import { formatGo, parseUciLine, parseUciMoveToInput } from "../uciProtocol";
import type { EngineWorkerResponse } from "../types";
import {
  DIFFICULTY_PRESETS,
  ELO_SEARCH_MOVETIME_MS,
  buildEngineStrengthSearchOptions,
  clampUiElo,
  eloPickDepth,
  eloSkillLevel,
  engineStrengthOf,
  formatEngineStrength,
} from "../difficulty";

/**
 * Phase 13 · Sprint 37: Stockfish 19 Lite and Elo opponents.
 * Golden lines are Stockfish 19 Lite WASM's real output (2026-12-20).
 */

const SF19 = {
  networkNote:
    "info string Network replica 1: Local memory. Shared memory not supported by the OS. Local allocation fallback.",
  nnueNote: "info string NNUE evaluation using nn-61e7af4bb97d.nnue enabled",
  depth3:
    "info depth 3 seldepth 4 multipv 1 score cp 15 wdl 33 957 10 nodes 1180 nps 131111 hashfull 0 time 9 pv e2e4 e7e5 g1f3",
  mated: "info depth 0 score mate 0",
  stalemated: "info depth 0 score cp 0",
  noMove: "bestmove (none)",
};

class MockWorker implements IWorkerLike {
  public sent: string[] = [];
  private listeners = new Set<(e: MessageEvent) => void>();

  public postMessage(message: unknown): void {
    if (typeof message === "string") this.sent.push(message);
  }
  public addEventListener(
    type: string,
    listener: (event: MessageEvent | ErrorEvent) => void
  ): void {
    if (type === "message") {
      this.listeners.add(listener as (e: MessageEvent) => void);
    }
  }
  public removeEventListener(
    type: string,
    listener: (event: MessageEvent | ErrorEvent) => void
  ): void {
    if (type === "message") {
      this.listeners.delete(listener as (e: MessageEvent) => void);
    }
  }
  public terminate(): void {
    this.listeners.clear();
  }
  public emit(data: string): void {
    for (const l of this.listeners) l({ data } as MessageEvent);
  }
}

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

function search(
  bridge: StockfishWorkerBridge,
  token: string,
  extra: Record<string, unknown> = {}
): void {
  bridge.postMessage({
    type: "SEARCH",
    request: { searchToken: token, fen: START_FEN, ...extra },
  });
}

describe("P13-S37: Stockfish 19 Lite engine and Elo opponents", () => {
  describe("worker script", () => {
    it("loads the vendored Stockfish 19 Lite single-threaded build", () => {
      expect(STOCKFISH_WORKER_SCRIPT).toBe(
        "/vendor/stockfish/stockfish-19-lite-single.js"
      );
    });
  });

  describe("TC-P13S37-02 and -03: Stockfish 19 output", () => {
    it("ignores info string lines", () => {
      expect(parseUciLine(SF19.networkNote)).toEqual({
        type: "IGNORED",
        raw: SF19.networkNote,
      });
      expect(parseUciLine(SF19.nnueNote)).toEqual({
        type: "IGNORED",
        raw: SF19.nnueNote,
      });
    });

    it("parses an info line with wdl and hashfull without shifting tokens", () => {
      expect(parseUciLine(SF19.depth3)).toEqual({
        type: "INFO",
        raw: SF19.depth3,
        depth: 3,
        seldepth: 4,
        multipv: 1,
        scoreCp: 15,
        nodes: 1180,
        nps: 131111,
        timeMs: 9,
        pv: ["e2e4", "e7e5", "g1f3"],
      });
    });

    it("emits no search progress for an info string line", () => {
      const worker = new MockWorker();
      const bridge = new StockfishWorkerBridge(() => worker);
      const received: EngineWorkerResponse[] = [];
      bridge.onMessage((m) => received.push(m));
      search(bridge, "t1", { movetimeMs: 100 });
      worker.emit(`${SF19.networkNote}\n${SF19.depth3}\n`);
      const infos = received.filter((m) => m.type === "SEARCH_INFO");
      expect(infos).toHaveLength(1);
      expect(infos[0]).toMatchObject({ depth: 3, scoreCp: 15 });
    });
  });

  describe("TC-P13S37-04: mated and stalemated sides", () => {
    it.each([
      ["mated", SF19.mated],
      ["stalemated", SF19.stalemated],
    ])(
      "a %s position resolves the search with no move",
      async (_label, info) => {
        const worker = new MockWorker();
        const service = new EngineServiceImpl(
          () => new StockfishWorkerBridge(() => worker)
        );
        const init = service.init();
        worker.emit("uciok\n");
        worker.emit("readyok\n");
        await init;

        const result = service.searchBestMove({
          fen: "7k/5Q2/6K1/8/8/8/8/8 b - - 0 1",
          movetimeMs: 100,
        });
        worker.emit(`${SF19.networkNote}\n${info}\n${SF19.noMove}\n`);
        const resolved = await result;
        expect(resolved.bestMoveUci).toBe("(none)");
        expect(parseUciMoveToInput(resolved.bestMoveUci)).toBeNull();
        expect(service.state).toBe("ready");
      }
    );
  });

  describe("TC-P13S37-05: each search states its own strength", () => {
    let worker: MockWorker;
    let bridge: StockfishWorkerBridge;

    beforeEach(() => {
      worker = new MockWorker();
      bridge = new StockfishWorkerBridge(() => worker);
    });

    it("an Elo search sets UCI_Elo and UCI_LimitStrength before go", () => {
      search(bridge, "e1", { elo: 1800, depth: 4, movetimeMs: 2000 });
      const goIdx = worker.sent.findIndex((c) => c.startsWith("go"));
      expect(worker.sent.slice(0, goIdx)).toEqual(
        expect.arrayContaining([
          "setoption name UCI_Elo value 1800",
          "setoption name UCI_LimitStrength value true",
        ])
      );
      expect(
        worker.sent.indexOf("setoption name UCI_Elo value 1800")
      ).toBeLessThan(
        worker.sent.indexOf("setoption name UCI_LimitStrength value true")
      );
    });

    it("the next full-strength search turns UCI_LimitStrength off first", () => {
      search(bridge, "e1", { elo: 1800, depth: 4, movetimeMs: 2000 });
      worker.emit("bestmove e2e4\n");
      worker.sent = [];
      search(bridge, "f1", { skillLevel: 20, depth: 14, movetimeMs: 700 });
      const goIdx = worker.sent.findIndex((c) => c.startsWith("go"));
      expect(worker.sent.slice(0, goIdx)).toContain(
        "setoption name UCI_LimitStrength value false"
      );
      expect(worker.sent.some((c) => c.includes("UCI_Elo"))).toBe(false);
    });

    it("two Elo searches in a row with the same Elo send nothing new", () => {
      search(bridge, "e1", { elo: 1800, depth: 4, movetimeMs: 2000 });
      worker.emit("bestmove e2e4\n");
      worker.sent = [];
      search(bridge, "e2", { elo: 1800, depth: 4, movetimeMs: 2000 });
      expect(worker.sent.some((c) => c.includes("UCI_"))).toBe(false);
    });

    it("a level search never turns UCI_LimitStrength on", () => {
      search(bridge, "l1", { skillLevel: 6, depth: 5, movetimeMs: 800 });
      expect(worker.sent.some((c) => c.includes("UCI_LimitStrength"))).toBe(
        false
      );
    });

    it("a restarted worker starts again from Stockfish's defaults", () => {
      search(bridge, "e1", { elo: 1800, depth: 4, movetimeMs: 2000 });
      bridge.terminate();
      worker.sent = [];
      search(bridge, "e2", { elo: 1800, depth: 4, movetimeMs: 2000 });
      expect(worker.sent).toContain("setoption name UCI_Elo value 1800");
      expect(worker.sent).toContain(
        "setoption name UCI_LimitStrength value true"
      );
    });
  });

  describe("TC-P13S37-06: Elo search limits", () => {
    it("eloPickDepth follows Stockfish 19's skill curve", () => {
      expect(eloPickDepth(1350)).toBe(1);
      expect(eloPickDepth(1800)).toBe(4);
      expect(eloPickDepth(2500)).toBe(7);
      expect(eloPickDepth(3150)).toBe(18);
      expect(eloSkillLevel(1320)).toBe(0);
      expect(eloSkillLevel(3190)).toBeCloseTo(18.378, 3);
    });

    it("pick depth never falls as the Elo rises", () => {
      let last = 0;
      for (let elo = 1320; elo <= 3190; elo += 10) {
        const d = eloPickDepth(elo);
        expect(d).toBeGreaterThanOrEqual(last);
        last = d;
      }
    });

    it("an Elo search sends both its depth and its move time", () => {
      const worker = new MockWorker();
      const bridge = new StockfishWorkerBridge(() => worker);
      search(bridge, "e1", { elo: 1800, depth: 4, movetimeMs: 2000 });
      expect(worker.sent).toContain("go depth 4 movetime 2000");
    });

    it("a level search keeps its move time alone, as before", () => {
      const worker = new MockWorker();
      const bridge = new StockfishWorkerBridge(() => worker);
      search(bridge, "l1", { skillLevel: 6, depth: 5, movetimeMs: 800 });
      expect(worker.sent).toContain("go movetime 800");
      expect(formatGo({ depth: 5, movetimeMs: 800 })).toBe("go movetime 800");
    });

    it("an Elo opponent searches 2 s at most, cut by the clock", () => {
      const untimed = buildEngineStrengthSearchOptions({
        strength: { kind: "elo", elo: 1800 },
        fen: START_FEN,
      });
      expect(untimed).toMatchObject({
        elo: 1800,
        depth: 4,
        movetimeMs: ELO_SEARCH_MOVETIME_MS,
      });
      expect(untimed.skillLevel).toBeUndefined();

      const timed = buildEngineStrengthSearchOptions({
        strength: { kind: "elo", elo: 2500 },
        fen: START_FEN,
        isTimedGame: true,
        remainingMs: 10_000,
      });
      expect(timed.movetimeMs).toBe(500);
    });

    it("a level opponent keeps its level's settings", () => {
      for (const preset of DIFFICULTY_PRESETS) {
        const opts = buildEngineStrengthSearchOptions({
          strength: { kind: "level", level: preset.level },
          fen: START_FEN,
        });
        expect(opts).toMatchObject({
          skillLevel: preset.skillLevel,
          depth: preset.depth,
          movetimeMs: preset.movetimeMs,
        });
        expect(opts.elo).toBeUndefined();
      }
    });
  });

  describe("TC-P13S37-13: no silent fallback to Level 3", () => {
    it("an engine player with an Elo plays at that Elo", () => {
      expect(engineStrengthOf({ elo: 2200 })).toEqual({
        kind: "elo",
        elo: 2200,
      });
      expect(engineStrengthOf({ difficulty: 5, elo: 2200 })).toEqual({
        kind: "elo",
        elo: 2200,
      });
    });

    it("an older save with neither still plays Level 3", () => {
      expect(engineStrengthOf({})).toEqual({ kind: "level", level: 3 });
    });

    it("formats the strength for labels", () => {
      expect(formatEngineStrength({ kind: "elo", elo: 1800 })).toBe("Elo 1800");
      expect(formatEngineStrength({ kind: "level", level: 4 })).toBe("Level 4");
    });

    it("rounds typed Elo values to the offered steps and range", () => {
      expect(clampUiElo(1825)).toBe(1850);
      expect(clampUiElo(1000)).toBe(1350);
      expect(clampUiElo(4000)).toBe(3150);
      expect(clampUiElo(Number.NaN)).toBe(1600);
    });
  });
});
