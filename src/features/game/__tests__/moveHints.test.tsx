import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import App from "../../../App";
import { MockEngineWorkerBridge } from "../../engine/MockEngineWorkerBridge";
import { EngineServiceImpl } from "../../engine/EngineServiceImpl";
import { setSharedEngineService } from "../../engine/useEngineOpponent";
import { useMoveHint } from "../../engine/useMoveHint";
import { renderHook } from "@testing-library/react";
import type { EngineWorkerRequest } from "../../engine/types";
import { EVAL_DEBOUNCE_MS } from "../../engine/usePositionEvaluation";
import {
  HINT_DEPTH,
  HINT_MOVETIME_MS,
  HINT_MULTI_PV,
  HINT_SKILL_LEVEL,
} from "../../engine/useMoveHint";
import { DEFAULT_STORAGE_KEY } from "../../../domain/persistence/PersistenceService";
import { createGameSession } from "../GameSessionController";
import { formatHintsUsed } from "../playerLabels";
import { HintCard } from "../HintCard";
import { GameActionDock } from "../GameActionDock";
import type { MoveExplanation } from "../../../domain/chess/moveExplanation";
import {
  DEFAULT_PERSISTED_SETTINGS,
  PersistedActiveGameSchema,
  PersistedSettingsSchema,
} from "../../../domain/persistence/schema";

type SearchRequest = Extract<EngineWorkerRequest, { type: "SEARCH" }>;

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

