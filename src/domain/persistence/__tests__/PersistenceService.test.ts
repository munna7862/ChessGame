import { describe, it, expect } from "vitest";
import { PersistenceService } from "../PersistenceService";
import { InMemoryPersistenceAdapter } from "../adapters/InMemoryPersistenceAdapter";
import {
  createDefaultPersistedState,
  PersistedActiveGameSchema,
  type PersistedStateV1,
} from "../schema";
import { isErr, isOk } from "../errors";
import { createGameSession } from "../../../features/game/GameSessionController";
import { resolveNewGameSession } from "../../../features/game/types";
import {
  ENDGAME_PROGRESS_KEY,
  loadSolvedDrills,
  markDrillSolved,
} from "../../../features/training/endgameProgress";

describe("PersistenceService (TC-PERSIST-06 to TC-PERSIST-11)", () => {
  const fixedTime = 1700000000000;
  const timeProvider = () => fixedTime;

  it("saves and loads valid versioned state using in-memory adapter (TC-PERSIST-06 & TC-PERSIST-07)", () => {
    const adapter = new InMemoryPersistenceAdapter();
    const service = new PersistenceService({ adapter, timeProvider });

    const state = createDefaultPersistedState(timeProvider);
    state.settings.boardTheme = "ocean";
    state.settings.engineDifficulty = 5;

    const saveRes = service.save(state);
    expect(isOk(saveRes)).toBe(true);

    const loadRes = service.load();
    expect(isOk(loadRes)).toBe(true);
    if (isOk(loadRes)) {
      expect(loadRes.data).toEqual(state);
    }
  });

  it("returns ok(null) when storage has no data (TC-PERSIST-08)", () => {
    const adapter = new InMemoryPersistenceAdapter();
    const service = new PersistenceService({ adapter, timeProvider });

    const loadRes = service.load();
    expect(loadRes).toEqual({ success: true, data: null });
  });

  it("returns PARSE_ERROR when raw stored data is not valid JSON (TC-PERSIST-09)", () => {
    const adapter = new InMemoryPersistenceAdapter();
    adapter.setItem("chessforge_state_v1", "corrupt { json {{");
    const service = new PersistenceService({ adapter, timeProvider });

    const loadRes = service.load();
    expect(isErr(loadRes)).toBe(true);
    if (isErr(loadRes)) {
      expect(loadRes.error.code).toBe("PARSE_ERROR");
      expect(loadRes.error.message).toContain("Failed to parse persisted JSON");
    }
  });

  it("returns VALIDATION_FAILED when stored JSON does not match schema (TC-PERSIST-10)", () => {
    const adapter = new InMemoryPersistenceAdapter();
    adapter.setItem(
      "chessforge_state_v1",
      JSON.stringify({ version: 1, invalidField: true })
    );
    const service = new PersistenceService({ adapter, timeProvider });

    const loadRes = service.load();
    expect(isErr(loadRes)).toBe(true);
    if (isErr(loadRes)) {
      expect(loadRes.error.code).toBe("VALIDATION_FAILED");
    }
  });

  it("loadWithFallback gracefully returns fallback state on errors or missing data (TC-PERSIST-11)", () => {
    const adapter = new InMemoryPersistenceAdapter();
    const service = new PersistenceService({ adapter, timeProvider });

    // Missing data case
    const fallback1 = service.loadWithFallback();
    expect(fallback1.version).toBe(1);
    expect(fallback1.settings.boardTheme).toBe("classic");

    // Corrupt JSON case
    adapter.setItem("chessforge_state_v1", "corrupt_data");
    const fallback2 = service.loadWithFallback();
    expect(fallback2.version).toBe(1);
    expect(fallback2.settings.boardTheme).toBe("classic");

    // Custom fallback state
    const customFallback: PersistedStateV1 = {
      version: 1,
      updatedAt: fixedTime,
      settings: { ...fallback1.settings, boardTheme: "slate" },
      activeGame: null,
      metadata: {},
    };
    const fallbackCustom = service.loadWithFallback(customFallback);
    expect(fallbackCustom.settings.boardTheme).toBe("slate");
  });

  it("saveSettings incrementally updates only settings and updates timestamp", () => {
    const adapter = new InMemoryPersistenceAdapter();
    let currentTime = 1000;
    const service = new PersistenceService({
      adapter,
      timeProvider: () => currentTime,
    });

    const initial = createDefaultPersistedState(() => currentTime);
    service.save(initial);

    currentTime = 2000;
    const saveSettingsRes = service.saveSettings({
      ...initial.settings,
      boardTheme: "wood",
      soundEnabled: false,
    });
    expect(isOk(saveSettingsRes)).toBe(true);

    const loaded = service.loadWithFallback();
    expect(loaded.settings.boardTheme).toBe("wood");
    expect(loaded.settings.soundEnabled).toBe(false);
    expect(loaded.updatedAt).toBe(2000);
  });

  it("saveActiveGame updates and clears active game snapshot cleanly", () => {
    const adapter = new InMemoryPersistenceAdapter();
    const service = new PersistenceService({ adapter, timeProvider });

    const saveGameRes = service.saveActiveGame({
      id: "active-123",
      mode: "human_vs_human",
      fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
      moveHistorySan: [],
      players: {
        w: { id: "p1", name: "White", color: "w", type: "human" },
        b: { id: "p2", name: "Black", color: "b", type: "human" },
      },
      userOrientation: "w",
      startedAt: fixedTime,
      updatedAt: fixedTime,
    });
    expect(isOk(saveGameRes)).toBe(true);

    let loaded = service.loadWithFallback();
    expect(loaded.activeGame?.id).toBe("active-123");

    // Clear active game
    service.saveActiveGame(null);
    loaded = service.loadWithFallback();
    expect(loaded.activeGame).toBeNull();
  });

  it("clear() removes the state from storage", () => {
    const adapter = new InMemoryPersistenceAdapter();
    const service = new PersistenceService({ adapter, timeProvider });

    service.save(createDefaultPersistedState(timeProvider));
    expect(service.loadWithFallback().version).toBe(1);

    const clearRes = service.clear();
    expect(isOk(clearRes)).toBe(true);
    expect(service.load()).toEqual({ success: true, data: null });
  });
});

