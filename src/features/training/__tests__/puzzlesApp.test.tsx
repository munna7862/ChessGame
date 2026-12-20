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
import { EVAL_DEBOUNCE_MS } from "../../engine/usePositionEvaluation";
import { DEFAULT_STORAGE_KEY } from "../../../domain/persistence/PersistenceService";
import {
  createDefaultPersistedState,
  type PersistedStateV1,
} from "../../../domain/persistence/schema";
import { createChessAdapter } from "../../../domain/chess/adapters/chessJsAdapter";
import type { Square } from "../../../domain/chess/types";
import { parseUciMove } from "../../../domain/puzzles";
import {
  FIXTURES,
  FIXTURE_B,
  FIXTURE_C,
  FIXTURE_D,
} from "../../../domain/puzzles/__tests__/puzzleFixtures";
import {
  PUZZLE_REPLY_DELAY_MS,
  PUZZLE_TAKE_BACK_DELAY_MS,
} from "../usePuzzleRunner";
import { PUZZLE_PROGRESS_KEY, type PuzzleProgress } from "../puzzleProgress";

/**
 * Phase 13 · Sprint 34: Puzzle Mode in the app, TC-P13S34-07 to -14.
 * Reference: docs/testing/test_cases_catalog_P13_S34.md
 *
 * The app gets fixtures A to D. On 2026-12-19 (day 352 from 2026-01-01) the
 * daily puzzle is the first of the two Medium fixtures by id: B.
 */

type SearchRequest = Extract<EngineWorkerRequest, { type: "SEARCH" }>;

const TODAY = new Date(2026, 11, 19, 12, 0);

function fenAfter(fen: string, moves: readonly string[]): string {
  const game = createChessAdapter(fen);
  for (const move of moves) game.makeMove(parseUciMove(move));
  return game.exportFen();
}

