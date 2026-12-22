import type { Phone } from "./index";

/**
 * Web storage whose important entries are also files (P14-S04). Android's
 * WebView writes web storage to disk seconds later, so a game could lose its
 * last moves when Android ends the app. A file is written at once.
 *
 * Every write of an entry gets the next number, in web storage beside the
 * entry and in the file. At start the copy with the higher number wins.
 */
const REVISION_SUFFIX = ":revision";

interface SavedCopy {
  readonly revision: number;
  /** Null: the entry was removed. */
  readonly text: string | null;
}

const fileName = (key: string) => `${key}.json`;

function revisionOf(storage: Storage, key: string): number {
  const revision = Number(storage.getItem(key + REVISION_SUFFIX));
  return Number.isSafeInteger(revision) && revision > 0 ? revision : 0;
}

function parseCopy(raw: string | null): SavedCopy | null {
  if (raw === null) return null;
  try {
    const copy = JSON.parse(raw) as Partial<SavedCopy> | null;
    return typeof copy?.revision === "number" &&
      (typeof copy.text === "string" || copy.text === null)
      ? { revision: copy.revision, text: copy.text }
      : null;
  } catch {
    return null;
  }
}

function put(storage: Storage, key: string, copy: SavedCopy): void {
  if (copy.text === null) storage.removeItem(key);
  else storage.setItem(key, copy.text);
  storage.setItem(key + REVISION_SUFFIX, String(copy.revision));
}

/** The app opens without the copies when the phone does not answer. */
export const READ_LIMIT_MS = 3_000;

function withinLimit<T>(answer: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const limit = setTimeout(
      () => reject(new Error("no answer")),
      READ_LIMIT_MS
    );
    answer.then(resolve, reject).finally(() => clearTimeout(limit));
  });
}

/** Brings back what web storage lost. Runs before the app reads anything. */
export async function restoreNewerCopies(
  storage: Storage,
  phone: Pick<Phone, "read">,
  keys: readonly string[]
): Promise<void> {
  for (const key of keys) {
    try {
      const copy = parseCopy(await withinLimit(phone.read(fileName(key))));
      if (copy && copy.revision > revisionOf(storage, key)) {
        put(storage, key, copy);
      }
    } catch (error) {
      // Web storage still has its own copy.
      console.warn(
        `[ChessForge] The saved copy of ${key} was not read:`,
        error
      );
    }
  }
}

export function createSafeStorage(
  storage: Storage,
  phone: Pick<Phone, "save">,
  keys: readonly string[]
): Storage {
  // One write at a time per entry. While one runs only the newest text waits.
  const waiting = new Map<string, SavedCopy>();
  const writing = new Set<string>();

  const write = (key: string): void => {
    const copy = waiting.get(key);
    if (!copy || writing.has(key)) return;
    waiting.delete(key);
    writing.add(key);
    phone
      .save(fileName(key), JSON.stringify(copy))
      .catch((error: unknown) =>
        console.warn(`[ChessForge] The copy of ${key} was not saved:`, error)
      )
      .finally(() => {
        writing.delete(key);
        write(key);
      });
  };

  const change = (key: string, text: string | null): void => {
    const copy = { revision: revisionOf(storage, key) + 1, text };
    put(storage, key, copy);
    waiting.set(key, copy);
    write(key);
  };

  const removeItem = (key: string): void => {
    if (keys.includes(key)) change(key, null);
    else storage.removeItem(key);
  };

  return {
    get length() {
      return storage.length;
    },
    key: (index) => storage.key(index),
    clear: () => {
      // The revisions stay, or the files would bring the entries back.
      const all = Array.from({ length: storage.length }, (_, i) =>
        storage.key(i)
      );
      for (const key of all) {
        if (key !== null && !key.endsWith(REVISION_SUFFIX)) removeItem(key);
      }
    },
    getItem: (key) => storage.getItem(key),
    setItem: (key, value) => {
      if (keys.includes(key)) change(key, value);
      else storage.setItem(key, value);
    },
    removeItem,
  };
}
