import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import App from "../../../App";
import { DeterministicFakeTimeProvider } from "../../../domain/clock/timeProvider";
import { MockEngineWorkerBridge } from "../../engine/MockEngineWorkerBridge";
import { EngineServiceImpl } from "../../engine/EngineServiceImpl";
import { setSharedEngineService } from "../../engine/useEngineOpponent";
import type { EngineWorkerRequest } from "../../engine/types";
import { getEngineDifficultyConfig } from "../../engine/difficulty";
import { EVAL_DEBOUNCE_MS } from "../../engine/usePositionEvaluation";
import { DEFAULT_STORAGE_KEY } from "../../../domain/persistence/PersistenceService";
import {
  createDefaultPersistedState,
  type PersistedStateV1,
} from "../../../domain/persistence/schema";
import {
  createGameSession,
  type GameSessionController,
} from "../../game/GameSessionController";
import type { Square } from "../../../domain/chess/types";
import { ENDGAME_DRILLS, type EndgameDrill } from "../endgameDrills";

/**
 * Phase 13 · Sprint 32: Endgame Trainer in the app.
 * Reference: docs/testing/test_cases_catalog_P13_S32.md
 */

type SearchRequest = Extract<EngineWorkerRequest, { type: "SEARCH" }>;

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const OPPOSITION_FEN = "8/8/4k3/8/4P3/4K3/8/8 w - - 0 1";
const PHILIDOR_FEN = "3k4/1R6/r7/3PK3/8/8/8/8 b - - 0 1";
const LEVEL_8_SKILL = getEngineDifficultyConfig(8).skillLevel;

// Test-only drills (catalog §2.2): each fits in one or two moves.
const MATE_DRILL: EndgameDrill = {
  id: "test-mate",
  group: "basic-mates",
  name: "Back-rank mate",
  userSide: "w",
  goal: "win",
  objective: "Checkmate the king",
  hint: "The back rank is open.",
  fen: "6k1/5ppp/4R3/8/8/8/8/6K1 w - - 0 1",
};
const STALEMATE_DRILL: EndgameDrill = {
  id: "test-stalemate",
  group: "basic-mates",
  name: "Stalemate trap",
  userSide: "w",
  goal: "win",
  objective: "Checkmate the king",
  hint: "Leave the king a square.",
  fen: "7k/8/8/6Q1/8/8/8/6K1 w - - 0 1",
};
const BARE_KINGS_DRILL: EndgameDrill = {
  id: "test-bare-kings",
  group: "pawn-endings",
  name: "Take the pawn",
  userSide: "b",
  goal: "hold",
  holdMoves: 20,
  objective: "Hold the draw",
  hint: "The pawn is loose.",
  fen: "8/8/8/8/8/8/4kP2/7K b - - 0 1",
};
const SHORT_HOLD_DRILL: EndgameDrill = {
  id: "test-short-hold",
  group: "rook-endings",
  name: "Two-move hold",
  userSide: "b",
  goal: "hold",
  holdMoves: 2,
  objective: "Hold the draw",
  hint: "Keep the rook on the sixth rank.",
  fen: PHILIDOR_FEN,
};
const TEST_DRILLS: readonly EndgameDrill[] = [
  MATE_DRILL,
  STALEMATE_DRILL,
  BARE_KINGS_DRILL,
  SHORT_HOLD_DRILL,
];

