import { useCallback, useEffect, useRef, useState } from "react";
import type { Move } from "../../domain/chess/types";
import type { PersistenceService } from "../../domain/persistence/PersistenceService";
import {
  afterAutoMove,
  afterTakeBack,
  judgeUserMove,
  nextLineMove,
  parseUciMove,
  runOutcome,
  showSolution,
  startPuzzleRun,
  takeHint,
  type Puzzle,
  type PuzzleRun,
} from "../../domain/puzzles";
import type { GameSessionController } from "../game/GameSessionController";
import {
  loadPuzzleProgress,
  puzzleResultOf,
  recordPuzzleResult,
  type PuzzleProgress,
} from "./puzzleProgress";

/** The pause before the app plays the other side's move. */
export const PUZZLE_REPLY_DELAY_MS = 500;
/** How long a wrong move stays on the board before it is taken back. */
export const PUZZLE_TAKE_BACK_DELAY_MS = 600;

/** A puzzle and the game it was started in; it lasts as long as that game. */
export interface PuzzleSession {
  readonly run: PuzzleRun;
  readonly sessionId: string;
  readonly isDaily: boolean;
}

export interface UsePuzzleRunnerOptions {
  readonly sessionController: GameSessionController;
  /** The id of the game on the board. */
  readonly sessionId: string;
  readonly persistenceService: PersistenceService | undefined;
  /** Announces a move the app played, for screen readers. */
  readonly announce: (text: string) => void;
}

/**
 * Runs a puzzle on the game session: plays the other side's moves after a
 * short pause, judges the user's moves, takes a wrong move back, and records
 * the puzzle's first result.
 */
export function usePuzzleRunner({
  sessionController,
  sessionId,
  persistenceService,
  announce,
}: UsePuzzleRunnerOptions) {
  const [session, setSession] = useState<PuzzleSession | null>(null);
  const [progress, setProgress] = useState<PuzzleProgress>(() =>
    loadPuzzleProgress(persistenceService)
  );
  const active =
    session !== null && session.sessionId === sessionId ? session : null;
  const run = active?.run ?? null;

  const activeRef = useRef<PuzzleSession | null>(active);
  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  const updateRun = useCallback(
    (from: PuzzleRun, update: (run: PuzzleRun) => PuzzleRun) => {
      setSession((current) =>
        current !== null && current.run === from
          ? { ...current, run: update(current.run) }
          : current
      );
    },
    []
  );

  // A puzzle's first result is recorded as soon as it is decided: failed at
  // the first wrong move, hint or shown solution; solved when a clean run
  // completes. A replay records nothing.
  const applyUserAction = useCallback(
    (from: PuzzleRun, next: PuzzleRun) => {
      updateRun(from, () => next);
      const outcome = runOutcome(next);
      if (outcome !== null && runOutcome(from) === null && !next.isReplay) {
        setProgress(
          recordPuzzleResult(persistenceService, next.puzzle.id, outcome)
        );
      }
    },
    [updateRun, persistenceService]
  );

  // The app's moves and take-backs, each after its pause.
  useEffect(() => {
    if (run === null) return;
    if (run.phase === "opponent" || run.phase === "solution") {
      const uci = nextLineMove(run);
      if (uci === null) return;
      const timer = setTimeout(() => {
        const played = sessionController.makeMove(parseUciMove(uci));
        if (!played.success) {
          setSession(null);
          announce("The puzzle could not go on, so it has ended.");
          return;
        }
        announce(`${played.data.san} played.`);
        updateRun(run, afterAutoMove);
      }, PUZZLE_REPLY_DELAY_MS);
      return () => clearTimeout(timer);
    }
    if (run.phase === "takeBack") {
      const timer = setTimeout(() => {
        sessionController.undo();
        updateRun(run, afterTakeBack);
      }, PUZZLE_TAKE_BACK_DELAY_MS);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [run, sessionController, announce, updateRun]);

  /** Starts a puzzle on the game that has just been set up from its FEN. */
  const begin = useCallback(
    (puzzle: Puzzle, newSessionId: string, isDaily: boolean) => {
      const saved = loadPuzzleProgress(persistenceService);
      setProgress(saved);
      setSession({
        run: startPuzzleRun(puzzle, {
          isReplay: puzzleResultOf(saved, puzzle.id) !== null,
        }),
        sessionId: newSessionId,
        isDaily,
      });
    },
    [persistenceService]
  );

  /** Judges a move the user played on the board. */
  const handleUserMove = useCallback(
    (move: Move) => {
      const current = activeRef.current;
      if (current === null || current.run.phase !== "user") return;
      const uci = move.lan || `${move.from}${move.to}${move.promotion ?? ""}`;
      const judged = judgeUserMove(current.run, uci, Boolean(move.isCheckmate));
      applyUserAction(current.run, judged.run);
    },
    [applyUserAction]
  );

  const hint = useCallback(() => {
    const current = activeRef.current;
    if (current !== null) applyUserAction(current.run, takeHint(current.run));
  }, [applyUserAction]);

  const revealSolution = useCallback(() => {
    const current = activeRef.current;
    if (current !== null) {
      applyUserAction(current.run, showSolution(current.run));
    }
  }, [applyUserAction]);

  const end = useCallback(() => setSession(null), []);

  const reloadProgress = useCallback(() => {
    setProgress(loadPuzzleProgress(persistenceService));
  }, [persistenceService]);

  return {
    /** The running puzzle, or null when none is on the board. */
    active,
    progress,
    begin,
    handleUserMove,
    hint,
    revealSolution,
    end,
    reloadProgress,
  };
}