/**
 * Phase 13 · Sprint 31: Computer vs Computer
 * Reference: docs/testing/test_cases_catalog_P13_S31.md
 */
describe("saving every game mode (P13-S31)", () => {
  const fixedTime = 1700000000000;
  const timeProvider = () => fixedTime;

  function snapshot(
    mode: string,
    whiteType: "human" | "engine",
    blackType: "human" | "engine",
    difficulties: { w?: number; b?: number } = {}
  ) {
    return {
      id: `save-${mode}`,
      mode,
      fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",
      moveHistorySan: ["e4", "e5"],
      players: {
        w: {
          id: "player-w",
          name: "White side",
          color: "w" as const,
          type: whiteType,
          ...(difficulties.w !== undefined
            ? { difficulty: difficulties.w }
            : {}),
        },
        b: {
          id: "player-b",
          name: "Black side",
          color: "b" as const,
          type: blackType,
          ...(difficulties.b !== undefined
            ? { difficulty: difficulties.b }
            : {}),
        },
      },
      userOrientation: "w" as const,
      startedAt: fixedTime - 10_000,
      updatedAt: fixedTime,
    };
  }

  it("TC-P13S31-02: a Computer vs Computer game saves and reloads with both engines' levels; the older modes still save; an unknown mode is refused", () => {
    const service = new PersistenceService({
      adapter: new InMemoryPersistenceAdapter(),
      timeProvider,
    });

    // The autosave path: a two-engine session's own snapshot.
    const session = createGameSession(
      resolveNewGameSession({
        mode: "engine_vs_engine",
        player1Name: "",
        player2Name: "",
        player1Color: "w",
        whiteDifficulty: 2,
        blackDifficulty: 7,
      }).config
    );
    session.makeMove({ from: "e2", to: "e4" });
    session.makeMove({ from: "e7", to: "e5" });
    expect(service.saveActiveGame(session.toSnapshot("w"))).toEqual({
      success: true,
      data: undefined,
    });
    const reloaded = service.load();
    expect(isOk(reloaded)).toBe(true);
    if (isOk(reloaded)) {
      const active = reloaded.data?.activeGame;
      expect(active?.mode).toBe("engine_vs_engine");
      expect(active?.moveHistorySan).toEqual(["e4", "e5"]);
      expect(active?.players.w).toMatchObject({
        type: "engine",
        difficulty: 2,
      });
      expect(active?.players.b).toMatchObject({
        type: "engine",
        difficulty: 7,
      });
    }

    for (const legacy of [
      snapshot("human_vs_human", "human", "human"),
      snapshot("human_vs_engine", "human", "engine", { b: 3 }),
    ]) {
      const game = PersistedActiveGameSchema.parse(legacy);
      expect(isOk(service.saveActiveGame(game))).toBe(true);
      const loaded = service.load();
      expect(isOk(loaded)).toBe(true);
      if (isOk(loaded)) {
        expect(loaded.data?.activeGame).toEqual(game);
      }
    }

    const unknown = PersistedActiveGameSchema.safeParse(
      snapshot("engine_tournament", "engine", "engine")
    );
    expect(unknown.success).toBe(false);
    if (!unknown.success) {
      expect(unknown.error.issues[0]?.path).toEqual(["mode"]);
    }
  });
});

