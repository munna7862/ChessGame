import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { App } from "../App";
import { DeterministicFakeTimeProvider } from "../domain/clock/timeProvider";
import {
  setDeviceFiles,
  type ExportOutcome,
} from "../domain/persistence/deviceFiles";
import { DEFAULT_STORAGE_KEY } from "../domain/persistence/PersistenceService";
import type { PersistedStateV1 } from "../domain/persistence/schema";
import { EngineServiceImpl } from "../features/engine/EngineServiceImpl";
import { MockEngineWorkerBridge } from "../features/engine/MockEngineWorkerBridge";
import { setSharedEngineService } from "../features/engine/useEngineOpponent";
import { setPhone, type Phone } from "../platform";
import { startOnPhone } from "../platform/startOnPhone";

/**
 * Phase 14 · Sprint 04: the app on a phone, with a phone that the test plays.
 * The real one is tested on an emulator (scripts/android/smoke.mjs).
 * Reference: docs/testing/test_cases_catalog_P14_S04.md (TC-P14S04-04 to -10)
 */

function fakePhone() {
  const listeners = { back: () => {}, leave: () => {}, return: () => {} };
  const on = (name: keyof typeof listeners) => (listener: () => void) => {
    listeners[name] = listener;
    return () => {
      listeners[name] = () => {};
    };
  };
  const files = new Map<string, string>();
  const phone = {
    files: {
      shareText: vi.fn(async (): Promise<ExportOutcome> => "shared"),
      copyText: vi.fn(async () => true),
      pasteText: vi.fn(async (): Promise<string | null> => null),
    },
    onBack: on("back"),
    onLeave: on("leave"),
    onReturn: on("return"),
    minimize: vi.fn(),
    keepScreenOn: vi.fn(),
    save: vi.fn(async (name: string, text: string) => {
      files.set(name, text);
    }),
    read: vi.fn(async (name: string) => files.get(name) ?? null),
  } satisfies Phone;
  return { phone, listeners, savedFiles: files };
}

const click = (testId: string) => fireEvent.click(screen.getByTestId(testId));
const play = (from: string, to: string) => {
  click(`board-square-${from}`);
  click(`board-square-${to}`);
};
const shown = (testId: string) => screen.queryByTestId(testId) !== null;

