import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import App from "../../../App";
import { MockEngineWorkerBridge } from "../../engine/MockEngineWorkerBridge";
import { EngineServiceImpl } from "../../engine/EngineServiceImpl";
import { setSharedEngineService } from "../../engine/useEngineOpponent";
import { createGameSession } from "../../game/GameSessionController";
import type { GameSessionController } from "../../game/GameSessionController";
import { resolveNewGameSession } from "../../game/types";
import {
  GameLibraryV1Schema,
  LIBRARY_STORAGE_KEY,
  type GameLibrary,
  type LibraryEntry,
} from "../../../domain/library";
import { DEFAULT_STORAGE_KEY } from "../../../domain/persistence/PersistenceService";
import {
  DEFAULT_PERSISTED_SETTINGS,
  PersistedSettingsSchema,
} from "../../../domain/persistence/schema";
import { PgnFileService } from "../../../domain/persistence/PgnFileService";
import { FIXTURES } from "../../../domain/puzzles/__tests__/puzzleFixtures";
import type { MoveInput } from "../../../domain/chess/types";
import { PUZZLE_REPLY_DELAY_MS } from "../../training/usePuzzleRunner";

/**
 * Phase 13 · Sprint 39: the game library in the app.
 * Reference: docs/testing/test_cases_catalog_P13_S39.md (TC-P13S39-09 to -14)
 */

const FOOLS_MATE: [string, string][] = [
  ["f2", "f3"],
  ["e7", "e5"],
  ["g2", "g4"],
  ["d8", "h4"],
];

function storedLibrary(): GameLibrary {
  const raw = window.localStorage.getItem(LIBRARY_STORAGE_KEY);
  if (raw === null) return { version: 1, entries: [] };
  return GameLibraryV1Schema.parse(JSON.parse(raw));
}

function move(
  session: GameSessionController,
  from: string,
  to: string,
  promotion?: MoveInput["promotion"]
) {
  const res = session.makeMove({
    from,
    to,
    ...(promotion ? { promotion } : {}),
  } as MoveInput);
  if (!res.success) throw new Error(`illegal ${from}${to}`);
}

