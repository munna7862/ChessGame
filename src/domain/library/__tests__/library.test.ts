import { describe, it, expect } from "vitest";
import {
  DEFAULT_LIBRARY_FILTERS,
  GameLibraryV1Schema,
  LIBRARY_STORAGE_KEY,
  addGame,
  deleteGame,
  emptyLibrary,
  filterLibrary,
  librarySize,
  loadLibrary,
  saveLibrary,
  setStarred,
  userOutcome,
  type GameLibrary,
  type LibraryEntry,
  type LibraryStorage,
} from "..";

/**
 * Phase 13 · Sprint 39: the game library's domain.
 * Reference: docs/testing/test_cases_catalog_P13_S39.md (TC-P13S39-01 to -08)
 */

const DAY = 24 * 60 * 60 * 1000;
const T0 = new Date(2026, 11, 1, 12, 0).getTime();

function entry(i: number, patch: Partial<LibraryEntry> = {}): LibraryEntry {
  return {
    id: `g${i}`,
    savedAt: T0 + i * DAY,
    startedAt: T0 + i * DAY - 600_000,
    endedAt: T0 + i * DAY,
    mode: "human_vs_engine",
    variant: "standard",
    players: {
      w: { name: "You", type: "human" },
      b: { name: "Stockfish", type: "engine", elo: 1800 },
    },
    result: "1-0",
    termination: "checkmate",
    plies: 20 + i,
    eco: "C20",
    opening: "King's Pawn Game",
    hintsUsed: { w: 0, b: 0 },
    starred: false,
    pgn: `[Event "g${i}"]\n\n1. e4 e5 *`,
    ...patch,
  };
}

function library(entries: LibraryEntry[]): GameLibrary {
  return {
    version: 1,
    entries: [...entries].sort((a, b) => b.savedAt - a.savedAt),
  };
}

class MemoryStorage implements LibraryStorage {
  readonly data = new Map<string, string>();
  failWith: Error | null = null;
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    if (this.failWith) throw this.failWith;
    this.data.set(key, value);
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
}