describe("Move hints in the app (P13-S38)", () => {
  let bridge: MockEngineWorkerBridge;
  let engine: EngineServiceImpl;

  const searches = (): SearchRequest[] =>
    bridge.getRequests().filter((r): r is SearchRequest => r.type === "SEARCH");
  const stops = (): number =>
    bridge.getRequests().filter((r) => r.type === "STOP").length;

  const advance = async (ms: number) => {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(ms);
    });
  };

  const flush = async () => {
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
  };

  /** Answers the last search: two lines, then the best move. */
  const answerHint = async (
    best = "g1f3",
    lines: readonly {
      pv: string[];
      scoreCp?: number;
      mate?: number;
    }[] = [
      { pv: ["g1f3", "d7d5", "d2d4"], scoreCp: 30 },
      { pv: ["e2e4", "e7e5"], scoreCp: 25 },
    ]
  ) => {
    const token = searches().at(-1)?.request.searchToken ?? "";
    await act(async () => {
      lines.forEach((line, i) => {
        bridge.respondSearchInfo({
          searchToken: token,
          depth: 18,
          multipv: i + 1,
          pv: line.pv,
          ...(line.scoreCp !== undefined ? { scoreCp: line.scoreCp } : {}),
          ...(line.mate !== undefined ? { mate: line.mate } : {}),
        });
      });
      bridge.respondBestMove(token, best);
    });
    await flush();
  };

  const startGame = (mode: "human-vs-human" | "human-vs-engine") => {
    fireEvent.click(screen.getByTestId("btn-reset-game"));
    fireEvent.click(screen.getByTestId(`mode-${mode}`));
    fireEvent.click(screen.getByTestId("btn-submit-new-game"));
  };

  const play = (from: string, to: string) => {
    fireEvent.click(screen.getByTestId(`board-square-${from}`));
    fireEvent.click(screen.getByTestId(`board-square-${to}`));
  };

  const openGameplay = () => {
    fireEvent.click(screen.getByTestId("btn-open-settings"));
    fireEvent.click(screen.getByTestId("tab-gameplay"));
  };
  const closeSettings = () => {
    fireEvent.click(screen.getByTestId("btn-done-settings"));
  };

  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
    bridge = new MockEngineWorkerBridge({
      autoRespondReady: true,
      autoRespondBestMove: false,
    });
    engine = new EngineServiceImpl(bridge);
    setSharedEngineService(engine);
  });

  afterEach(() => {
    cleanup();
    setSharedEngineService(null);
    engine.dispose();
    vi.useRealTimers();
  });

  it("TC-P13S38-04: a hint searches at full strength and pauses the evaluation until it is answered", async () => {
    render(<App />);
    openGameplay();
    fireEvent.click(screen.getByTestId("engine-lines-1"));
    closeSettings();
    await advance(EVAL_DEBOUNCE_MS);
    expect(searches()).toHaveLength(1);
    const evalToken = searches()[0]!.request.searchToken;

    fireEvent.click(screen.getByTestId("btn-hint"));
    await flush();

    // The evaluation's search was stopped and the hint's started.
    expect(stops()).toBeGreaterThanOrEqual(1);
    const hint = searches().at(-1)!;
    expect(hint.request.searchToken).not.toBe(evalToken);
    expect(hint.request).toMatchObject({
      fen: START,
      skillLevel: HINT_SKILL_LEVEL,
      multiPv: HINT_MULTI_PV,
      movetimeMs: HINT_MOVETIME_MS,
      depth: HINT_DEPTH,
      capDepth: true,
    });
    expect(hint.request.elo).toBeUndefined();
    expect(screen.getByTestId("btn-hint")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByTestId("hint-spinner")).toBeInTheDocument();
    expect(screen.getByTestId("engine-lines-panel")).toHaveAttribute(
      "data-status",
      "paused"
    );

    await answerHint();
    expect(screen.getByTestId("hint-card-move")).toHaveTextContent("Hint: Nf3");
    expect(screen.getByTestId("btn-hint")).toHaveAttribute(
      "aria-pressed",
      "true"
    );

    // The evaluation searches again once the hint is answered.
    const before = searches().length;
    await advance(EVAL_DEBOUNCE_MS);
    expect(searches().length).toBe(before + 1);
    expect(searches().at(-1)?.request.multiPv).toBe(1);
  });

  it("TC-P13S38-04: when the engine fails during a hint, the user is told and no hint shows", async () => {
    render(<App />);
    fireEvent.click(screen.getByTestId("btn-hint"));
    await flush();
    expect(screen.getByTestId("btn-hint")).toHaveAttribute("aria-busy", "true");
    await act(async () => {
      bridge.simulateWorkerCrash("worker died");
    });
    await flush();
    expect(
      screen.getByText("No hint this time: the engine did not answer.")
    ).toBeInTheDocument();
    expect(screen.queryByTestId("hint-card")).toBeNull();
    expect(screen.getByTestId("btn-hint")).toHaveAttribute(
      "aria-busy",
      "false"
    );
  });

  it("TC-P13S38-05: a hint asked for one position never appears on another", async () => {
    render(<App />);
    fireEvent.keyDown(window, { key: "h" });
    await flush();
    const asked = searches().at(-1)!;
    expect(asked.request.fen).toBe(START);

    // A move before the answer: the search is cancelled, nothing is shown.
    play("e2", "e4");
    await flush();
    expect(stops()).toBeGreaterThanOrEqual(1);
    await act(async () => {
      bridge.respondBestMove(asked.request.searchToken, "g1f3");
    });
    await flush();
    expect(screen.queryByTestId("hint-card")).toBeNull();
    expect(screen.queryByTestId("hint-arrow-g1-f3")).toBeNull();

    // A shown hint clears on the next move and on Undo.
    fireEvent.click(screen.getByTestId("btn-hint"));
    await flush();
    await answerHint("e7e5", [{ pv: ["e7e5", "g1f3"], scoreCp: -20 }]);
    expect(screen.getByTestId("hint-card")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("btn-undo-move"));
    await flush();
    expect(screen.queryByTestId("hint-card")).toBeNull();

    // A new game from the same position drops the old game's hint.
    fireEvent.click(screen.getByTestId("btn-hint"));
    await flush();
    await answerHint();
    expect(screen.getByTestId("hint-card")).toBeInTheDocument();
    startGame("human-vs-human");
    await flush();
    expect(screen.queryByTestId("hint-card")).toBeNull();
  });

  it("TC-P13S38-06: no hint on the computer's turn, and a hint never stops the opponent's search", async () => {
    render(<App />);
    startGame("human-vs-engine");
    await flush();
    play("e2", "e4");
    await flush();

    const opponent = searches().at(-1)!;
    expect(opponent.request.skillLevel).not.toBe(HINT_SKILL_LEVEL);
    const button = screen.getByTestId("btn-hint");
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("title", "Wait for the computer's move");

    const stopsBefore = stops();
    fireEvent.keyDown(window, { key: "H" });
    await flush();
    expect(searches().at(-1)).toBe(opponent);
    expect(stops()).toBe(stopsBefore);

    await act(async () => {
      bridge.respondBestMove(opponent.request.searchToken, "e7e5");
    });
    await advance(400);
    expect(screen.getByTestId("btn-hint")).not.toBeDisabled();
  });

  it("TC-P13S38-07: the button and H follow the Hints setting and say why a hint is not possible", async () => {
    render(<App />);
    expect(screen.getByTestId("game-action-dock-primary")).toHaveClass(
      "game-action-dock__primary--five"
    );
    const primary = screen.getByTestId("game-action-dock-primary");
    const labels = Array.from(primary.querySelectorAll("button")).map(
      (b) => b.textContent
    );
    expect(labels).toEqual([
      "New Game",
      "Undo",
      "Hint",
      "Offer Draw",
      "Resign",
    ]);
    expect(screen.getByTestId("btn-hint")).toHaveAttribute(
      "aria-keyshortcuts",
      "H"
    );

    // Game over.
    fireEvent.click(screen.getByTestId("btn-resign-game"));
    fireEvent.click(screen.getByTestId("btn-confirm-resign"));
    fireEvent.click(screen.getByTestId("btn-close-result"));
    expect(screen.getByTestId("btn-hint")).toBeDisabled();
    expect(screen.getByTestId("btn-hint")).toHaveAttribute(
      "title",
      "No hints: the game is over"
    );

    // Computer vs Computer: no player actions, no Hint.
    fireEvent.click(screen.getByTestId("btn-reset-game"));
    fireEvent.click(screen.getByTestId("mode-engine-vs-engine"));
    fireEvent.click(screen.getByTestId("btn-submit-new-game"));
    await flush();
    expect(screen.queryByTestId("btn-hint")).toBeNull();

    // Hints off: no button, and H does nothing.
    startGame("human-vs-human");
    await flush();
    openGameplay();
    fireEvent.click(screen.getByTestId("switch-hints"));
    expect(screen.getByTestId("switch-explain-hints")).toBeDisabled();
    closeSettings();
    expect(screen.queryByTestId("btn-hint")).toBeNull();
    expect(screen.getByTestId("game-action-dock-primary")).not.toHaveClass(
      "game-action-dock__primary--five"
    );
    const before = searches().length;
    fireEvent.keyDown(window, { key: "h" });
    await flush();
    expect(searches()).toHaveLength(before);
  });

  it("TC-P13S38-07: while reviewing an earlier move a hint is not possible", async () => {
    render(<App />);
    play("e2", "e4");
    play("e7", "e5");
    await flush();
    fireEvent.click(screen.getByTestId("move-cell-0"));
    await flush();
    expect(screen.getByTestId("btn-hint")).toBeDisabled();
    expect(screen.getByTestId("btn-hint")).toHaveAttribute(
      "title",
      "Hints are for the live position: go to the last move"
    );
  });

  it("TC-P13S38-08: the hint arrow has its own style, Escape clears it, and the PGN has no arrow", async () => {
    render(<App />);
    fireEvent.click(screen.getByTestId("btn-hint"));
    await flush();
    await answerHint();

    const arrow = screen.getByTestId("hint-arrow-g1-f3");
    expect(arrow).toHaveClass("board-hint-arrow");
    expect(arrow.getAttribute("class")).not.toMatch(/board-annotation--/);
    expect(screen.getByTestId("hint-card-meta")).toHaveTextContent(
      "White +0.3"
    );

    fireEvent.click(screen.getByTestId("btn-export-pgn"));
    const pgn = (
      screen.getByTestId("pgn-export-textarea") as HTMLTextAreaElement
    ).value;
    expect(pgn).not.toMatch(/%cal|g1f3|Nf3/);
    fireEvent.click(screen.getByTestId("btn-close-pgn-export-modal"));

    fireEvent.keyDown(window, { key: "Escape" });
    await flush();
    expect(screen.queryByTestId("hint-card")).toBeNull();
    expect(screen.queryByTestId("hint-arrow-g1-f3")).toBeNull();

    // Pressing Hint again while a hint shows hides it.
    fireEvent.click(screen.getByTestId("btn-hint"));
    await flush();
    await answerHint();
    expect(screen.getByTestId("hint-card")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("btn-hint"));
    expect(screen.queryByTestId("hint-card")).toBeNull();
  });

  it("TC-P13S38-11: hintsUsed counts each hint for its side, survives Undo and is saved", async () => {
    render(<App />);
    fireEvent.click(screen.getByTestId("btn-hint"));
    await flush();
    await answerHint();
    play("g1", "f3");
    await flush();
    fireEvent.click(screen.getByTestId("btn-hint"));
    await flush();
    await answerHint("d7d5", [{ pv: ["d7d5"], scoreCp: -30 }]);
    fireEvent.click(screen.getByTestId("btn-undo-move"));
    await advance(1000);

    const stored = window.localStorage.getItem(DEFAULT_STORAGE_KEY) ?? "";
    expect(stored).toContain('"hintsUsed":{"w":1,"b":1}');
  });
});

