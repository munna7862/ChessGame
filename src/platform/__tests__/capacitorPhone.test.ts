import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Phase 14 · Sprint 04: the real phone's side, with Capacitor's plugins played
 * by the test.
 * Reference: docs/testing/test_cases_catalog_P14_S04.md (TC-P14S04-12)
 */

const plugins = vi.hoisted(() => ({
  native: {
    save: vi.fn(async () => undefined),
    read: vi.fn(async () => ({ text: "saved" })),
    prepareShare: vi.fn(async () => ({ uri: "file:///cache/share/a.pgn" })),
    keepScreenOn: vi.fn(async () => undefined),
  },
  share: vi.fn(async () => ({ activityType: "" })),
  write: vi.fn(async () => undefined),
  paste: vi.fn(async () => ({ type: "text/plain", value: "1. e4" })),
  minimizeApp: vi.fn(async () => undefined),
  addListener: vi.fn(async (_name: string, _listener: () => void) => ({
    remove: vi.fn(async () => undefined),
  })),
}));
vi.mock("@capacitor/core", () => ({
  Capacitor: { isNativePlatform: () => true },
  registerPlugin: () => plugins.native,
}));
vi.mock("@capacitor/share", () => ({ Share: { share: plugins.share } }));
vi.mock("@capacitor/clipboard", () => ({
  Clipboard: { write: plugins.write, read: plugins.paste },
}));
vi.mock("@capacitor/app", () => ({
  App: { addListener: plugins.addListener, minimizeApp: plugins.minimizeApp },
}));

import { capacitorPhone as phone } from "../capacitorPhone";

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

describe("The phone through Capacitor (TC-P14S04-12)", () => {
  it("shares the file that it wrote, one at a time", async () => {
    let close = () => {};
    plugins.share.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          close = () => resolve({ activityType: "" });
        })
    );
    const first = phone.files.shareText("a.pgn", "1. e4");
    // A second tap changes nothing and reports nothing.
    expect(await phone.files.shareText("a.pgn", "1. e4")).toBe("cancelled");
    expect(plugins.native.prepareShare).toHaveBeenCalledTimes(1);
    expect(plugins.native.prepareShare).toHaveBeenCalledWith({
      name: "a.pgn",
      text: "1. e4",
    });
    close();
    expect(await first).toBe("shared");
    expect(plugins.share).toHaveBeenCalledWith(
      expect.objectContaining({ files: ["file:///cache/share/a.pgn"] })
    );
    expect(await phone.files.shareText("b.pgn", "1. d4")).toBe("shared");
  });

  it("tells a closed share sheet from a failure", async () => {
    plugins.share.mockRejectedValueOnce(new Error("Share canceled"));
    expect(await phone.files.shareText("a.pgn", "x")).toBe("cancelled");
    plugins.share.mockRejectedValueOnce(new Error("Failed to find root"));
    expect(await phone.files.shareText("a.pgn", "x")).toBe("failed");
    plugins.native.prepareShare.mockRejectedValueOnce(new Error("Disk full"));
    expect(await phone.files.shareText("a.pgn", "x")).toBe("failed");
  });

  it("answers for a clipboard that refuses", async () => {
    expect(await phone.files.copyText("x")).toBe(true);
    expect(await phone.files.pasteText()).toBe("1. e4");
    plugins.write.mockRejectedValueOnce(new Error("no"));
    plugins.paste.mockRejectedValueOnce(new Error("no"));
    expect(await phone.files.copyText("x")).toBe(false);
    expect(await phone.files.pasteText()).toBeNull();
  });

  it("listens to Back, leaving and returning", () => {
    phone.onBack(() => undefined);
    phone.onLeave(() => undefined);
    phone.onReturn(() => undefined);
    expect(plugins.addListener.mock.calls.map(([name]) => name)).toEqual([
      "backButton",
      "pause",
      "resume",
    ]);
  });
});
