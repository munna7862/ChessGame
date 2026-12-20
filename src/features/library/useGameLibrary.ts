import { useCallback, useRef, useState } from "react";
import {
  addGame,
  browserLibraryStorage,
  deleteGame,
  emptyLibrary,
  loadLibrary,
  saveLibrary,
  setStarred,
  DEFAULT_LIBRARY_LIMITS,
  type GameLibrary,
  type LibraryEntry,
  type LibraryLimits,
  type LibraryStorage,
} from "../../domain/library";

/** The library as the app holds it. */
export type LibraryState =
  | { readonly status: "unloaded" }
  | { readonly status: "ok"; readonly library: GameLibrary }
  | { readonly status: "damaged"; readonly raw: string }
  | { readonly status: "unavailable" };

/** What saving a finished game did, for the message shown to the user. */
export type SaveGameReport =
  | { readonly kind: "added" | "replaced"; readonly removed: number }
  | { readonly kind: "too_large" }
  | { readonly kind: "no_room" }
  | { readonly kind: "write_failed"; readonly reason: "quota" | "other" }
  | { readonly kind: "damaged" }
  | { readonly kind: "unavailable" };

export interface UseGameLibraryOptions {
  readonly storage?: LibraryStorage | null | undefined;
  readonly limits?: LibraryLimits | undefined;
}

export interface UseGameLibraryReturn {
  readonly state: LibraryState;
  /** Reads the stored library once; later calls keep what is held. */
  readonly load: () => LibraryState;
  readonly saveFinishedGame: (entry: LibraryEntry) => SaveGameReport;
  /** False when the write failed (the library is unchanged). */
  readonly remove: (id: string) => boolean;
  readonly star: (id: string, starred: boolean) => boolean;
  /** Replaces a damaged library with an empty one (the user agreed). */
  readonly startNew: () => boolean;
}

/**
 * The game library (P13-S39), read when it is first needed, not at
 * start-up. Every change is written at once; a failed write leaves both the
 * stored and the held library as they were.
 */
export function useGameLibrary({
  storage: customStorage,
  limits = DEFAULT_LIBRARY_LIMITS,
}: UseGameLibraryOptions = {}): UseGameLibraryReturn {
  const storageRef = useRef<LibraryStorage | null>(
    customStorage === undefined ? browserLibraryStorage() : customStorage
  );
  const [state, setState] = useState<LibraryState>({ status: "unloaded" });
  // The latest state, for callbacks that run before React re-renders.
  const stateRef = useRef<LibraryState>(state);

  const commit = useCallback((next: LibraryState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const load = useCallback((): LibraryState => {
    if (stateRef.current.status !== "unloaded") return stateRef.current;
    const loaded = loadLibrary(storageRef.current);
    const next: LibraryState =
      loaded.status === "ok"
        ? { status: "ok", library: loaded.library }
        : loaded.status === "damaged"
          ? { status: "damaged", raw: loaded.raw }
          : { status: "unavailable" };
    commit(next);
    return next;
  }, [commit]);

  const write = useCallback(
    (library: GameLibrary): ReturnType<typeof saveLibrary> => {
      const saved = saveLibrary(storageRef.current, library);
      if (saved.success) commit({ status: "ok", library });
      return saved;
    },
    [commit]
  );

  const saveFinishedGame = useCallback(
    (entry: LibraryEntry): SaveGameReport => {
      const current = load();
      if (current.status === "damaged") return { kind: "damaged" };
      if (current.status !== "ok") return { kind: "unavailable" };
      const outcome = addGame(current.library, entry, limits);
      if (outcome.kind === "too_large" || outcome.kind === "no_room") {
        return { kind: outcome.kind };
      }
      const saved = write(outcome.library);
      if (!saved.success) return { kind: "write_failed", reason: saved.reason };
      return { kind: outcome.kind, removed: outcome.removed };
    },
    [load, write, limits]
  );

  const change = useCallback(
    (update: (library: GameLibrary) => GameLibrary): boolean => {
      const current = load();
      if (current.status !== "ok") return false;
      return write(update(current.library)).success;
    },
    [load, write]
  );

  const remove = useCallback(
    (id: string) => change((library) => deleteGame(library, id)),
    [change]
  );
  const star = useCallback(
    (id: string, starred: boolean) =>
      change((library) => setStarred(library, id, starred)),
    [change]
  );
  const startNew = useCallback(() => write(emptyLibrary()).success, [write]);

  return { state, load, saveFinishedGame, remove, star, startNew };
}