describe("Game library in the app (P13-S39)", () => {
  let bridge: MockEngineWorkerBridge;
  let engine: EngineServiceImpl;
  let session: GameSessionController;

  const flush = async () => {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
  };
  const play = async (moves: [string, string][]) => {
    for (const [from, to] of moves) {
      fireEvent.click(screen.getByTestId(`board-square-${from}`));
      fireEvent.click(screen.getByTestId(`board-square-${to}`));
    }
    await flush();
  };
  const inSession = async (fn: () => void) => {
    await act(async () => {
      fn();
      await vi.advanceTimersByTimeAsync(0);
    });
  };
  const openLibrary = () => {
    fireEvent.click(screen.getByTestId("btn-open-library"));
    return screen.getByTestId("library-modal");
  };
  const renderApp = (props: Record<string, unknown> = {}) =>
    render(<App sessionController={session} {...props} />);

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    vi.setSystemTime(new Date(2026, 11, 20, 10, 0));
    window.localStorage.clear();
    bridge = new MockEngineWorkerBridge({
      autoRespondReady: true,
      autoRespondBestMove: false,
    });
    engine = new EngineServiceImpl(bridge);
    setSharedEngineService(engine);
    session = createGameSession();
  });

  afterEach(() => {
    cleanup();
    setSharedEngineService(null);
    engine.dispose();
    vi.useRealTimers();
  });

  it("TC-P13S39-09: each ending of a game played here is saved once, with its summary", async () => {
    renderApp();
    expect(window.localStorage.getItem(LIBRARY_STORAGE_KEY)).toBeNull();

    // Checkmate, played on the board.
    await play(FOOLS_MATE);
    let lib = storedLibrary();
    expect(lib.entries).toHaveLength(1);
    const mate = lib.entries[0]!;
    expect(mate).toMatchObject({
      id: session.getState().id,
      mode: "human_vs_human",
      variant: "standard",
      result: "0-1",
      termination: "checkmate",
      plies: 4,
      players: {
        w: { name: "White", type: "human" },
        b: { name: "Black", type: "human" },
      },
      hintsUsed: { w: 0, b: 0 },
      starred: false,
    });
    expect(mate.pgn).toContain("2. g4 Qh4#");
    // The end-of-game save running again never adds a second entry.
    await inSession(() => session.recordHint("w"));
    expect(storedLibrary().entries).toHaveLength(1);

    const endings: [string, () => void][] = [
      ["resigned", () => session.resign("w")],
      ["draw_agreement", () => session.agreeDraw()],
      ["timeout", () => session.timeout("b")],
      [
        "stalemate",
        () => {
          session.loadFen("k7/8/1Q6/8/8/8/8/7K w - - 0 1");
          move(session, "h1", "g1");
        },
      ],
      [
        "draw_insufficient_material",
        () => {
          session.loadFen("k7/8/8/8/8/8/1p6/K7 w - - 0 1");
          move(session, "a1", "b2");
        },
      ],
      [
        "draw_fifty_moves",
        () => {
          session.loadFen("k7/8/8/8/8/8/8/K6R w - - 99 80");
          move(session, "h1", "h2");
        },
      ],
      [
        "draw_threefold_repetition",
        () => {
          for (let i = 0; i < 2; i++) {
            move(session, "g1", "f3");
            move(session, "g8", "f6");
            move(session, "f3", "g1");
            move(session, "f6", "g8");
          }
        },
      ],
    ];
    for (const [ending, finish] of endings) {
      await inSession(() => session.reset());
      await inSession(finish);
      expect(session.getState().status.state).toBe(ending);
      lib = storedLibrary();
      expect(lib.entries[0]?.termination, ending).toBe(ending);
      expect(lib.entries[0]?.id).toBe(session.getState().id);
    }
    expect(storedLibrary().entries).toHaveLength(1 + endings.length);
    expect(
      storedLibrary().entries.find((e) => e.termination === "timeout")?.result
    ).toBe("1-0");
  });

  it("TC-P13S39-09: an Elo opponent and the hints used are recorded", async () => {
    session = createGameSession(
      resolveNewGameSession({
        mode: "human_vs_engine",
        player1Name: "You",
        player2Name: "Stockfish",
        player1Color: "w",
        elo: 1800,
      }).config
    );
    renderApp();
    await inSession(() => {
      session.recordHint("w");
      session.recordHint("w");
      session.resign("w");
    });
    const entry = storedLibrary().entries[0]!;
    expect(entry.players.b).toEqual({
      name: "Stockfish",
      type: "engine",
      elo: 1800,
    });
    expect(entry.hintsUsed).toEqual({ w: 2, b: 0 });
    expect(entry.result).toBe("0-1");
  });

  it("TC-P13S39-10: imported games, Computer vs Computer by default and games with saving off are not saved", async () => {
    renderApp();
    // An imported game that is already over.
    await inSession(() => {
      session.importPgnGame("1. f3 e5 2. g4 Qh4# 0-1");
    });
    expect(session.getState().isGameOver).toBe(true);
    // An imported game played on to its end.
    await inSession(() => {
      session.importPgnGame("1. f3 e5 2. g4 *");
      move(session, "d8", "h4");
    });
    expect(session.getState().isGameOver).toBe(true);
    expect(window.localStorage.getItem(LIBRARY_STORAGE_KEY)).toBeNull();

    // Computer vs Computer: off by default, saved once turned on.
    const cvc = resolveNewGameSession({
      mode: "engine_vs_engine",
      player1Name: "",
      player2Name: "",
      player1Color: "w",
    }).config;
    await inSession(() => {
      session.reset(cvc);
      session.agreeDraw();
    });
    expect(window.localStorage.getItem(LIBRARY_STORAGE_KEY)).toBeNull();
    fireEvent.click(screen.getByTestId("btn-open-settings"));
    fireEvent.click(screen.getByTestId("tab-gameplay"));
    fireEvent.click(screen.getByTestId("switch-library-cvc"));
    fireEvent.click(screen.getByTestId("btn-done-settings"));
    await inSession(() => {
      session.reset(cvc);
      session.agreeDraw();
    });
    expect(storedLibrary().entries.map((e) => e.mode)).toEqual([
      "engine_vs_engine",
    ]);

    // Saving off.
    fireEvent.click(screen.getByTestId("btn-open-settings"));
    fireEvent.click(screen.getByTestId("tab-gameplay"));
    fireEvent.click(screen.getByTestId("switch-save-to-library"));
    expect(screen.getByTestId("switch-library-cvc")).toBeDisabled();
    fireEvent.click(screen.getByTestId("btn-done-settings"));
    await inSession(() => {
      session.reset({ mode: "human_vs_human" });
      session.resign("b");
    });
    expect(storedLibrary().entries).toHaveLength(1);
  });

  it("TC-P13S39-10: puzzles and endgame drills are not saved", async () => {
    // On 2026-12-19 the daily puzzle is fixture B; solving it mates.
    vi.setSystemTime(new Date(2026, 11, 19, 12, 0));
    renderApp({ puzzles: FIXTURES, puzzleRandom: () => 0 });
    fireEvent.click(screen.getByTestId("btn-open-puzzles"));
    fireEvent.click(screen.getByTestId("btn-start-daily-puzzle"));
    // The app plays the puzzle's first move after its pause.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(PUZZLE_REPLY_DELAY_MS);
    });
    await play([["e2", "e8"]]);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(PUZZLE_REPLY_DELAY_MS);
    });
    await play([["e1", "e8"]]);
    expect(session.getState().isGameOver).toBe(true);
    expect(session.getState().status.state).toBe("checkmate");

    fireEvent.click(screen.getByTestId("btn-open-endgame-training"));
    fireEvent.click(screen.getByTestId("drill-option-kqk"));
    fireEvent.click(screen.getByTestId("btn-start-drill"));
    await flush();
    await inSession(() => session.timeout("w"));
    expect(session.getState().isGameOver).toBe(true);
    expect(window.localStorage.getItem(LIBRARY_STORAGE_KEY)).toBeNull();
  });

  it("TC-P13S39-11: a game with side lines and comments, a FEN start and a Chess960 game reopen as saved", async () => {
    renderApp();
    // Side line and comment, then mate.
    await inSession(() => {
      move(session, "f2", "f3");
      move(session, "e7", "e5");
      const side = session.addSideLineMove(
        { kind: "main", ply: 0 },
        { from: "d7", to: "d5" }
      );
      if (!side.success) throw new Error("side line");
      session.setMoveComment({ kind: "main", ply: 1 }, "A plan");
      move(session, "g2", "g4");
      move(session, "d8", "h4");
    });
    // A standard position with Black to move.
    const fenStart =
      "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1";
    await inSession(() => {
      session.loadFen(fenStart);
      move(session, "e7", "e5");
      session.resign("w");
    });
    // Chess960.
    await inSession(() => {
      session.reset(
        resolveNewGameSession({
          mode: "human_vs_human",
          player1Name: "Ana",
          player2Name: "Ben",
          player1Color: "w",
          variant: "chess960",
          chess960Id: 100,
        }).config
      );
      move(session, "e2", "e4");
      session.resign("b");
    });
    const saved = storedLibrary().entries;
    expect(saved).toHaveLength(3);
    const [c960, fen, mate] = saved as [
      LibraryEntry,
      LibraryEntry,
      LibraryEntry,
    ];
    expect(c960.variant).toBe("chess960");
    const c960Fen = session.getState().position.fen;

    const reopen = async (entry: LibraryEntry) => {
      openLibrary();
      fireEvent.click(screen.getByTestId(`library-open-${entry.id}`));
      await flush();
    };

    await reopen(mate);
    let state = session.getState();
    expect(state.moveHistory.map((m) => m.san)).toEqual([
      "f3",
      "e5",
      "g4",
      "Qh4#",
    ]);
    expect(state.imported).toBe(true);
    expect(JSON.stringify(state.pgnAnnotations)).toContain("A plan");
    expect(JSON.stringify(state.pgnAnnotations)).toContain("d5");
    expect(screen.getByTestId("library-banner")).toHaveTextContent(
      "From your library: White vs Black"
    );

    await reopen(fen);
    state = session.getState();
    expect(state.moveHistory.map((m) => m.san)).toEqual(["e5"]);
    expect(fen.pgn).toContain("1... e5");

    await reopen(c960);
    state = session.getState();
    expect(state.variant).toBe("chess960");
    expect(state.position.fen).toBe(c960Fen);
    // Reopened games are never added again.
    expect(storedLibrary().entries).toHaveLength(3);
  });

  it("TC-P13S39-12: the dialog lists, stars, deletes with confirmation and exports", async () => {
    const download = vi
      .spyOn(PgnFileService.prototype, "downloadPgnFile")
      .mockReturnValue(true);
    renderApp();
    let dialog = openLibrary();
    expect(within(dialog).getByTestId("library-empty")).toBeInTheDocument();
    expect(within(dialog).getByTestId("library-count")).toHaveTextContent(
      "0 games"
    );
    fireEvent.click(screen.getByTestId("btn-close-library"));

    await play(FOOLS_MATE);
    await inSession(() => {
      session.reset();
      session.resign("w");
    });
    const [resigned, mate] = storedLibrary().entries as [
      LibraryEntry,
      LibraryEntry,
    ];

    dialog = openLibrary();
    const headers = within(dialog)
      .getAllByRole("columnheader")
      .map((h) => h.textContent);
    expect(headers).toEqual([
      "Starred",
      "Date",
      "White",
      "Black",
      "Result",
      "Ending",
      "Moves",
      "Opening",
      "Mode",
      "Actions",
    ]);
    expect(within(dialog).getByTestId("library-count")).toHaveTextContent(
      "2 games"
    );
    const mateRow = within(dialog).getByTestId(`library-row-${mate.id}`);
    expect(mateRow).toHaveTextContent("Checkmate");
    expect(mateRow).toHaveTextContent("0-1");

    fireEvent.change(within(dialog).getByTestId("library-filter-outcome"), {
      target: { value: "white" },
    });
    expect(within(dialog).getByTestId("library-count")).toHaveTextContent(
      "2 games, 0 shown"
    );
    expect(
      within(dialog).getByTestId("btn-library-export-shown")
    ).toBeDisabled();
    fireEvent.change(within(dialog).getByTestId("library-sort"), {
      target: { value: "shortest" },
    });
    fireEvent.change(within(dialog).getByTestId("library-filter-outcome"), {
      target: { value: "all" },
    });

    fireEvent.click(within(dialog).getByTestId(`library-star-${mate.id}`));
    expect(storedLibrary().entries.find((e) => e.id === mate.id)?.starred).toBe(
      true
    );
    expect(
      within(dialog).getByTestId(`library-star-${mate.id}`)
    ).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(within(dialog).getByTestId(`library-export-${mate.id}`));
    expect(download).toHaveBeenLastCalledWith(
      expect.stringMatching(
        /^chessforge_game_white_vs_black_2026\d+_\d+\.pgn$/
      ),
      mate.pgn
    );
    fireEvent.click(within(dialog).getByTestId("btn-library-export-shown"));
    expect(download).toHaveBeenLastCalledWith(
      "chessforge-library-2026-12-20.pgn",
      expect.stringContaining("Qh4#")
    );

    fireEvent.click(
      within(dialog).getByTestId(`library-delete-${resigned.id}`)
    );
    expect(storedLibrary().entries).toHaveLength(2);
    fireEvent.click(
      within(dialog).getByTestId(`library-confirm-delete-${resigned.id}`)
    );
    expect(storedLibrary().entries.map((e) => e.id)).toEqual([mate.id]);
    expect(within(dialog).getByTestId("library-count")).toHaveTextContent(
      "1 game"
    );
    download.mockRestore();
  });

  it("TC-P13S39-13: opening a game over one in progress asks first, shows the banner, and Close starts a new game", async () => {
    renderApp();
    await play(FOOLS_MATE);
    const [mate] = storedLibrary().entries as [LibraryEntry];
    await inSession(() => session.reset());
    await play([["e2", "e4"]]);

    openLibrary();
    fireEvent.click(screen.getByTestId(`library-open-${mate.id}`));
    expect(
      screen.getByTestId("library-open-confirm-modal")
    ).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("btn-cancel-library-open"));
    expect(session.getState().moveHistory).toHaveLength(1);

    openLibrary();
    fireEvent.click(screen.getByTestId(`library-open-${mate.id}`));
    fireEvent.click(screen.getByTestId("btn-confirm-library-open"));
    await flush();
    expect(session.getState().moveHistory).toHaveLength(4);
    expect(screen.getByTestId("library-banner")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("btn-close-library-banner"));
    await flush();
    expect(screen.queryByTestId("library-banner")).toBeNull();
    const state = session.getState();
    expect(state.moveHistory).toHaveLength(0);
    expect(state.imported).toBe(false);
    expect(state.mode).toBe("human_vs_human");
    expect(storedLibrary().entries).toHaveLength(1);
  });

  it("TC-P13S39-13: a game started without a move yet is asked about too; only the untouched board is not (Kira's review)", async () => {
    renderApp();
    await play(FOOLS_MATE);
    const [mate] = storedLibrary().entries as [LibraryEntry];
    const askedBeforeOpening = (): boolean => {
      openLibrary();
      fireEvent.click(screen.getByTestId(`library-open-${mate.id}`));
      const asked = screen.queryByTestId("library-open-confirm-modal") !== null;
      if (asked) fireEvent.click(screen.getByTestId("btn-cancel-library-open"));
      return asked;
    };

    // Human vs Computer, the human to move, no move yet.
    await inSession(() =>
      session.reset({
        mode: "human_vs_engine",
        players: {
          w: { id: "h", name: "You", color: "w", type: "human" },
          b: {
            id: "c",
            name: "Stockfish",
            color: "b",
            type: "engine",
            difficulty: 3,
          },
        },
      })
    );
    expect(askedBeforeOpening()).toBe(true);
    expect(session.getState().mode).toBe("human_vs_engine");

    // Two players from a set-up position, no move yet.
    const hvh = {
      w: { id: "w", name: "White", color: "w", type: "human" },
      b: { id: "b", name: "Black", color: "b", type: "human" },
    } as const;
    await inSession(() =>
      session.reset({
        mode: "human_vs_human",
        players: hvh,
        initialFen: "4k3/8/8/8/8/8/8/R3K3 w - - 0 1",
      })
    );
    expect(askedBeforeOpening()).toBe(true);

    // Two players with a clock, no move yet.
    await inSession(() =>
      session.reset({
        mode: "human_vs_human",
        players: hvh,
        timeControl: { type: "blitz", initialMs: 300_000, incrementMs: 0 },
      })
    );
    expect(askedBeforeOpening()).toBe(true);

    // The untouched board opens the game at once.
    await inSession(() =>
      session.reset({
        mode: "human_vs_human",
        players: hvh,
        timeControl: { type: "none", initialMs: 0, incrementMs: 0 },
      })
    );
    openLibrary();
    fireEvent.click(screen.getByTestId(`library-open-${mate.id}`));
    await flush();
    expect(screen.queryByTestId("library-open-confirm-modal")).toBeNull();
    expect(session.getState().moveHistory).toHaveLength(4);
  });

  it("TC-P13S39-07: a damaged library is shown as such and kept until the user agrees", async () => {
    window.localStorage.setItem(LIBRARY_STORAGE_KEY, "{oops");
    renderApp();
    await play(FOOLS_MATE);
    expect(window.localStorage.getItem(LIBRARY_STORAGE_KEY)).toBe("{oops");
    expect(screen.getByText(/library could not be read/)).toBeInTheDocument();

    const dialog = openLibrary();
    expect(within(dialog).getByTestId("library-damaged")).toBeInTheDocument();
    fireEvent.click(within(dialog).getByTestId("btn-library-start-new"));
    expect(window.localStorage.getItem(LIBRARY_STORAGE_KEY)).toBe("{oops");
    fireEvent.click(
      within(dialog).getByTestId("btn-library-confirm-start-new")
    );
    expect(storedLibrary()).toEqual({ version: 1, entries: [] });
    expect(within(dialog).getByTestId("library-empty")).toBeInTheDocument();
  });

  it("TC-P13S39-06: a failed library write keeps the game and says Export PGN still works", async () => {
    renderApp();
    const original = Storage.prototype.setItem;
    const spy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(function (this: Storage, key: string, value: string) {
        if (key === LIBRARY_STORAGE_KEY) {
          const e = new Error("full");
          e.name = "QuotaExceededError";
          throw e;
        }
        original.call(this, key, value);
      });
    await play(FOOLS_MATE);
    spy.mockRestore();
    expect(window.localStorage.getItem(LIBRARY_STORAGE_KEY)).toBeNull();
    expect(
      screen.getByText(/could not be saved to the library \(storage is full\)/)
    ).toHaveTextContent("Export PGN still saves this game");
    expect(session.getState().moveHistory).toHaveLength(4);
  });

  it("TC-P13S39-14: settings default to saving, older settings load, and the library is not read at start-up", async () => {
    expect(DEFAULT_PERSISTED_SETTINGS.saveToLibrary).toBe(true);
    expect(DEFAULT_PERSISTED_SETTINGS.libraryIncludeCvC).toBe(false);
    const {
      saveToLibrary: _s,
      libraryIncludeCvC: _c,
      ...older
    } = DEFAULT_PERSISTED_SETTINGS;
    const parsed = PersistedSettingsSchema.parse(older);
    expect(parsed.saveToLibrary).toBe(true);
    expect(parsed.libraryIncludeCvC).toBe(false);

    window.localStorage.setItem(
      LIBRARY_STORAGE_KEY,
      JSON.stringify({ version: 1, entries: [] })
    );
    const getItem = vi.spyOn(Storage.prototype, "getItem");
    renderApp();
    await flush();
    expect(
      getItem.mock.calls.some(([key]) => key === LIBRARY_STORAGE_KEY)
    ).toBe(false);
    getItem.mockRestore();

    // Reset to Defaults leaves the library alone.
    fireEvent.click(screen.getByTestId("btn-open-settings"));
    fireEvent.click(screen.getByTestId("btn-reset-settings"));
    fireEvent.click(screen.getByTestId("btn-confirm-reset-settings"));
    expect(window.localStorage.getItem(LIBRARY_STORAGE_KEY)).toBe(
      JSON.stringify({ version: 1, entries: [] })
    );
    expect(window.localStorage.getItem(DEFAULT_STORAGE_KEY)).not.toBeNull();
  });
});