describe("Endgame Training in the app (P13-S32)", () => {
  let fakeTime: DeterministicFakeTimeProvider;
  let mockBridge: MockEngineWorkerBridge;
  let engine: EngineServiceImpl;

  beforeEach(() => {
    vi.useFakeTimers();
    fakeTime = new DeterministicFakeTimeProvider(1_000_000);
    mockBridge = new MockEngineWorkerBridge({
      autoRespondReady: true,
      autoRespondBestMove: false,
    });
    engine = new EngineServiceImpl(mockBridge);
    setSharedEngineService(engine);
    window.localStorage.clear();
  });

  afterEach(() => {
    // Unmount before disposing, so no hook reacts to the disposal outside act.
    cleanup();
    setSharedEngineService(null);
    engine.dispose();
    vi.useRealTimers();
  });

  /** Advances the clock's time and the timers together, letting promises settle. */
  async function advance(ms: number): Promise<void> {
    await act(async () => {
      fakeTime.advanceBy(ms);
      await vi.advanceTimersByTimeAsync(ms);
    });
  }

  function searches(): SearchRequest[] {
    return mockBridge
      .getRequests()
      .filter((r): r is SearchRequest => r.type === "SEARCH");
  }

  async function answerLastSearch(uciMove: string): Promise<void> {
    const last = searches().at(-1);
    if (!last) throw new Error("no search to answer");
    await act(async () => {
      mockBridge.respondBestMove(last.request.searchToken, uciMove);
      await vi.advanceTimersByTimeAsync(0);
    });
  }

  function storedState(): PersistedStateV1 {
    const raw = window.localStorage.getItem(DEFAULT_STORAGE_KEY);
    if (raw === null) throw new Error("nothing stored");
    return JSON.parse(raw) as PersistedStateV1;
  }

  function storedSolved(): unknown {
    return storedState().metadata?.endgameTrainer;
  }

  /** Stores settings (and anything else) before the app starts. */
  function preload(patch: Partial<PersistedStateV1>): void {
    const base = createDefaultPersistedState();
    window.localStorage.setItem(
      DEFAULT_STORAGE_KEY,
      JSON.stringify({ ...base, ...patch })
    );
  }

  function withEngineHelpOn(): void {
    const base = createDefaultPersistedState();
    preload({
      settings: { ...base.settings, showEvalBar: true, engineLines: 2 },
    });
  }

  function currentFen(): string {
    fireEvent.click(screen.getByTestId("btn-fen-workflow"));
    const fen = screen.getByTestId("current-fen-display").textContent ?? "";
    fireEvent.click(screen.getByTestId("btn-close-fen-modal"));
    return fen.trim();
  }

  async function startDrill(id: string): Promise<void> {
    fireEvent.click(screen.getByTestId("btn-open-endgame-training"));
    fireEvent.click(screen.getByTestId(`drill-option-${id}`));
    fireEvent.click(screen.getByTestId("btn-start-drill"));
    await advance(0);
  }

  async function userMove(from: Square, to: Square): Promise<void> {
    fireEvent.click(screen.getByTestId(`board-square-${from}`));
    fireEvent.click(screen.getByTestId(`board-square-${to}`));
    await advance(0);
  }

  function renderApp(
    props: {
      drills?: readonly EndgameDrill[];
      session?: GameSessionController;
    } = {}
  ) {
    return render(
      <App
        timeProvider={fakeTime}
        endgameDrills={props.drills}
        sessionController={props.session}
      />
    );
  }

  it("TC-P13S32-05: the dialog lists three groups and eight drills, marks solved ones, shows a hint on choosing, and Escape returns focus", async () => {
    preload({ metadata: { endgameTrainer: { solved: ["krk", "philidor"] } } });
    renderApp();

    const openButton = screen.getByTestId("btn-open-endgame-training");
    expect(openButton).toHaveTextContent("Endgame Training");
    openButton.focus();
    fireEvent.click(openButton);
    expect(screen.getByRole("dialog")).toHaveAccessibleName("Endgame Training");
    await act(async () => {});
    expect(screen.getByTestId("btn-close-endgame-trainer")).toHaveFocus();

    expect(screen.getByTestId("endgame-group-basic-mates")).toHaveTextContent(
      "Basic mates"
    );
    expect(screen.getByTestId("endgame-group-pawn-endings")).toHaveTextContent(
      "Pawn endings"
    );
    expect(screen.getByTestId("endgame-group-rook-endings")).toHaveTextContent(
      "Rook endings"
    );
    for (const drill of ENDGAME_DRILLS) {
      const option = screen.getByTestId(`drill-option-${drill.id}`);
      expect(option).toHaveTextContent(drill.name);
      expect(option).toHaveTextContent(
        `${drill.goal === "win" ? "Win" : "Hold the draw"} · You play ${
          drill.userSide === "w" ? "White" : "Black"
        }`
      );
    }
    expect(
      screen.getByTestId("endgame-group-rook-endings").querySelectorAll("li")
    ).toHaveLength(2);
    expect(screen.getByTestId("drill-solved-krk")).toHaveTextContent("Solved");
    expect(screen.getByTestId("drill-solved-philidor")).toBeInTheDocument();
    expect(screen.queryByTestId("drill-solved-kqk")).not.toBeInTheDocument();

    // No drill chosen yet: no hint and no Start.
    expect(screen.queryByTestId("btn-start-drill")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("drill-option-lucena"));
    expect(screen.getByTestId("drill-option-lucena")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByTestId("endgame-drill-hint")).toHaveTextContent(
      "Build a bridge"
    );
    expect(screen.getByTestId("btn-start-drill")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(
      screen.queryByTestId("endgame-trainer-modal")
    ).not.toBeInTheDocument();
    await act(async () => {});
    expect(openButton).toHaveFocus();
    // Nothing changed on the board.
    expect(currentFen()).toBe(START_FEN);
  });

  it("TC-P13S32-06: a drill after a 5+3 game: its position, Black at the bottom, untimed, level 8, no engine help, and untimed again after Try again and Restart", async () => {
    withEngineHelpOn();
    renderApp();

    fireEvent.click(screen.getByTestId("btn-reset-game"));
    fireEvent.click(screen.getByTestId("preset-5---3--blitz-"));
    fireEvent.click(screen.getByTestId("btn-submit-new-game"));
    expect(screen.getByTestId("clock-time-w")).toHaveTextContent("5:00");
    expect(screen.getByTestId("evaluation-bar")).toBeInTheDocument();
    expect(screen.getByTestId("engine-lines-panel")).toBeInTheDocument();
    await advance(EVAL_DEBOUNCE_MS * 2);

    const before = searches().length;
    await startDrill("kpk-opposition");

    expect(currentFen()).toBe(OPPOSITION_FEN);
    expect(screen.getByTestId("chess-board")).toHaveAttribute(
      "data-orientation",
      "b"
    );
    expect(screen.getByTestId("clock-time-w")).toHaveTextContent("∞");
    expect(screen.getByTestId("clock-time-b")).toHaveTextContent("∞");
    expect(screen.getByTestId("drill-goal-name")).toHaveTextContent(
      "King and pawn: the opposition"
    );
    expect(screen.getByTestId("drill-goal-text")).toHaveTextContent(
      "Hold the draw: 0 of 20 moves"
    );
    expect(screen.queryByTestId("evaluation-bar")).not.toBeInTheDocument();
    expect(screen.queryByTestId("engine-lines-panel")).not.toBeInTheDocument();

    // White (the engine) is to move: one search, at level 8, from the
    // drill's position, and no evaluation searches however long we wait.
    await advance(EVAL_DEBOUNCE_MS * 4);
    const drillSearches = searches().slice(before);
    expect(drillSearches).toHaveLength(1);
    expect(drillSearches[0]!.request.fen).toBe(OPPOSITION_FEN);
    expect(drillSearches[0]!.request.skillLevel).toBe(LEVEL_8_SKILL);

    await answerLastSearch("e3d4");
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("1");
    await advance(EVAL_DEBOUNCE_MS * 4);
    expect(searches()).toHaveLength(before + 1);
    expect(screen.getByTestId("clock-time-w")).toHaveTextContent("∞");
    expect(screen.getByTestId("clock-time-b")).toHaveTextContent("∞");

    fireEvent.click(screen.getByTestId("btn-drill-try-again"));
    await advance(0);
    expect(currentFen()).toBe(OPPOSITION_FEN);
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("0");
    expect(screen.getByTestId("clock-time-w")).toHaveTextContent("∞");
    expect(searches().at(-1)!.request.fen).toBe(OPPOSITION_FEN);

    fireEvent.click(screen.getByTestId("btn-restart-game"));
    fireEvent.click(screen.getByTestId("btn-confirm-restart"));
    await advance(0);
    expect(currentFen()).toBe(OPPOSITION_FEN);
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("0");
    expect(screen.getByTestId("clock-time-b")).toHaveTextContent("∞");
    expect(screen.getByTestId("drill-goal-bar")).toBeInTheDocument();
    expect(screen.queryByTestId("evaluation-bar")).not.toBeInTheDocument();
  });

  it("TC-P13S32-07: a checkmate achieves the goal, is kept as solved after a relaunch, and Next drill starts the next one", async () => {
    const first = renderApp({ drills: TEST_DRILLS });
    await startDrill(MATE_DRILL.id);
    expect(screen.getByTestId("drill-goal-text")).toHaveTextContent(
      "Win: checkmate the king"
    );

    await userMove("e6", "e8");
    expect(screen.getByTestId("game-result-modal")).toBeInTheDocument();
    expect(screen.getByTestId("game-result-drill-goal")).toHaveTextContent(
      "Goal achieved"
    );
    expect(screen.getByRole("dialog")).toHaveAccessibleDescription(
      expect.stringContaining("Goal achieved")
    );
    expect(screen.getByTestId("drill-goal-bar")).toHaveAttribute(
      "data-outcome",
      "achieved"
    );
    expect(screen.queryByTestId("btn-rematch")).not.toBeInTheDocument();
    expect(storedSolved()).toEqual({ solved: [MATE_DRILL.id] });

    // A relaunch: the solved mark is still there.
    first.unmount();
    renderApp({ drills: TEST_DRILLS });
    fireEvent.click(screen.getByTestId("btn-open-endgame-training"));
    expect(
      screen.getByTestId(`drill-solved-${MATE_DRILL.id}`)
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId(`drill-solved-${STALEMATE_DRILL.id}`)
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId(`drill-option-${MATE_DRILL.id}`));
    fireEvent.click(screen.getByTestId("btn-start-drill"));
    await advance(0);

    await userMove("e6", "e8");
    fireEvent.click(screen.getByTestId("btn-result-next-drill"));
    await advance(0);
    expect(screen.queryByTestId("game-result-modal")).not.toBeInTheDocument();
    expect(screen.getByTestId("drill-goal-name")).toHaveTextContent(
      STALEMATE_DRILL.name
    );
    expect(currentFen()).toBe(STALEMATE_DRILL.fen);
    expect(storedSolved()).toEqual({ solved: [MATE_DRILL.id] });
  });

  it("TC-P13S32-08: a stalemate misses the goal; Try again and Restart go back to the drill's position", async () => {
    renderApp({ drills: TEST_DRILLS });
    await startDrill(STALEMATE_DRILL.id);

    await userMove("g5", "g6");
    expect(screen.getByTestId("game-result-drill-goal")).toHaveTextContent(
      "Goal not achieved"
    );
    expect(screen.getByTestId("drill-goal-text")).toHaveTextContent(
      "Goal not achieved"
    );
    expect(storedSolved()).toBeUndefined();

    fireEvent.click(screen.getByTestId("btn-result-try-again"));
    await advance(0);
    expect(screen.queryByTestId("game-result-modal")).not.toBeInTheDocument();
    expect(currentFen()).toBe(STALEMATE_DRILL.fen);
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("0");
    expect(screen.getByTestId("drill-goal-text")).toHaveTextContent(
      "Win: checkmate the king"
    );

    // A quiet move, then Restart: the drill's position, not the standard start.
    await userMove("g5", "f5");
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("1");
    fireEvent.click(screen.getByTestId("btn-restart-game"));
    fireEvent.click(screen.getByTestId("btn-confirm-restart"));
    await advance(0);
    expect(currentFen()).toBe(STALEMATE_DRILL.fen);
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("0");
  });

  it("TC-P13S32-09: no draw offers; an early agreement earns nothing; a draw by rule and the hold target are achieved", async () => {
    const session = createGameSession();
    renderApp({ session, drills: [...ENDGAME_DRILLS, ...TEST_DRILLS] });

    // A draw offer left open in an ordinary game closes when a drill starts.
    fireEvent.click(screen.getByTestId("btn-offer-draw"));
    expect(screen.getByTestId("draw-offer-confirm-modal")).toBeInTheDocument();

    // Philidor: Offer Draw is hidden while the drill runs; Resign stays.
    await startDrill("philidor");
    expect(
      screen.queryByTestId("draw-offer-confirm-modal")
    ).not.toBeInTheDocument();
    expect(screen.queryByTestId("btn-offer-draw")).not.toBeInTheDocument();
    expect(screen.getByTestId("btn-resign-game")).toBeInTheDocument();

    // A draw agreed through the session at zero moves earns nothing.
    act(() => {
      expect(session.agreeDraw().success).toBe(true);
    });
    expect(screen.getByTestId("game-result-drill-goal")).toHaveTextContent(
      "Goal not achieved"
    );
    expect(storedSolved()).toBeUndefined();
    fireEvent.click(screen.getByTestId("btn-close-result"));

    // Kxf2: insufficient material.
    await startDrill(BARE_KINGS_DRILL.id);
    await userMove("e2", "f2");
    expect(screen.getByTestId("draw-indicator")).toBeInTheDocument();
    expect(screen.getByTestId("game-result-drill-goal")).toHaveTextContent(
      "Goal achieved"
    );
    expect(storedSolved()).toEqual({ solved: [BARE_KINGS_DRILL.id] });
    fireEvent.click(screen.getByTestId("btn-close-result"));

    // A hold of two moves: after the user's second move the trainer agrees
    // the draw, and the engine plays no more.
    await startDrill(SHORT_HOLD_DRILL.id);
    expect(screen.getByTestId("drill-goal-text")).toHaveTextContent(
      "Hold the draw: 0 of 2 moves"
    );
    await userMove("a6", "a7");
    expect(screen.getByTestId("drill-goal-text")).toHaveTextContent(
      "Hold the draw: 1 of 2 moves"
    );
    const searchesBefore = searches().length;
    await answerLastSearch("e5f5");
    expect(searches()).toHaveLength(searchesBefore);
    await userMove("a7", "a6");
    await advance(1000);

    expect(session.getState().status.state).toBe("draw_agreement");
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("3");
    expect(searches()).toHaveLength(searchesBefore);
    expect(screen.getByTestId("game-result-drill-goal")).toHaveTextContent(
      "Goal achieved"
    );
    expect(storedSolved()).toEqual({
      solved: [BARE_KINGS_DRILL.id, SHORT_HOLD_DRILL.id],
    });
    expect(session.exportPgn()).toContain("1/2-1/2");
  });

  it("TC-P13S32-10: Exit drill, New Game, a loaded FEN and an imported PGN end the drill; an ordinary result keeps Rematch", async () => {
    withEngineHelpOn();
    const session = createGameSession();
    renderApp({ session });

    await startDrill("philidor");
    expect(screen.getByTestId("drill-goal-bar")).toBeInTheDocument();
    expect(screen.queryByTestId("evaluation-bar")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("btn-exit-drill"));
    expect(screen.queryByTestId("drill-goal-bar")).not.toBeInTheDocument();
    expect(screen.getByTestId("evaluation-bar")).toBeInTheDocument();
    expect(screen.getByTestId("engine-lines-panel")).toBeInTheDocument();
    expect(screen.getByTestId("btn-offer-draw")).toBeInTheDocument();
    // The game carries on as it was.
    expect(currentFen()).toBe(PHILIDOR_FEN);

    await startDrill("philidor");
    fireEvent.click(screen.getByTestId("btn-reset-game"));
    fireEvent.click(screen.getByTestId("btn-submit-new-game"));
    expect(screen.queryByTestId("drill-goal-bar")).not.toBeInTheDocument();

    await startDrill("philidor");
    fireEvent.click(screen.getByTestId("btn-fen-workflow"));
    fireEvent.change(screen.getByTestId("fen-input-textarea"), {
      target: { value: PHILIDOR_FEN },
    });
    fireEvent.click(screen.getByTestId("btn-load-fen"));
    await advance(0);
    expect(screen.queryByTestId("drill-goal-bar")).not.toBeInTheDocument();

    await startDrill("philidor");
    fireEvent.click(screen.getByTestId("btn-import-pgn"));
    fireEvent.change(screen.getByTestId("pgn-import-textarea"), {
      target: { value: "1. e4 e5 2. Nf3 Nc6 *" },
    });
    fireEvent.click(screen.getByTestId("btn-confirm-import-pgn"));
    await advance(0);
    expect(screen.queryByTestId("drill-goal-bar")).not.toBeInTheDocument();
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("4");

    // An ordinary game's result: no goal line, Rematch as before.
    act(() => {
      expect(session.resign("w").success).toBe(true);
    });
    expect(screen.getByTestId("game-result-modal")).toBeInTheDocument();
    expect(
      screen.queryByTestId("game-result-drill-goal")
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("btn-rematch")).toHaveTextContent("Rematch");
    expect(
      screen.queryByTestId("btn-result-next-drill")
    ).not.toBeInTheDocument();
  });

  it("TC-P13S32-11: after a relaunch a drill in progress comes back as an ordinary game against the computer", async () => {
    const first = renderApp();
    await startDrill("philidor");
    await userMove("a6", "a7");
    expect(searches().at(-1)!.request.fen).not.toBe(PHILIDOR_FEN);
    expect(storedState().activeGame?.mode).toBe("human_vs_engine");
    first.unmount();

    renderApp();
    expect(screen.getByTestId("recovery-game-mode")).toHaveTextContent(
      "Computer"
    );
    fireEvent.click(screen.getByTestId("btn-continue-game"));
    await advance(0);
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("1");
    expect(screen.queryByTestId("drill-goal-bar")).not.toBeInTheDocument();
    expect(screen.getByTestId("btn-offer-draw")).toBeInTheDocument();
  });

  it("TC-P13S32-12: after an engine crash the banner offers Restart engine and Exit drill; after Exit drill the game can go on; changing the players ends the drill without credit", async () => {
    const session = createGameSession();
    renderApp({ session });
    await startDrill("kpk-opposition");
    expect(searches()).toHaveLength(1);

    await act(async () => {
      mockBridge.simulateWorkerCrash("engine fell over", true);
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(screen.getByTestId("engine-error-banner")).toBeInTheDocument();
    expect(screen.getByTestId("btn-engine-restart")).toBeInTheDocument();
    expect(screen.getByTestId("btn-engine-exit-drill")).toHaveTextContent(
      "Exit Drill"
    );
    expect(
      screen.queryByTestId("btn-engine-fallback-2p")
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("drill-goal-bar")).toBeInTheDocument();
    expect(storedSolved()).toBeUndefined();

    // Restart engine: the drill carries on and the engine searches again.
    await act(async () => {
      screen.getByTestId("btn-engine-restart").click();
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(screen.queryByTestId("engine-error-banner")).not.toBeInTheDocument();
    expect(searches()).toHaveLength(2);
    expect(searches()[1]!.request.fen).toBe(OPPOSITION_FEN);
    await answerLastSearch("e3d4");
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("1");

    fireEvent.click(screen.getByTestId("btn-drill-try-again"));
    await advance(0);
    expect(currentFen()).toBe(OPPOSITION_FEN);
    expect(searches().at(-1)!.request.fen).toBe(OPPOSITION_FEN);

    // Exit drill from the banner after a second crash. The engine is still
    // in error on its own turn, so the ordinary game's banner stays and
    // offers Restart Engine and Continue as Two Players.
    await act(async () => {
      mockBridge.simulateWorkerCrash("engine fell over again", true);
      await vi.advanceTimersByTimeAsync(0);
    });
    const searchesBeforeExit = searches().length;
    fireEvent.click(screen.getByTestId("btn-engine-exit-drill"));
    expect(screen.queryByTestId("drill-goal-bar")).not.toBeInTheDocument();
    expect(screen.getByTestId("engine-error-banner")).toBeInTheDocument();
    expect(screen.getByTestId("btn-engine-restart")).toBeInTheDocument();
    expect(screen.getByTestId("btn-engine-fallback-2p")).toHaveTextContent(
      "Continue as Two Players"
    );
    expect(
      screen.queryByTestId("btn-engine-exit-drill")
    ).not.toBeInTheDocument();

    // Continue as Two Players: the same game goes on and White's move can
    // be played on the board.
    fireEvent.click(screen.getByTestId("btn-engine-fallback-2p"));
    await advance(0);
    expect(screen.queryByTestId("engine-error-banner")).not.toBeInTheDocument();
    expect(session.getState().mode).toBe("human_vs_human");
    expect(currentFen()).toBe(OPPOSITION_FEN);
    await userMove("e3", "d3");
    expect(screen.getByTestId("move-count-badge")).toHaveTextContent("1");
    expect(session.getState().moveHistory.map((m) => m.san)).toEqual(["Kd3"]);
    expect(session.getState().turn).toBe("b");
    expect(searches()).toHaveLength(searchesBeforeExit);
    expect(storedSolved()).toBeUndefined();

    // If the players are changed to two humans anyway, the drill ends at
    // once and a result earns nothing.
    await startDrill("philidor");
    expect(screen.getByTestId("drill-goal-bar")).toBeInTheDocument();
    const { w, b } = session.getState().players;
    act(() => {
      session.updateGameMode("human_vs_human", {
        w: { ...w, type: "human" },
        b: { ...b, type: "human" },
      });
    });
    expect(screen.queryByTestId("drill-goal-bar")).not.toBeInTheDocument();
    act(() => {
      expect(session.agreeDraw().success).toBe(true);
    });
    expect(screen.getByTestId("game-result-modal")).toBeInTheDocument();
    expect(
      screen.queryByTestId("game-result-drill-goal")
    ).not.toBeInTheDocument();
    expect(storedSolved()).toBeUndefined();
  });

  it("TC-P13S32-13: Resign during the engine's turn resigns the user, not the engine", async () => {
    const session = createGameSession();
    renderApp({ session });
    await startDrill("kpk-opposition");
    // White, the engine, is thinking.
    expect(searches()).toHaveLength(1);
    expect(session.getState().turn).toBe("w");

    fireEvent.click(screen.getByTestId("btn-resign-game"));
    expect(screen.getByTestId("resign-confirm-modal")).toHaveTextContent(
      "Are you sure You (Black) wants to resign?"
    );
    fireEvent.click(screen.getByTestId("btn-confirm-resign"));
    await advance(0);

    expect(session.getState().status).toMatchObject({
      state: "resigned",
      winner: "w",
    });
    expect(screen.getByTestId("resignation-indicator")).toHaveTextContent(
      "You Resigned · Stockfish Wins"
    );
    expect(screen.getByTestId("game-result-drill-goal")).toHaveTextContent(
      "Goal not achieved"
    );
    expect(session.exportPgn()).toMatch(/1-0\s*$/);
    expect(storedSolved()).toBeUndefined();

    // The same in an ordinary game against the computer.
    fireEvent.click(screen.getByTestId("btn-close-result"));
    fireEvent.click(screen.getByTestId("btn-reset-game"));
    fireEvent.click(screen.getByTestId("mode-human-vs-engine"));
    fireEvent.click(screen.getByTestId("btn-submit-new-game"));
    await advance(0);
    const human = session.getState().players.w.type === "human" ? "w" : "b";
    if (human === "w") {
      await userMove("e2", "e4");
    }
    expect(session.getState().turn).not.toBe(human);
    fireEvent.click(screen.getByTestId("btn-resign-game"));
    fireEvent.click(screen.getByTestId("btn-confirm-resign"));
    await advance(0);
    expect(session.getState().status).toMatchObject({
      state: "resigned",
      winner: human === "w" ? "b" : "w",
    });
  });

  it("TC-P13S32-14: the move list of a drill that starts with Black to move puts Black's first move in the Black column", async () => {
    renderApp();
    await startDrill("philidor");
    // The user is Black and moves first: 1... Ra7, then the engine's 2. Kf5.
    expect(searches()).toHaveLength(0);
    await userMove("a6", "a7");
    expect(searches()).toHaveLength(1);
    await answerLastSearch("e5f5");

    const row1 = Array.from(screen.getByTestId("move-row-1").children);
    expect(row1).toHaveLength(3);
    expect(row1[1]).toBe(screen.getByTestId("move-cell-empty-white-1"));
    expect(row1[2]).toBe(screen.getByTestId("move-cell-0"));
    expect(row1[2]).toHaveTextContent("Ra7");
    expect(row1[2]).toHaveAttribute("aria-label", "Move 1, Black, Ra7");

    const row2 = Array.from(screen.getByTestId("move-row-2").children);
    expect(row2[1]).toBe(screen.getByTestId("move-cell-1"));
    expect(row2[1]).toHaveTextContent("Kf5");
    expect(row2[1]).toHaveAttribute("aria-label", "Move 2, White, Kf5");
    expect(row2[2]).toBe(screen.getByTestId("move-cell-empty-2"));

    // Selecting Black's first move shows the position after 1... Ra7.
    fireEvent.click(screen.getByTestId("move-cell-0"));
    expect(screen.getByTestId("move-cell-0")).toHaveAttribute(
      "data-active",
      "true"
    );
  });
});