describe("Game library domain (P13-S39)", () => {
  it("TC-P13S39-01: the schema takes a valid or empty library and refuses bad ones", () => {
    expect(GameLibraryV1Schema.safeParse(emptyLibrary()).success).toBe(true);
    expect(GameLibraryV1Schema.safeParse(library([entry(1)])).success).toBe(
      true
    );
    expect(
      GameLibraryV1Schema.safeParse({ version: 2, entries: [] }).success
    ).toBe(false);
    const { pgn: _p, ...noPgn } = entry(1);
    expect(
      GameLibraryV1Schema.safeParse({ version: 1, entries: [noPgn] }).success
    ).toBe(false);
    expect(
      GameLibraryV1Schema.safeParse({
        version: 1,
        entries: [{ ...entry(1), result: "2-0" }],
      }).success
    ).toBe(false);
    expect(
      GameLibraryV1Schema.safeParse({
        version: 1,
        entries: [{ ...entry(1), plies: -1 }],
      }).success
    ).toBe(false);
  });

  it("TC-P13S39-02: adding a game keeps it whole, newest first", () => {
    const first = addGame(emptyLibrary(), entry(1));
    expect(first.kind).toBe("added");
    const second = addGame(first.library, entry(2));
    expect(second.kind).toBe("added");
    if (second.kind !== "added") return;
    expect(second.library.entries.map((e) => e.id)).toEqual(["g2", "g1"]);
    expect(second.library.entries[1]).toEqual(entry(1));
    expect(second.removed).toBe(0);
  });

  it("TC-P13S39-03: saving the same game again replaces it and keeps its star and save time", () => {
    let lib = library([entry(1), entry(2)]);
    lib = setStarred(lib, "g1", true);
    const again = addGame(
      lib,
      entry(1, { savedAt: T0 + 99 * DAY, plies: 77, hintsUsed: { w: 2, b: 0 } })
    );
    expect(again.kind).toBe("replaced");
    expect(again.library.entries).toHaveLength(2);
    const g1 = again.library.entries.find((e) => e.id === "g1")!;
    expect(g1.starred).toBe(true);
    expect(g1.savedAt).toBe(T0 + DAY);
    expect(g1.plies).toBe(77);
    expect(g1.hintsUsed).toEqual({ w: 2, b: 0 });
    // Still in its place in the date order.
    expect(again.library.entries.map((e) => e.id)).toEqual(["g2", "g1"]);
  });

  it("TC-P13S39-04: past the game limit the oldest unstarred game goes; starred games stay", () => {
    const limits = { maxGames: 3, maxChars: 1_000_000, maxGameChars: 10_000 };
    const lib = library([entry(1, { starred: true }), entry(2), entry(3)]);
    const out = addGame(lib, entry(4), limits);
    expect(out.kind).toBe("added");
    if (out.kind !== "added") return;
    expect(out.removed).toBe(1);
    expect(out.library.entries.map((e) => e.id)).toEqual(["g4", "g3", "g1"]);
  });

  it("TC-P13S39-04: past the size limit the oldest unstarred games go until it fits", () => {
    const big = (i: number, starred = false) =>
      entry(i, { starred, pgn: `[Event "g${i}"]\n\n${"x".repeat(900)} *` });
    const lib = library([big(1), big(2, true), big(3), big(4)]);
    const maxChars = librarySize(lib) + 100;
    const out = addGame(lib, big(5), {
      maxGames: 100,
      maxChars,
      maxGameChars: 10_000,
    });
    expect(out.kind).toBe("added");
    if (out.kind !== "added") return;
    expect(out.removed).toBe(1);
    expect(out.library.entries.map((e) => e.id)).toEqual([
      "g5",
      "g4",
      "g3",
      "g2",
    ]);
    expect(librarySize(out.library)).toBeLessThanOrEqual(maxChars);
  });

  it("TC-P13S39-04b: when only starred games could make room, nothing changes", () => {
    const lib = library([
      entry(1, { starred: true }),
      entry(2, { starred: true }),
    ]);
    const out = addGame(lib, entry(3), {
      maxGames: 2,
      maxChars: 1_000_000,
      maxGameChars: 10_000,
    });
    expect(out.kind).toBe("no_room");
    expect(out.library).toBe(lib);

    const bySize = addGame(lib, entry(3, { pgn: "x".repeat(2_000) }), {
      maxGames: 100,
      maxChars: librarySize(lib) + 500,
      maxGameChars: 10_000,
    });
    expect(bySize.kind).toBe("no_room");
    expect(bySize.library).toBe(lib);
  });

  it("TC-P13S39-05: a game over the per-game limit is refused and the library is unchanged", () => {
    const lib = library([entry(1)]);
    const out = addGame(lib, entry(2, { pgn: "x".repeat(100_001) }));
    expect(out.kind).toBe("too_large");
    expect(out.library).toBe(lib);
  });

  it("TC-P13S39-06: a failed write leaves the stored library and the main state as they were", () => {
    const storage = new MemoryStorage();
    storage.data.set("chessforge_state_v1", "MAIN");
    expect(saveLibrary(storage, library([entry(1)]))).toEqual({
      success: true,
    });
    const before = storage.data.get(LIBRARY_STORAGE_KEY);

    const quota = new Error("The quota has been exceeded.");
    quota.name = "QuotaExceededError";
    storage.failWith = quota;
    expect(saveLibrary(storage, library([entry(1), entry(2)]))).toEqual({
      success: false,
      reason: "quota",
    });
    storage.failWith = new Error("disk gone");
    expect(saveLibrary(storage, library([entry(2)]))).toEqual({
      success: false,
      reason: "other",
    });
    expect(storage.data.get(LIBRARY_STORAGE_KEY)).toBe(before);
    expect(storage.data.get("chessforge_state_v1")).toBe("MAIN");
  });

  it("TC-P13S39-07: a damaged library is reported with its raw text", () => {
    const storage = new MemoryStorage();
    expect(loadLibrary(storage)).toEqual({
      status: "ok",
      library: emptyLibrary(),
    });
    storage.data.set(LIBRARY_STORAGE_KEY, "{not json");
    expect(loadLibrary(storage)).toEqual({
      status: "damaged",
      raw: "{not json",
    });
    const wrong = JSON.stringify({ version: 1, entries: [{ id: "x" }] });
    storage.data.set(LIBRARY_STORAGE_KEY, wrong);
    expect(loadLibrary(storage)).toEqual({ status: "damaged", raw: wrong });
    expect(loadLibrary(null)).toEqual({ status: "unavailable" });
  });

  it("TC-P13S39-08: filters by result, mode, player, opening and date, and sorts", () => {
    const games = [
      entry(1), // HvE, you White, won
      entry(2, {
        players: {
          w: { name: "Stockfish", type: "engine", difficulty: 3 },
          b: { name: "You", type: "human" },
        },
        result: "1-0",
        eco: "B20",
        opening: "Sicilian Defense",
        plies: 80,
      }), // HvE, you Black, lost
      entry(3, { result: "1/2-1/2", termination: "stalemate" }),
      entry(4, {
        mode: "human_vs_human",
        players: {
          w: { name: "Ana", type: "human" },
          b: { name: "Ben", type: "human" },
        },
        result: "0-1",
        plies: 5,
      }),
    ];
    expect(userOutcome(games[0]!)).toBe("won");
    expect(userOutcome(games[1]!)).toBe("lost");
    expect(userOutcome(games[3]!)).toBeNull();

    const ids = (patch: Partial<typeof DEFAULT_LIBRARY_FILTERS>) =>
      filterLibrary(games, { ...DEFAULT_LIBRARY_FILTERS, ...patch }).map(
        (e) => e.id
      );
    expect(ids({})).toEqual(["g4", "g3", "g2", "g1"]);
    expect(ids({ outcome: "won" })).toEqual(["g1"]);
    expect(ids({ outcome: "lost" })).toEqual(["g2"]);
    expect(ids({ outcome: "drawn" })).toEqual(["g3"]);
    expect(ids({ outcome: "black" })).toEqual(["g4"]);
    expect(ids({ outcome: "white" })).toEqual(["g2", "g1"]);
    expect(ids({ mode: "human_vs_human" })).toEqual(["g4"]);
    expect(ids({ opponent: "ana" })).toEqual(["g4"]);
    expect(ids({ opening: "sicil" })).toEqual(["g2"]);
    expect(ids({ opening: "b20" })).toEqual(["g2"]);
    expect(ids({ from: "2026-12-04", to: "2026-12-05" })).toEqual(["g4", "g3"]);
    expect(ids({ sort: "oldest" })).toEqual(["g1", "g2", "g3", "g4"]);
    expect(ids({ sort: "longest" })[0]).toBe("g2");
    expect(ids({ sort: "shortest" })[0]).toBe("g4");
  });

  it("deletes and stars by id", () => {
    const lib = library([entry(1), entry(2)]);
    expect(deleteGame(lib, "g1").entries.map((e) => e.id)).toEqual(["g2"]);
    expect(setStarred(lib, "g2", true).entries[0]!.starred).toBe(true);
  });
});
