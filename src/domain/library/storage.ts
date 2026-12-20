import {
  GameLibraryV1Schema,
  LIBRARY_STORAGE_KEY,
  emptyLibrary,
  type GameLibrary,
} from "./schema";

/** Reading the stored library. */
export type LibraryLoadResult =
  | { readonly status: "ok"; readonly library: GameLibrary }
  /**
   * The stored text is not a valid library. It is kept as it is: never
   * used, never overwritten without the user's agreement (decision 4).
   */
  | { readonly status: "damaged"; readonly raw: string }
  | { readonly status: "unavailable" };

/** Writing the library. */
export type LibrarySaveResult =
  | { readonly success: true }
  | { readonly success: false; readonly reason: "quota" | "other" };

/** The storage the library lives in (`localStorage` in the app). */
export interface LibraryStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function browserLibraryStorage(): LibraryStorage | null {
  try {
    return typeof window !== "undefined" && window.localStorage
      ? window.localStorage
      : null;
  } catch {
    return null;
  }
}

export function loadLibrary(
  storage: LibraryStorage | null,
  key: string = LIBRARY_STORAGE_KEY
): LibraryLoadResult {
  if (!storage) return { status: "unavailable" };
  let raw: string | null;
  try {
    raw = storage.getItem(key);
  } catch {
    return { status: "unavailable" };
  }
  if (raw === null) return { status: "ok", library: emptyLibrary() };
  try {
    const parsed = GameLibraryV1Schema.safeParse(JSON.parse(raw));
    if (parsed.success) return { status: "ok", library: parsed.data };
  } catch {
    // Not JSON: damaged, like a library that fails validation.
  }
  return { status: "damaged", raw };
}

function isQuotaError(e: unknown): boolean {
  if (!(e instanceof Error)) return false;
  return (
    e.name === "QuotaExceededError" ||
    e.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
    /quota/i.test(e.message)
  );
}

/** Writes the library; on failure the stored library is left as it was. */
export function saveLibrary(
  storage: LibraryStorage | null,
  library: GameLibrary,
  key: string = LIBRARY_STORAGE_KEY
): LibrarySaveResult {
  if (!storage) return { success: false, reason: "other" };
  try {
    storage.setItem(key, JSON.stringify(library));
    return { success: true };
  } catch (e: unknown) {
    return { success: false, reason: isQuotaError(e) ? "quota" : "other" };
  }
}