describe("Puzzles in the app (P13-S34)", () => {
  let fakeTime: DeterministicFakeTimeProvider;
  let mockBridge: MockEngineWorkerBridge;
  let engine: EngineServiceImpl;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(TODAY);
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
    cleanup();
    setSharedEngineService(null);
    engine.dispose();
    vi.useRealTimers();
  });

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

  function storedState(): PersistedStateV1 {
    const raw = window.localStorage.getItem(DEFAULT_STORAGE_KEY);
    if (raw === null) throw new Error("nothing stored");
    return JSON.parse(raw) as PersistedStateV1;
  }

  function storedProgress(): unknown {
    return storedState().metadata?.[PUZZLE_PROGRESS_KEY];
  }

  function preload(patch: Partial<PersistedStateV1>): void {
    const base = createDefaultPersistedState();
    window.localStorage.setItem(
      DEFAULT_STORAGE_KEY,
      JSON.stringify({ ...base, ...patch })
    );
  }

  function preloadProgress(progress: PuzzleProgress): void {
    preload({ metadata: { [PUZZLE_PROGRESS_KEY]: progress } });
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

  /** The number of plies played, from the move-count badge ("2 plies"). */
  function moveCount(): string {
    const badge = screen.getByTestId("move-count-badge").textContent ?? "";
    return badge.split(" ")[0] ?? "";
  }

  function message(): string {
    return screen.getByTestId("puzzle-bar-message").textContent ?? "";
  }

  function renderApp() {
    return render(
      <App timeProvider={fakeTime} puzzles={FIXTURES} puzzleRandom={() => 0} />
    );
  }

  async function startDaily(): Promise<void> {
    fireEvent.click(screen.getByTestId("btn-open-puzzles"));
    fireEvent.click(screen.getByTestId("btn-start-daily-puzzle"));
    await advance(0);
  }

  function chooseFilter(difficulty: string, theme: string): void {
    fireEvent.change(screen.getByTestId("select-puzzle-difficulty"), {
      target: { value: difficulty },
    });
    fireEvent.change(screen.getByTestId("select-puzzle-theme"), {
      target: { value: theme },
    });
  }

  async function startPractice(
    difficulty: string,
    theme: string
  ): Promise<void> {
    fireEvent.click(screen.getByTestId("btn-open-puzzles"));
    chooseFilter(difficulty, theme);
    fireEvent.click(screen.getByTestId("btn-start-practice-puzzle"));
    await advance(0);
  }

  async function userMove(from: Square, to: Square): Promise<void> {
    fireEvent.click(screen.getByTestId(`board-square-${from}`));
    fireEvent.click(screen.getByTestId(`board-square-${to}`));
    await advance(0);
  }

  async function reply(): Promise<void> {
    await advance(PUZZLE_REPLY_DELAY_MS);
  }

  /** Plays fixture B's solution from the user's first move. */
  async function solveB(): Promise<void> {
    await userMove("e2", "e8");
    await reply();
    await userMove("e1", "e8");
  }

  it("TC-P13S34-07: the dialog shows saved stats, the daily puzzle and its mark, and the number of matches; Start is disabled with none", async () => {
    preloadProgress({
      solved: ["fixB"],
      failed: ["fixA"],
      streak: 2,
      bestStreak: 3,
    });
    renderApp();

    fireEvent.click(screen.getByTestId("btn-open-puzzles"));
    expect(screen.getByTestId("puzzles-modal")).toBeInTheDocument();
    expect(screen.getByTestId("puzzle-stat-solved")).toHaveTextContent("1");
    expect(screen.getByTestId("puzzle-stat-tried")).toHaveTextContent("2");
    expect(screen.getByTestId("puzzle-stat-streak")).toHaveTextContent("2");
    expect(screen.getByTestId("puzzle-stat-best")).toHaveTextContent("3");
    expect(screen.getByTestId("puzzle-daily-id")).toHaveTextContent(
      "Puzzle fixB"
    );
    expect(screen.getByTestId("puzzle-daily-mark")).toHaveTextContent(
      "✓ Solved"
    );
    expect(screen.getByTestId("puzzle-match-count")).toHaveTextContent(
      "4 puzzles match."
    );

    chooseFilter("hard", "mateIn1");
    expect(screen.getByTestId("puzzle-match-count")).toHaveTextContent(
      "No puzzle matches this choice."
    );
    expect(screen.getByTestId("btn-start-practice-puzzle")).toBeDisabled();

    chooseFilter("medium", "any");
    expect(screen.getByTestId("puzzle-match-count")).toHaveTextContent(
      "2 puzzles match."
    );
    fireEvent.click(screen.getByTestId("btn-start-practice-puzzle"));
    await advance(0);
    expect(screen.queryByTestId("puzzles-modal")).not.toBeInTheDocument();
    // fixB has a result, so the unplayed Medium puzzle comes first.
    expect(screen.getByTestId("puzzle-bar-title")).toHaveTextContent(
      "Puzzle · fixD"
    );

    await startDaily();
    expect(screen.queryByTestId("puzzles-modal")).not.toBeInTheDocument();
    expect(screen.getByTestId("puzzle-bar-title")).toHaveTextContent(
      "Daily puzzle · fixB"
    );
  });

  it("TC-P13S34-08: a puzzle after a 5+3 game: its position facing the user, untimed, the reply first, and no engine help, Undo, draw offers, Resign, review or exploring", async () => {
    withEngineHelpOn();
    renderApp();

    fireEvent.click(screen.getByTestId("btn-reset-game"));
    fireEvent.click(screen.getByTestId("preset-5---3--blitz-"));
    fireEvent.click(screen.getByTestId("btn-submit-new-game"));
    expect(screen.getByTestId("clock-time-w")).toHaveTextContent("5:00");
    expect(screen.getByTestId("evaluation-bar")).toBeInTheDocument();
    await advance(EVAL_DEBOUNCE_MS * 2);
    const before = searches().length;

    await startDaily();
    expect(currentFen()).toBe(FIXTURE_B.fen);
    expect(screen.getByTestId("chess-board")).toHaveAttribute(
      "data-orientation",
      "w"
    );
    expect(screen.getByTestId("clock-time-w")).toHaveTextContent("∞");
    expect(screen.getByTestId("clock-time-b")).toHaveTextContent("∞");
    expect(message()).toBe("Find the best move for White");
    expect(screen.getByTestId("btn-puzzle-hint")).toBeDisabled();
    expect(screen.getByTestId("btn-puzzle-solution")).toBeDisabled();

    // No move before the reply.
    await userMove("e2", "e8");
    expect(moveCount()).toBe("0");
    await advance(PUZZLE_REPLY_DELAY_MS - 1);
    expect(moveCount()).toBe("0");
    await advance(1);
    expect(moveCount()).toBe("1");
    expect(currentFen()).toBe(fenAfter(FIXTURE_B.fen, ["b7b6"]));
    expect(screen.getByTestId("btn-puzzle-hint")).toBeEnabled();

    expect(screen.queryByTestId("evaluation-bar")).not.toBeInTheDocument();
    expect(screen.queryByTestId("engine-lines-panel")).not.toBeInTheDocument();
    await advance(EVAL_DEBOUNCE_MS * 4);
    expect(searches()).toHaveLength(before);

    expect(screen.queryByTestId("btn-undo-move")).not.toBeInTheDocument();
    expect(screen.queryByTestId("btn-offer-draw")).not.toBeInTheDocument();
    expect(screen.queryByTestId("btn-resign-game")).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: "z", ctrlKey: true });
    await advance(0);
    expect(moveCount()).toBe("1");
    expect(screen.queryByTestId("game-analysis-panel")).not.toBeInTheDocument();

    await userMove("e2", "e8");
    await reply();
    expect(moveCount()).toBe("3");
    fireEvent.click(screen.getByTestId("move-cell-0"));
    expect(screen.getByTestId("history-review-banner")).toBeInTheDocument();
    expect(
      screen.queryByTestId("btn-explore-side-line")
    ).not.toBeInTheDocument();
    expect(screen.queryByTestId("game-analysis-panel")).not.toBeInTheDocument();
  });

  it("TC-P13S34-09: solving fixture B: the replies come after a pause, the bar says Solved! with the rating and themes, no result dialog, and the result is saved", async () => {
    renderApp();
    await startPractice("medium", "backRankMate");
    expect(screen.getByTestId("puzzle-bar-title")).toHaveTextContent(
      "Puzzle · fixB"
    );
    await reply();

    await userMove("e2", "e8");
    expect(message()).toBe("Correct, keep going");
    expect(moveCount()).toBe("2");
    await userMove("a8", "e8");
    expect(moveCount()).toBe("2");
    await reply();
    expect(moveCount()).toBe("3");
    await userMove("e1", "e8");

    expect(message()).toBe("Solved!");
    expect(screen.getByTestId("puzzle-bar-details")).toHaveTextContent(
      "Rating 1500 (Medium) · Mate in 2, Back-rank mate"
    );
    expect(screen.getByTestId("checkmate-indicator")).toBeInTheDocument();
    expect(screen.queryByTestId("game-result-modal")).not.toBeInTheDocument();
    expect(screen.queryByTestId("btn-puzzle-hint")).not.toBeInTheDocument();
    expect(screen.getByTestId("btn-puzzle-next")).toBeInTheDocument();
    expect(storedProgress()).toEqual({
      solved: ["fixB"],
      failed: [],
      streak: 1,
      bestStreak: 1,
    });

    fireEvent.click(screen.getByTestId("btn-open-puzzles"));
    expect(screen.getByTestId("puzzle-stat-solved")).toHaveTextContent("1");
    expect(screen.getByTestId("puzzle-stat-streak")).toHaveTextContent("1");
    expect(screen.getByTestId("puzzle-daily-mark")).toHaveTextContent(
      "✓ Solved"
    );
  });

  it("TC-P13S34-10: a wrong move is shown, recorded as failed at once and taken back; a wrong move that stalemates is taken back too", async () => {
    preloadProgress({ solved: ["old"], failed: [], streak: 3, bestStreak: 3 });
    renderApp();
    await startDaily();
    await reply();

    await userMove("e2", "e7");
    expect(message()).toBe("Not the move. Try again.");
    expect(moveCount()).toBe("2");
    await userMove("g8", "h8");
    expect(moveCount()).toBe("2");
    expect(storedProgress()).toEqual({
      solved: ["old"],
      failed: ["fixB"],
      streak: 0,
      bestStreak: 3,
    });
    await advance(PUZZLE_TAKE_BACK_DELAY_MS - 1);
    expect(moveCount()).toBe("2");
    await advance(1);
    expect(moveCount()).toBe("1");
    expect(currentFen()).toBe(fenAfter(FIXTURE_B.fen, ["b7b6"]));
    expect(message()).toBe("Not the move. Try again.");

    await solveB();
    expect(message()).toBe("Completed with help");
    expect(storedProgress()).toMatchObject({ failed: ["fixB"], streak: 0 });

    await startPractice("medium", "mateIn1");
    expect(screen.getByTestId("puzzle-bar-title")).toHaveTextContent(
      "Puzzle · fixD"
    );
    await reply();
    await userMove("e1", "e6");
    expect(screen.getByTestId("draw-indicator")).toBeInTheDocument();
    expect(screen.queryByTestId("game-result-modal")).not.toBeInTheDocument();
    await advance(PUZZLE_TAKE_BACK_DELAY_MS);
    expect(screen.queryByTestId("draw-indicator")).not.toBeInTheDocument();
    expect(moveCount()).toBe("1");
    await userMove("e1", "e8");
    expect(screen.getByTestId("checkmate-indicator")).toBeInTheDocument();
    expect(message()).toBe("Completed with help");
    expect(screen.queryByTestId("game-result-modal")).not.toBeInTheDocument();
  });

  it("TC-P13S34-11: Hint highlights the piece to move and counts as failed; Show solution plays the rest of the line", async () => {
    renderApp();
    await startDaily();
    await reply();

    fireEvent.click(screen.getByTestId("btn-puzzle-hint"));
    expect(screen.getByTestId("annotation-highlight-e2")).toBeInTheDocument();
    expect(storedProgress()).toMatchObject({ failed: ["fixB"] });
    expect(message()).toBe("Find the best move for White");
    await userMove("e2", "e8");
    expect(
      screen.queryByTestId("annotation-highlight-e2")
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("btn-puzzle-hint")).toBeDisabled();
    expect(screen.getByTestId("btn-puzzle-solution")).toBeDisabled();
    await reply();
    await userMove("e1", "e8");
    expect(message()).toBe("Completed with help");

    await startPractice("easy", "any");
    expect(screen.getByTestId("puzzle-bar-title")).toHaveTextContent(
      "Puzzle · fixA"
    );
    await reply();
    fireEvent.click(screen.getByTestId("btn-puzzle-solution"));
    expect(message()).toBe("Showing the solution");
    expect(screen.getByTestId("btn-puzzle-hint")).toBeDisabled();
    expect(storedProgress()).toMatchObject({ failed: ["fixB", "fixA"] });
    await reply();
    expect(moveCount()).toBe("2");
    expect(screen.getByTestId("checkmate-indicator")).toBeInTheDocument();
    expect(message()).toBe("Solution shown");
  });

  it("TC-P13S34-11b: Show solution closes a promotion the user had begun choosing, so it cannot be played out of turn", async () => {
    renderApp();
    await startPractice("hard", "any");
    await reply();
    await userMove("e7", "e8");
    expect(screen.getByTestId("promotion-choice-q")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("btn-puzzle-solution"));
    expect(screen.queryByTestId("promotion-choice-q")).not.toBeInTheDocument();
    await reply();
    expect(message()).toBe("Solution shown");
    expect(moveCount()).toBe("2");
    expect(currentFen()).toBe(fenAfter(FIXTURE_C.fen, FIXTURE_C.moves));
  });

  it("TC-P13S34-11c: a puzzle whose line is not legal is not started", async () => {
    const broken = { ...FIXTURE_B, id: "broken", moves: ["b7b5", "a8a1"] };
    render(
      <App timeProvider={fakeTime} puzzles={[broken]} puzzleRandom={() => 0} />
    );
    await startPractice("any", "any");
    expect(screen.queryByTestId("puzzle-bar")).not.toBeInTheDocument();
    expect(moveCount()).toBe("0");
    expect(currentFen()).not.toBe(broken.fen);
  });

  it("TC-P13S34-12: fixture A: the other mate Rd8# solves it", async () => {
    renderApp();
    await startPractice("easy", "mateIn1");
    await reply();
    await userMove("d1", "d8");
    expect(message()).toBe("Solved!");
    expect(storedProgress()).toMatchObject({ solved: ["fixA"], streak: 1 });
  });

  it("TC-P13S34-13a: after a line ends without mate the board is locked; Restart replays it without counting; Next puzzle uses the last filters", async () => {
    renderApp();
    await startPractice("hard", "any");
    expect(screen.getByTestId("puzzle-bar-title")).toHaveTextContent(
      "Puzzle · fixC"
    );
    await reply();
    await userMove("e7", "e8");
    fireEvent.click(screen.getByTestId("promotion-choice-q"));
    await advance(0);
    expect(message()).toBe("Solved!");
    expect(moveCount()).toBe("2");
    await userMove("h8", "h7");
    expect(moveCount()).toBe("2");
    expect(storedProgress()).toEqual({
      solved: ["fixC"],
      failed: [],
      streak: 1,
      bestStreak: 1,
    });

    fireEvent.click(screen.getByTestId("btn-restart-game"));
    fireEvent.click(screen.getByTestId("btn-confirm-restart"));
    await advance(0);
    expect(moveCount()).toBe("0");
    expect(currentFen()).toBe(FIXTURE_C.fen);
    await reply();
    await userMove("e7", "e8");
    fireEvent.click(screen.getByTestId("promotion-choice-q"));
    await advance(0);
    expect(message()).toBe("Solved! (replay, not counted)");
    expect(storedProgress()).toEqual({
      solved: ["fixC"],
      failed: [],
      streak: 1,
      bestStreak: 1,
    });

    fireEvent.click(screen.getByTestId("btn-open-puzzles"));
    chooseFilter("medium", "any");
    fireEvent.click(screen.getByTestId("btn-close-puzzles"));
    fireEvent.click(screen.getByTestId("btn-puzzle-next"));
    await advance(0);
    expect(screen.getByTestId("puzzle-bar-title")).toHaveTextContent(
      "Puzzle · fixB"
    );
    expect(currentFen()).toBe(FIXTURE_B.fen);
  });

  it("TC-P13S34-13b: Exit after a checkmate opens no result dialog and brings the tools back; Exit mid-puzzle leaves a game for two", async () => {
    withEngineHelpOn();
    renderApp();
    await startDaily();
    await reply();
    await solveB();
    expect(message()).toBe("Solved!");

    fireEvent.click(screen.getByTestId("btn-puzzle-exit"));
    await advance(0);
    expect(screen.queryByTestId("puzzle-bar")).not.toBeInTheDocument();
    expect(screen.queryByTestId("game-result-modal")).not.toBeInTheDocument();
    expect(screen.getByTestId("evaluation-bar")).toBeInTheDocument();
    expect(screen.getByTestId("engine-lines-panel")).toBeInTheDocument();
    expect(screen.getByTestId("btn-undo-move")).toBeInTheDocument();
    expect(screen.getByTestId("game-analysis-panel")).toBeInTheDocument();

    await startPractice("hard", "any");
    await reply();
    fireEvent.click(screen.getByTestId("btn-puzzle-exit"));
    await advance(0);
    expect(screen.queryByTestId("puzzle-bar")).not.toBeInTheDocument();
    expect(screen.getByTestId("btn-offer-draw")).toBeInTheDocument();
    await userMove("a1", "b1");
    expect(moveCount()).toBe("2");
    await userMove("g2", "g3");
    expect(moveCount()).toBe("3");
    fireEvent.keyDown(window, { key: "z", ctrlKey: true });
    await advance(0);
    expect(moveCount()).toBe("2");
  });

  it("TC-P13S34-13c: New Game, a loaded FEN, an imported PGN and an endgame drill end the puzzle; a puzzle ends a drill", async () => {
    renderApp();
    await startDaily();
    fireEvent.click(screen.getByTestId("btn-reset-game"));
    fireEvent.click(screen.getByTestId("btn-submit-new-game"));
    await advance(0);
    expect(screen.queryByTestId("puzzle-bar")).not.toBeInTheDocument();
    await advance(PUZZLE_REPLY_DELAY_MS);
    expect(moveCount()).toBe("0");

    await startDaily();
    fireEvent.click(screen.getByTestId("btn-fen-workflow"));
    fireEvent.change(screen.getByTestId("fen-input-textarea"), {
      target: { value: FIXTURE_D.fen },
    });
    fireEvent.click(screen.getByTestId("btn-load-fen"));
    await advance(0);
    expect(screen.queryByTestId("puzzle-bar")).not.toBeInTheDocument();
    await advance(PUZZLE_REPLY_DELAY_MS);
    expect(moveCount()).toBe("0");

    await startDaily();
    fireEvent.click(screen.getByTestId("btn-import-pgn"));
    fireEvent.change(screen.getByTestId("pgn-import-textarea"), {
      target: { value: "1. e4 e5 2. Nf3 Nc6 *" },
    });
    fireEvent.click(screen.getByTestId("btn-confirm-import-pgn"));
    await advance(0);
    expect(screen.queryByTestId("puzzle-bar")).not.toBeInTheDocument();
    await advance(PUZZLE_REPLY_DELAY_MS);
    expect(moveCount()).toBe("4");

    await startDaily();
    fireEvent.click(screen.getByTestId("btn-open-endgame-training"));
    fireEvent.click(screen.getByTestId("drill-option-philidor"));
    fireEvent.click(screen.getByTestId("btn-start-drill"));
    await advance(0);
    expect(screen.queryByTestId("puzzle-bar")).not.toBeInTheDocument();
    expect(screen.getByTestId("drill-goal-bar")).toBeInTheDocument();

    await startDaily();
    expect(screen.queryByTestId("drill-goal-bar")).not.toBeInTheDocument();
    expect(screen.getByTestId("puzzle-bar")).toBeInTheDocument();
  });

  it("TC-P13S34-14: after a relaunch a puzzle in progress comes back as an ordinary game, and the stats stay", async () => {
    const first = renderApp();
    await startDaily();
    await reply();
    fireEvent.click(screen.getByTestId("btn-puzzle-hint"));
    expect(storedState().activeGame?.mode).toBe("human_vs_human");
    first.unmount();

    renderApp();
    fireEvent.click(screen.getByTestId("btn-continue-game"));
    await advance(0);
    expect(moveCount()).toBe("1");
    expect(screen.queryByTestId("puzzle-bar")).not.toBeInTheDocument();
    expect(screen.getByTestId("btn-undo-move")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("btn-open-puzzles"));
    expect(screen.getByTestId("puzzle-stat-tried")).toHaveTextContent("1");
    expect(screen.getByTestId("puzzle-daily-mark")).toHaveTextContent(
      "✗ Failed"
    );
  });
});
