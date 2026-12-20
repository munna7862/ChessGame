import {
  LIBRARY_MAX_CHARS,
  LIBRARY_MAX_GAMES,
  LIBRARY_MAX_GAME_CHARS,
  type GameLibrary,
  type LibraryEntry,
} from "./schema";

/** Limits of the stored library (P13-S39, decision 1). */
export interface LibraryLimits {
  readonly maxGames: number;
  readonly maxChars: number;
  readonly maxGameChars: number;
}

export const DEFAULT_LIBRARY_LIMITS: LibraryLimits = Object.freeze({
  maxGames: LIBRARY_MAX_GAMES,
  maxChars: LIBRARY_MAX_CHARS,
  maxGameChars: LIBRARY_MAX_GAME_CHARS,
});

/** What adding a finished game did. */
export type AddGameOutcome =
  /** A new entry; `removed` older unstarred games made room. */
  | {
      readonly kind: "added";
      readonly library: GameLibrary;
      readonly removed: number;
    }
  /** The game was already there: its entry was replaced, star and save time kept. */
  | {
      readonly kind: "replaced";
      readonly library: GameLibrary;
      readonly removed: number;
    }
  /** The game's PGN is over the per-game limit; the library is unchanged. */
  | { readonly kind: "too_large"; readonly library: GameLibrary }
  /**
   * Only starred games could have made room; the library is unchanged and
   * the game was not saved.
   */
  | { readonly kind: "no_room"; readonly library: GameLibrary };

/** Characters the library takes in storage (its JSON text). */
export function librarySize(library: GameLibrary): number {
  return JSON.stringify(library).length;
}

/** Newest first by save time; ties keep their order. */
function sortNewestFirst(entries: readonly LibraryEntry[]): LibraryEntry[] {
  return entries
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => b.entry.savedAt - a.entry.savedAt || a.index - b.index)
    .map(({ entry }) => entry);
}

/**
 * Adds a finished game, or replaces its entry when its id is already there
 * (keeping the user's star and the original save time). Past either limit,
 * the oldest games that are not starred are removed first; if only starred
 * games could make room, nothing changes.
 */
export function addGame(
  library: GameLibrary,
  entry: LibraryEntry,
  limits: LibraryLimits = DEFAULT_LIBRARY_LIMITS
): AddGameOutcome {
  if (entry.pgn.length > limits.maxGameChars) {
    return { kind: "too_large", library };
  }

  const existing = library.entries.find((e) => e.id === entry.id);
  const saved: LibraryEntry = existing
    ? { ...entry, starred: existing.starred, savedAt: existing.savedAt }
    : entry;
  let entries = sortNewestFirst(
    existing
      ? library.entries.map((e) => (e.id === entry.id ? saved : e))
      : [saved, ...library.entries]
  );

  let removed = 0;
  const fits = (list: LibraryEntry[]) =>
    list.length <= limits.maxGames &&
    librarySize({ version: 1, entries: list }) <= limits.maxChars;

  while (!fits(entries)) {
    // The oldest game that is not starred and is not the one being saved.
    let victim = -1;
    for (let i = entries.length - 1; i >= 0; i--) {
      const e = entries[i]!;
      if (!e.starred && e.id !== saved.id) {
        victim = i;
        break;
      }
    }
    if (victim === -1) {
      return { kind: "no_room", library };
    }
    entries = [...entries.slice(0, victim), ...entries.slice(victim + 1)];
    removed += 1;
  }

  return {
    kind: existing ? "replaced" : "added",
    library: { version: 1, entries },
    removed,
  };
}

export function deleteGame(library: GameLibrary, id: string): GameLibrary {
  return {
    version: 1,
    entries: library.entries.filter((e) => e.id !== id),
  };
}

export function setStarred(
  library: GameLibrary,
  id: string,
  starred: boolean
): GameLibrary {
  return {
    version: 1,
    entries: library.entries.map((e) => (e.id === id ? { ...e, starred } : e)),
  };
}