describe("On a phone (P14-S04)", () => {
  let time: DeterministicFakeTimeProvider;
  let bridge: MockEngineWorkerBridge;
  let engine: EngineServiceImpl;
  let fake: ReturnType<typeof fakePhone>;

  beforeEach(() => {
    vi.useFakeTimers();
    window.scrollTo = vi.fn();
    localStorage.clear();
    time = new DeterministicFakeTimeProvider(1_000_000);
    engine = new EngineServiceImpl(() => {
      bridge = new MockEngineWorkerBridge({
        autoRespondReady: true,
        autoRespondBestMove: false,
      });
      return bridge;
    });
    setSharedEngineService(engine);
    fake = fakePhone();
  });

  afterEach(() => {
    cleanup();
    setPhone(null);
    setDeviceFiles(null);
    setSharedEngineService(null);
    engine.dispose();
    vi.useRealTimers();
  });

  async function openApp(): Promise<void> {
    const storage = await startOnPhone(fake.phone, localStorage);
    render(<App storage={storage} timeProvider={time} />);
  }
  async function advance(ms: number): Promise<void> {
    await act(async () => {
      time.advanceBy(ms);
      await vi.advanceTimersByTimeAsync(ms);
    });
  }
  const phoneSays = (what: keyof typeof fake.listeners) =>
    act(async () => {
      fake.listeners[what]();
      await vi.advanceTimersByTimeAsync(0);
    });
  const searches = () =>
    bridge.getRequests().filter((r) => r.type === "SEARCH").length;
  const savedGame = () => {
    const file = fake.savedFiles.get(`${DEFAULT_STORAGE_KEY}.json`) ?? "";
    return (JSON.parse(JSON.parse(file).text as string) as PersistedStateV1)
      .activeGame;
  };

  function startGame(mode: "human" | "computer", preset?: string): void {
    click("btn-reset-game");
    if (mode === "computer") click("mode-human-vs-engine");
    if (preset) click(preset);
    click("btn-submit-new-game");
  }

  it("TC-P14S04-04: leaving stops the clock, and it waits for a tap on return", async () => {
    await openApp();
    startGame("human", "preset-10---0--rapid-");
    play("e2", "e4");
    await advance(5_000);
    const black = () => screen.getByTestId("clock-display-b").textContent;
    expect(fake.phone.keepScreenOn).toHaveBeenLastCalledWith(true);

    await phoneSays("leave");
    expect(fake.phone.keepScreenOn).toHaveBeenLastCalledWith(false);
    const atLeaving = black();
    expect(savedGame()?.clock?.blackMs).toBeLessThanOrEqual(595_100);
    await advance(300_000);
    await phoneSays("return");
    await advance(5_000);
    expect(black()).toBe(atLeaving);

    // The board waits too.
    expect(shown("clock-wait-notice")).toBe(true);
    play("e7", "e5");
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("1 ply");

    click("clock-wait-notice");
    expect(shown("clock-wait-notice")).toBe(false);
    await advance(5_000);
    expect(black()).not.toBe(atLeaving);
    play("e7", "e5");
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("2 plies");
  });

  it("TC-P14S04-04: a new game does not wait for the old one's clock", async () => {
    await openApp();
    startGame("human", "preset-10---0--rapid-");
    play("e2", "e4");
    await phoneSays("leave");
    await phoneSays("return");
    startGame("human");
    expect(shown("clock-wait-notice")).toBe(false);
    play("e2", "e4");
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("1 ply");
  });

  it("TC-P14S04-05: leaving stops the computer's search, and returning starts it again", async () => {
    await openApp();
    startGame("computer");
    play("e2", "e4");
    await advance(100);
    expect(searches()).toBe(1);
    await phoneSays("leave");
    expect(bridge.getRequests().at(-1)?.type).toBe("STOP");
    await advance(10_000);
    expect(searches()).toBe(1);
    await phoneSays("return");
    await advance(100);
    expect(searches()).toBe(2);
    expect(shown("clock-wait-notice")).toBe(false);
  });

  it("TC-P14S04-05: a computer game with a clock searches again only after the tap", async () => {
    await openApp();
    startGame("computer", "preset-10---0--rapid-");
    play("e2", "e4");
    await advance(100);
    await phoneSays("leave");
    await phoneSays("return");
    await advance(1_000);
    expect(searches()).toBe(1);
    click("clock-wait-notice");
    await advance(100);
    expect(searches()).toBe(2);
  });

  it("TC-P14S04-05: a long absence ends the engine's worker, a short one does not", async () => {
    await openApp();
    startGame("computer");
    play("e2", "e4");
    await advance(100);
    const first = bridge;
    await phoneSays("leave");
    await advance(30_000);
    expect(engine.state).toBe("ready");
    await phoneSays("return");
    await advance(100);
    await phoneSays("leave");
    await advance(61_000);
    expect(engine.state).toBe("idle");
    await phoneSays("return");
    await advance(100);
    expect(bridge).not.toBe(first);
    expect(searches()).toBe(1);
  });

  it("TC-P14S04-06: Back closes the innermost thing first and then leaves the app", async () => {
    await openApp();
    play("e2", "e4");
    play("e7", "e5");
    click("history-btn-prev");
    click("btn-open-settings");
    await advance(0);

    await phoneSays("back");
    expect(shown("settings-modal")).toBe(false);
    expect(shown("history-review-banner")).toBe(true);
    await phoneSays("back");
    expect(shown("history-review-banner")).toBe(false);
    expect(fake.phone.minimize).not.toHaveBeenCalled();
    await phoneSays("back");
    expect(fake.phone.minimize).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("2 plies");
  });

  it("TC-P14S04-06: Back asks before it ends a drill", async () => {
    await openApp();
    click("btn-open-endgame-training");
    click("drill-option-kqk");
    click("btn-start-drill");
    await phoneSays("back");
    expect(shown("leave-training-modal")).toBe(true);
    await advance(0);
    // Back again: stay.
    await phoneSays("back");
    expect(shown("leave-training-modal")).toBe(false);
    expect(shown("drill-goal-text")).toBe(true);
    await phoneSays("back");
    click("btn-confirm-leave-training");
    expect(shown("drill-goal-text")).toBe(false);
    expect(fake.phone.minimize).not.toHaveBeenCalled();
  });

  it("TC-P14S04-07: every move is in the file at once, and a clock's ticks are not", async () => {
    await openApp();
    startGame("human", "preset-10---0--rapid-");
    play("e2", "e4");
    await advance(0);
    expect(savedGame()?.moveHistorySan).toEqual(["e4"]);
    const saves = fake.phone.save.mock.calls.length;
    await advance(9_000);
    expect(fake.phone.save.mock.calls.length - saves).toBeLessThanOrEqual(1);
    play("e7", "e5");
    await advance(0);
    expect(savedGame()?.moveHistorySan).toEqual(["e4", "e5"]);
  });

  it("TC-P14S04-07: a game that web storage lost is offered again", async () => {
    await openApp();
    play("e2", "e4");
    play("e7", "e5");
    await advance(0);
    cleanup();
    localStorage.clear();
    await openApp();
    expect(shown("game-recovery-modal")).toBe(true);
    click("btn-continue-game");
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("2 plies");
  });

  it("TC-P14S04-08: exports open the share sheet and say nothing that is not known", async () => {
    await openApp();
    play("e2", "e4");
    click("btn-export-pgn");
    await act(async () => click("btn-download-pgn"));
    expect(fake.phone.files.shareText).toHaveBeenCalledWith(
      expect.stringMatching(/^chessforge_game_white_vs_black_\d+_\d+\.pgn$/),
      expect.stringContaining("1. e4")
    );
    expect(shown("toast")).toBe(false);
    fake.phone.files.shareText.mockResolvedValueOnce("failed");
    await act(async () => click("btn-download-pgn"));
    expect(screen.getByTestId("toast")).toHaveTextContent(
      "The PGN could not be exported"
    );
  });

  it("TC-P14S04-09: a refused paste points to the box, and any file can be chosen", async () => {
    await openApp();
    click("btn-import-pgn");
    await act(async () => click("btn-paste-clipboard"));
    expect(screen.getByTestId("pgn-import-modal")).toHaveTextContent(
      "Paste into the box below instead."
    );
    fake.phone.files.pasteText.mockResolvedValueOnce("1. d4 d5 *");
    await act(async () => click("btn-paste-clipboard"));
    expect(screen.getByTestId("pgn-import-textarea")).toHaveValue("1. d4 d5 *");
    expect(screen.getByTestId("pgn-file-input")).not.toHaveAttribute("accept");
  });

  it("TC-P14S04-10: a round of the coordinate trainer waits while the app is away", async () => {
    await openApp();
    click("btn-open-training");
    click("btn-trainer-start");
    vi.setSystemTime(Date.now());
    await advance(5_000);
    const left = screen.getByTestId("trainer-clock").textContent;
    await phoneSays("leave");
    await advance(60_000);
    await phoneSays("return");
    expect(screen.getByTestId("trainer-clock")).toHaveTextContent(left ?? "");
    expect(screen.getByTestId("trainer-target")).toHaveTextContent("Paused");
    click("btn-trainer-resume");
    await advance(1_000);
    expect(screen.getByTestId("trainer-target")).toHaveTextContent("Find");
    expect(screen.getByTestId("trainer-clock").textContent).not.toBe(left);
  });

  const plies = (text: string) =>
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent(text);

  it("TC-P14S04-04: Undo while the clock waits takes back one move, as while the computer thinks", async () => {
    await openApp();
    startGame("computer", "preset-10---0--rapid-");
    play("e2", "e4");
    await advance(100);
    await act(async () => {
      const search = bridge.getRequests().at(-1);
      if (search?.type !== "SEARCH") throw new Error("no search");
      bridge.respondBestMove(search.request.searchToken, "e7e5");
      await vi.advanceTimersByTimeAsync(0);
    });
    play("g1", "f3");
    await advance(100);
    plies("3 plies");
    await phoneSays("leave");
    await phoneSays("return");
    expect(shown("clock-wait-notice")).toBe(true);
    click("btn-undo-move");
    plies("2 plies");
  });

  it("TC-P14S04-04: time that ran out just before leaving ends the game", async () => {
    await openApp();
    startGame("human", "preset-1---0--bullet-");
    play("e2", "e4");
    await advance(59_900);
    // The last tick has not come when the app is left.
    time.advanceBy(200);
    await phoneSays("leave");
    await phoneSays("return");
    expect(shown("game-result-modal")).toBe(true);
    expect(shown("clock-wait-notice")).toBe(false);
  });

  it("TC-P14S04-05: Computer vs Computer waits for Resume", async () => {
    await openApp();
    click("btn-reset-game");
    click("mode-engine-vs-engine");
    click("btn-submit-new-game");
    await advance(2_000);
    const before = searches();
    expect(before).toBeGreaterThan(0);
    await phoneSays("leave");
    await phoneSays("return");
    await advance(5_000);
    expect(searches()).toBe(before);
    expect(screen.getByTestId("engine-playback-bar")).toHaveTextContent(
      "Resume"
    );
  });

  it("TC-P14S04-05: returning in time keeps the engine's worker", async () => {
    await openApp();
    startGame("computer");
    play("e2", "e4");
    await advance(100);
    await phoneSays("leave");
    await advance(30_000);
    await phoneSays("return");
    await advance(45_000);
    expect(engine.state).toBe("thinking");
    const worker = bridge;
    await phoneSays("leave");
    await phoneSays("return");
    await advance(100);
    expect(bridge).toBe(worker);
  });

  it("TC-P14S04-05: a running analysis stops, and the app says so on return", async () => {
    await openApp();
    play("e2", "e4");
    play("e7", "e5");
    click("btn-analyze-game");
    await advance(100);
    const before = searches();
    expect(before).toBeGreaterThan(0);
    await phoneSays("leave");
    await advance(20_000);
    expect(searches()).toBe(before);
    await phoneSays("return");
    expect(screen.getByTestId("toast")).toHaveTextContent(
      "The analysis stopped when you left the app"
    );
  });

  it("TC-P14S04-06: Back closes only the dialog in front", async () => {
    await openApp();
    for (const [from, to] of [
      ["f2", "f3"],
      ["e7", "e5"],
      ["g2", "g4"],
      ["d8", "h4"],
    ] as const) {
      play(from, to);
    }
    click("btn-close-result");
    startGame("human");
    play("e2", "e4");
    click("btn-open-library");
    fireEvent.click(screen.getAllByTestId(/^library-open-game-session/)[0]!);
    await advance(0);
    expect(shown("library-open-confirm-modal")).toBe(true);
    await phoneSays("back");
    expect(shown("library-open-confirm-modal")).toBe(false);
    expect(shown("library-modal")).toBe(true);
    await phoneSays("back");
    expect(shown("library-modal")).toBe(false);
  });

  it("TC-P14S04-06: Back cancels a promotion, and a side line before the review", async () => {
    await openApp();
    click("btn-import-pgn");
    fireEvent.change(screen.getByTestId("pgn-import-textarea"), {
      target: { value: "1. e4 e5 2. Nf3 (2. f4 exf4 3. Nf3) 2... Nc6 *" },
    });
    click("btn-confirm-import-pgn");
    click("sideline-move-p2v0.1");
    click("btn-explore-side-line");
    await phoneSays("back");
    expect(shown("btn-stop-explore")).toBe(false);
    expect(shown("sideline-banner")).toBe(true);
    await phoneSays("back");
    expect(shown("sideline-banner")).toBe(false);

    click("btn-fen-workflow");
    fireEvent.change(screen.getByTestId("fen-input-textarea"), {
      target: { value: "8/P6k/8/8/8/8/8/K7 w - - 0 1" },
    });
    click("btn-load-fen");
    play("a7", "a8");
    expect(shown("promotion-dialog")).toBe(true);
    await phoneSays("back");
    expect(shown("promotion-dialog")).toBe(false);
    expect(fake.phone.minimize).not.toHaveBeenCalled();
  });

  it("TC-P14S04-06: a saved game's question stays when Back leaves the app", async () => {
    await openApp();
    play("e2", "e4");
    await advance(0);
    cleanup();
    await openApp();
    await phoneSays("back");
    expect(fake.phone.minimize).toHaveBeenCalledTimes(1);
    expect(shown("game-recovery-modal")).toBe(true);
  });

  it("TC-P14S04-06: Back in a scrolled page shows the board on a phone and leaves a tablet's app", async () => {
    vi.spyOn(window, "scrollY", "get").mockReturnValue(400);
    await openApp();
    // jsdom has no window size, so this is the wide layout.
    await phoneSays("back");
    expect(fake.phone.minimize).toHaveBeenCalledTimes(1);
    cleanup();
    vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    await openApp();
    await phoneSays("back");
    expect(window.scrollTo).toHaveBeenCalled();
    expect(fake.phone.minimize).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("TC-P14S04-07: a finished game is in the library's file", async () => {
    await openApp();
    play("f2", "f3");
    play("e7", "e5");
    play("g2", "g4");
    play("d8", "h4");
    await advance(0);
    expect(fake.savedFiles.get("chessforge_library_v1.json")).toContain("Qh4#");
    // Not offered again.
    expect(savedGame()).toBeNull();
  });

  it("TC-P14S04-08: a failed library export says so", async () => {
    await openApp();
    play("f2", "f3");
    play("e7", "e5");
    play("g2", "g4");
    play("d8", "h4");
    click("btn-close-result");
    click("btn-open-library");
    fake.phone.files.shareText.mockResolvedValueOnce("failed");
    await act(async () => click("btn-library-export-shown"));
    expect(screen.getByTestId("toast")).toHaveTextContent(
      "The file could not be exported"
    );
  });

  it("TC-P14S04-09: a FEN is copied through the phone", async () => {
    await openApp();
    click("btn-fen-workflow");
    await act(async () => click("btn-copy-current-fen"));
    expect(fake.phone.files.copyText).toHaveBeenCalledWith(
      expect.stringMatching(/^rnbqkbnr/)
    );
  });

  const spoken = () => screen.getByTestId("board-live-announcer").textContent;
  /** The computer answers the search that is open. */
  async function computerPlays(uci: string): Promise<void> {
    await advance(100);
    const search = bridge
      .getRequests()
      .filter((r) => r.type === "SEARCH")
      .at(-1);
    if (search?.type !== "SEARCH") throw new Error("no search");
    await act(async () => {
      bridge.respondBestMove(search.request.searchToken, uci);
      await vi.advanceTimersByTimeAsync(1_000);
    });
  }

  it("TC-P14S05-02: the computer's move is spoken, and one that comes back is not", async () => {
    await openApp();
    startGame("computer");
    play("e2", "e4");
    expect(spoken()).toBe("White Pawn moved from e2 to e4.");
    await computerPlays("g8f6");
    expect(spoken()).toBe("Black Knight moved from g8 to f6.");
    play("d2", "d4");
    await computerPlays("d7d5");
    click("btn-undo-move");
    expect(spoken()).toBe("Move undone. Position restored.");
  });

  it("TC-P14S05-02: while the player looks back, the move and the return are spoken", async () => {
    await openApp();
    startGame("computer");
    play("e2", "e4");
    await computerPlays("e7e5");
    play("g1", "f3");
    click("history-btn-prev");
    await computerPlays("b8c6");
    expect(spoken()).toBe(
      "Black Knight moved from b8 to c6. Returned to the live position."
    );
  });

  it("TC-P14S05-02: a game that was imported says so, not its last move", async () => {
    await openApp();
    startGame("computer");
    play("e2", "e4");
    click("btn-import-pgn");
    fireEvent.change(screen.getByTestId("pgn-import-textarea"), {
      target: { value: "1. e4 e5 *" },
    });
    click("btn-confirm-import-pgn");
    await advance(0);
    expect(spoken()).not.toContain("moved from");
  });

  it("TC-P14S05-01: the player's own promotion is spoken by name", async () => {
    await openApp();
    click("btn-fen-workflow");
    fireEvent.change(screen.getByTestId("fen-input-textarea"), {
      target: { value: "2n4k/1P6/8/8/8/8/8/K7 w - - 0 1" },
    });
    click("btn-load-fen");
    play("b7", "c8");
    click("promotion-choice-n");
    expect(spoken()).toBe(
      "White Pawn moved from b7 to c8, captured Black Knight on c8, promoted to Knight."
    );
  });

  it("TC-P14S05-03: in the phone app no name speaks of keys or a desktop, in a wide window too", async () => {
    await openApp();
    expect(shown("app-header")).toBe(true);
    expect(screen.getByTestId("btn-open-library")).toHaveAttribute(
      "title",
      "Your finished games"
    );
    click("btn-open-about");
    expect(screen.getByTestId("about-modal")).not.toHaveTextContent(
      /desktop|tauri/i
    );
    click("btn-done-about");
    click("btn-export-pgn");
    expect(
      (screen.getByTestId("pgn-export-textarea") as HTMLTextAreaElement).value
    ).toContain('[Site "ChessForge"]');
    click("btn-close-pgn-export-modal");
    play("f2", "f3");
    play("e7", "e5");
    play("g2", "g4");
    play("d8", "h4");
    await advance(0);
    const library = fake.savedFiles.get("chessforge_library_v1.json");
    expect(library).toContain("ChessForge");
    expect(library).not.toContain("ChessForge Desktop");
  });
});