describe("Move hint pieces (P13-S38)", () => {
  const explanation: MoveExplanation = {
    san: "Nf3",
    spoken: "knight to f3",
    evaluationText: "White +0.3",
    evaluation: { kind: "cp", value: 30 },
    sentences: [
      "After it the engine rates the position White +0.3, expecting 1... d5 2. d4.",
    ],
    onlyMove: false,
  };

  it("TC-P13S38-09: the tooltip opens on hover and focus, is the card's description, and closes on Escape", () => {
    render(<HintCard explanation={explanation} explain onDismiss={() => {}} />);
    const body = screen.getByTestId("hint-card-body");
    const tooltip = screen.getByTestId("hint-card-tooltip");
    expect(tooltip).toHaveAttribute("role", "tooltip");
    expect(body.getAttribute("aria-describedby")).toBe(tooltip.id);
    expect(tooltip).toHaveAttribute("data-open", "false");

    fireEvent.mouseEnter(body);
    expect(tooltip).toHaveAttribute("data-open", "true");
    fireEvent.mouseLeave(body);
    expect(tooltip).toHaveAttribute("data-open", "false");

    fireEvent.focus(body);
    expect(tooltip).toHaveAttribute("data-open", "true");
    fireEvent.keyDown(body, { key: "Escape" });
    expect(tooltip).toHaveAttribute("data-open", "false");
  });

  it("TC-P13S38-09: with Explain hints off there is no tooltip", () => {
    render(
      <HintCard
        explanation={{ ...explanation, onlyMove: true }}
        explain={false}
        onDismiss={() => {}}
      />
    );
    expect(screen.queryByTestId("hint-card-tooltip")).toBeNull();
    expect(screen.getByTestId("hint-card-body")).not.toHaveAttribute(
      "aria-describedby"
    );
    expect(screen.getByTestId("hint-card-meta")).toHaveTextContent(
      "the only legal move · White +0.3"
    );
  });

  it("TC-P13S38-09: the Hint button's tooltip is the explanation while its hint shows", () => {
    const noop = () => {};
    render(
      <GameActionDock
        orientation="w"
        isGameOver={false}
        canUndo
        reducedMotion={false}
        activeResigningPlayer="White"
        targetPlayerName="Black"
        onNewGame={noop}
        onUndo={noop}
        onOfferDraw={noop}
        onResign={noop}
        onFlipBoard={noop}
        onRestart={noop}
        onExportPgn={noop}
        onImportPgn={noop}
        onOpenFen={noop}
        onToggleMotion={noop}
        hint={{
          onHint: noop,
          disabledReason: null,
          searching: false,
          shown: true,
          explanation: "It gives check.",
        }}
      />
    );
    expect(screen.getByTestId("btn-hint")).toHaveAttribute(
      "title",
      "It gives check."
    );
  });

  it("TC-P13S38-12: the result line shows the count only when above zero", () => {
    const human = { type: "human" } as const;
    const engine = { type: "engine" } as const;
    expect(formatHintsUsed({ w: 0, b: 0 }, { w: human, b: human })).toBeNull();
    expect(formatHintsUsed(undefined, { w: human, b: engine })).toBeNull();
    expect(formatHintsUsed({ w: 2, b: 0 }, { w: human, b: engine })).toBe(
      "Hints used: 2"
    );
    expect(formatHintsUsed({ w: 0, b: 1 }, { w: engine, b: human })).toBe(
      "Hints used: 1"
    );
    expect(formatHintsUsed({ w: 2, b: 0 }, { w: human, b: human })).toBe(
      "Hints used: White 2, Black 0"
    );
  });

  it("TC-P13S38-11: a save without hintsUsed loads with none, and a new game starts at zero", () => {
    const session = createGameSession({ mode: "human_vs_human" });
    expect(session.getState().hintsUsed).toEqual({ w: 0, b: 0 });
    session.recordHint("w");
    session.recordHint("w");
    session.recordHint("b");
    expect(session.getState().hintsUsed).toEqual({ w: 2, b: 1 });
    session.reset();
    expect(session.getState().hintsUsed).toEqual({ w: 0, b: 0 });
  });

  it("TC-P13S38-10: Hints and Explain hints default to on, and older settings load unchanged", () => {
    expect(DEFAULT_PERSISTED_SETTINGS.hints).toBe(true);
    expect(DEFAULT_PERSISTED_SETTINGS.explainHints).toBe(true);
    const {
      hints: _h,
      explainHints: _e,
      ...older
    } = DEFAULT_PERSISTED_SETTINGS;
    const parsed = PersistedSettingsSchema.parse({
      ...older,
      boardTheme: "wood",
    });
    expect(parsed.hints).toBe(true);
    expect(parsed.explainHints).toBe(true);
    expect(parsed.boardTheme).toBe("wood");
  });

  it("TC-P13S38-11: the count is saved with the game and restored; a v1.3.0 save restores none", () => {
    const session = createGameSession({ mode: "human_vs_human" });
    session.makeMove({ from: "e2", to: "e4" });
    session.recordHint("b");
    session.recordHint("b");
    const snapshot = PersistedActiveGameSchema.parse(session.toSnapshot("w"));
    expect(snapshot.hintsUsed).toEqual({ w: 0, b: 2 });

    const restored = createGameSession({ mode: "human_vs_human" });
    expect(restored.restoreSession(snapshot).success).toBe(true);
    expect(restored.getState().hintsUsed).toEqual({ w: 0, b: 2 });

    const { hintsUsed: _n, ...older } = snapshot;
    const fromOlder = createGameSession({ mode: "human_vs_human" });
    expect(
      fromOlder.restoreSession(PersistedActiveGameSchema.parse(older)).success
    ).toBe(true);
    expect(fromOlder.getState().hintsUsed).toEqual({ w: 0, b: 0 });
    expect(fromOlder.toSnapshot("w").hintsUsed).toBeUndefined();
  });

  it("TC-P13S38-04: a hint asked while the engine is still starting waits for it", async () => {
    const bridge = new MockEngineWorkerBridge({
      autoRespondReady: false,
      autoRespondBestMove: false,
    });
    const engine = new EngineServiceImpl(bridge);
    const starting = engine.init();
    expect(engine.state).toBe("starting");
    const { result } = renderHook(() =>
      useMoveHint({ fen: START, available: true, engineService: engine })
    );
    await act(async () => {
      result.current.toggleHint();
      await Promise.resolve();
    });
    expect(result.current.searching).toBe(true);
    await act(async () => {
      bridge.respondReady();
      await starting;
    });
    const search = bridge
      .getRequests()
      .filter((r): r is SearchRequest => r.type === "SEARCH");
    expect(search).toHaveLength(1);
    await act(async () => {
      bridge.respondBestMove(search[0]!.request.searchToken, "e2e4");
      await Promise.resolve();
    });
    expect(result.current.hint?.moveUci).toBe("e2e4");
    engine.dispose();
  });

  it("TC-P13S38-04: a hint the engine cancels on the same position clears, and a second hint can start (Kira's review)", async () => {
    const bridge = new MockEngineWorkerBridge({
      autoRespondReady: true,
      autoRespondBestMove: false,
    });
    const engine = new EngineServiceImpl(bridge);
    await engine.init();
    const onFailed = vi.fn();
    const { result } = renderHook(() =>
      useMoveHint({
        fen: START,
        available: true,
        engineService: engine,
        onFailed,
      })
    );
    await act(async () => {
      result.current.toggleHint();
      await Promise.resolve();
    });
    expect(result.current.searching).toBe(true);

    // Another caller takes the engine: the position has not changed.
    await act(async () => {
      await engine.cancelSearch();
      await Promise.resolve();
    });
    expect(result.current.searching).toBe(false);
    expect(result.current.hint).toBeNull();
    expect(onFailed).not.toHaveBeenCalled();

    await act(async () => {
      result.current.toggleHint();
      await Promise.resolve();
    });
    expect(result.current.searching).toBe(true);
    const searches = bridge
      .getRequests()
      .filter((r): r is SearchRequest => r.type === "SEARCH");
    expect(searches).toHaveLength(2);
    await act(async () => {
      bridge.respondBestMove(searches[1]!.request.searchToken, "d2d4");
      await Promise.resolve();
    });
    expect(result.current.hint?.moveUci).toBe("d2d4");
    expect(result.current.searching).toBe(false);
    engine.dispose();
  });
});
