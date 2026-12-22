import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createSafeStorage,
  READ_LIMIT_MS,
  restoreNewerCopies,
} from "../safeStorage";

/**
 * Phase 14 · Sprint 04: saves that survive Android ending the app.
 * Reference: docs/testing/test_cases_catalog_P14_S04.md (TC-P14S04-01 to -03)
 */

const KEY = "game";

/** The phone's files, with writes that end when the test says so. */
function fakeFiles() {
  const files = new Map<string, string>();
  const pending: (() => void)[] = [];
  return {
    files,
    save: vi.fn(
      (name: string, text: string) =>
        new Promise<void>((resolve) => {
          pending.push(() => {
            files.set(name, text);
            resolve();
          });
        })
    ),
    read: vi.fn(async (name: string) => files.get(name) ?? null),
    /** Ends the write that is running. */
    async finishOne() {
      pending.shift()?.();
      for (let i = 0; i < 5; i += 1) await Promise.resolve();
    },
  };
}

/** What Chromium has on disk now, for `putBack` to return to. */
const onDisk = () => ({ ...localStorage }) as Record<string, string>;
function putBack(entries: Record<string, string>): void {
  localStorage.clear();
  for (const [key, value] of Object.entries(entries)) {
    localStorage.setItem(key, value);
  }
}

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});
afterEach(() => vi.restoreAllMocks());

describe("Saves in web storage and in a file (P14-S04)", () => {
  it("TC-P14S04-01: a move that web storage lost comes back from the file", async () => {
    const phone = fakeFiles();
    const storage = createSafeStorage(localStorage, phone, [KEY]);
    storage.setItem(KEY, "1. e4");
    await phone.finishOne();
    const disk = onDisk();
    storage.setItem(KEY, "1. e4 e5");
    await phone.finishOne();
    // Android ends the app before Chromium writes the second one.
    putBack(disk);
    await restoreNewerCopies(localStorage, phone, [KEY]);
    expect(localStorage.getItem(KEY)).toBe("1. e4 e5");

    // The next save is newer than both.
    createSafeStorage(localStorage, phone, [KEY]).setItem(KEY, "2. d4");
    await phone.finishOne();
    putBack({});
    await restoreNewerCopies(localStorage, phone, [KEY]);
    expect(localStorage.getItem(KEY)).toBe("2. d4");
  });

  it("TC-P14S04-01: a removed entry stays removed", async () => {
    const phone = fakeFiles();
    const storage = createSafeStorage(localStorage, phone, [KEY]);
    storage.setItem(KEY, "1. e4");
    await phone.finishOne();
    const disk = onDisk();
    storage.removeItem(KEY);
    await phone.finishOne();
    putBack(disk);
    await restoreNewerCopies(localStorage, phone, [KEY]);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("TC-P14S04-02: web storage wins when the file is older, missing, damaged or unreadable", async () => {
    const phone = fakeFiles();
    const storage = createSafeStorage(localStorage, phone, [KEY]);
    // Kept by the version before this one: no number and no file.
    localStorage.setItem(KEY, "old");
    await restoreNewerCopies(localStorage, phone, [KEY]);
    expect(localStorage.getItem(KEY)).toBe("old");

    storage.setItem(KEY, "1. e4");
    await phone.finishOne();
    // Ended before the second file was written.
    storage.setItem(KEY, "1. e4 e5");
    await restoreNewerCopies(localStorage, phone, [KEY]);
    expect(localStorage.getItem(KEY)).toBe("1. e4 e5");

    for (const damaged of ["", "{", "null", '{"revision":"9","text":"x"}']) {
      phone.files.set(`${KEY}.json`, damaged);
      await restoreNewerCopies(localStorage, phone, [KEY]);
      expect(localStorage.getItem(KEY)).toBe("1. e4 e5");
    }
    phone.read.mockRejectedValueOnce(new Error("no disk"));
    await restoreNewerCopies(localStorage, phone, [KEY]);
    expect(localStorage.getItem(KEY)).toBe("1. e4 e5");
  });

  it("TC-P14S04-02: a phone that never answers does not keep the app from opening", async () => {
    vi.useFakeTimers();
    try {
      const phone = fakeFiles();
      phone.read.mockReturnValue(new Promise(() => undefined));
      localStorage.setItem(KEY, "1. e4");
      let isDone = false;
      void restoreNewerCopies(localStorage, phone, [KEY]).then(() => {
        isDone = true;
      });
      await vi.advanceTimersByTimeAsync(READ_LIMIT_MS);
      expect(isDone).toBe(true);
      expect(localStorage.getItem(KEY)).toBe("1. e4");
    } finally {
      vi.useRealTimers();
    }
  });

  it("TC-P14S04-03: writes one file at a time and skips what is already out of date", async () => {
    const phone = fakeFiles();
    const storage = createSafeStorage(localStorage, phone, [KEY]);
    for (const text of ["a", "b", "c", "d"]) storage.setItem(KEY, text);
    expect(phone.save).toHaveBeenCalledTimes(1);
    await phone.finishOne();
    expect(phone.save).toHaveBeenCalledTimes(2);
    await phone.finishOne();
    expect(phone.save).toHaveBeenCalledTimes(2);
    expect(JSON.parse(phone.files.get(`${KEY}.json`) ?? "")).toEqual({
      revision: 4,
      text: "d",
    });
    // Other entries are web storage's alone.
    storage.setItem("other", "x");
    expect(phone.save).toHaveBeenCalledTimes(2);
    expect(localStorage.getItem("other")).toBe("x");
  });

  it("TC-P14S04-03: a failed write does not stop the next one", async () => {
    const phone = fakeFiles();
    phone.save.mockRejectedValueOnce(new Error("disk full"));
    const storage = createSafeStorage(localStorage, phone, [KEY]);
    storage.setItem(KEY, "a");
    storage.setItem(KEY, "b");
    await vi.waitFor(() => expect(phone.save).toHaveBeenCalledTimes(2));
    await phone.finishOne();
    expect(phone.files.get(`${KEY}.json`)).toContain('"b"');
  });

  it("TC-P14S04-03: clearing everything clears the files too", async () => {
    const phone = fakeFiles();
    const storage = createSafeStorage(localStorage, phone, [KEY]);
    storage.setItem(KEY, "a");
    storage.setItem("other", "x");
    await phone.finishOne();
    storage.clear();
    await phone.finishOne();
    expect(localStorage.getItem("other")).toBeNull();
    await restoreNewerCopies(localStorage, phone, [KEY]);
    expect(localStorage.getItem(KEY)).toBeNull();
  });
});