describe("one metadata entry: endgame progress (P13-S32)", () => {
  const timeProvider = () => 1_700_000_000_000;

  it("TC-P13S32-04: solved drills round-trip; an invalid value reads as none, keeps load() working and is replaced; other state is kept", () => {
    expect(ENDGAME_PROGRESS_KEY).toBe("endgameTrainer");

    const adapter = new InMemoryPersistenceAdapter();
    const service = new PersistenceService({ adapter, timeProvider });
    const session = createGameSession(
      resolveNewGameSession({
        mode: "human_vs_engine",
        player1Name: "You",
        player2Name: "Stockfish",
        player1Color: "w",
      }).config
    );
    session.makeMove({ from: "e2", to: "e4" });
    const activeGame = PersistedActiveGameSchema.parse(session.toSnapshot("w"));
    const state: PersistedStateV1 = {
      ...createDefaultPersistedState(timeProvider),
      activeGame,
      metadata: { other: { kept: true } },
    };
    state.settings.boardTheme = "ocean";
    expect(isOk(service.save(state))).toBe(true);

    // Nothing saved yet: no progress.
    expect(service.loadMetadataEntry(ENDGAME_PROGRESS_KEY)).toBeUndefined();
    expect(loadSolvedDrills(service)).toEqual([]);

    markDrillSolved(service, "kqk");
    markDrillSolved(service, "philidor");
    markDrillSolved(service, "kqk");
    expect(loadSolvedDrills(service)).toEqual(["kqk", "philidor"]);
    expect(service.loadMetadataEntry(ENDGAME_PROGRESS_KEY)).toEqual({
      solved: ["kqk", "philidor"],
    });

    // A fresh service on the same storage reads the same progress, and the
    // rest of the state is as it was.
    const reloaded = new PersistenceService({ adapter, timeProvider });
    expect(loadSolvedDrills(reloaded)).toEqual(["kqk", "philidor"]);
    const loaded = reloaded.load();
    expect(isOk(loaded)).toBe(true);
    if (isOk(loaded)) {
      expect(loaded.data?.activeGame).toEqual(activeGame);
      expect(loaded.data?.settings.boardTheme).toBe("ocean");
      expect(loaded.data?.metadata?.other).toEqual({ kept: true });
    }

    // Invalid values: none of them breaks load(), all read as no progress.
    for (const invalid of [{ solved: 5 }, "solved", null, [1, 2]]) {
      expect(
        isOk(reloaded.saveMetadataEntry(ENDGAME_PROGRESS_KEY, invalid))
      ).toBe(true);
      const afterInvalid = reloaded.load();
      expect(isOk(afterInvalid)).toBe(true);
      if (isOk(afterInvalid)) {
        expect(afterInvalid.data?.activeGame).toEqual(activeGame);
      }
      expect(loadSolvedDrills(reloaded)).toEqual([]);
    }

    // The next save replaces the invalid value.
    markDrillSolved(reloaded, "lucena");
    expect(reloaded.loadMetadataEntry(ENDGAME_PROGRESS_KEY)).toEqual({
      solved: ["lucena"],
    });
    expect(reloaded.loadMetadataEntry("other")).toEqual({ kept: true });
    expect(loadSolvedDrills(undefined)).toEqual([]);
  });
});
