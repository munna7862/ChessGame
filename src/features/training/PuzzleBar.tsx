import React from "react";
import {
  difficultyOf,
  PUZZLE_DIFFICULTIES,
  puzzleRunMessage,
  runOutcome,
  themeLabel,
  type PuzzleRun,
} from "../../domain/puzzles";
import "./PuzzleBar.css";

export interface PuzzleBarProps {
  readonly run: PuzzleRun;
  /** "Daily puzzle" or "Puzzle". */
  readonly title: string;
  readonly solverName: "White" | "Black";
  readonly onHint: () => void;
  readonly onShowSolution: () => void;
  readonly onNext: () => void;
  readonly onExit: () => void;
}

/** Shown above the board while a puzzle runs. */
export const PuzzleBar: React.FC<PuzzleBarProps> = ({
  run,
  title,
  solverName,
  onHint,
  onShowSolution,
  onNext,
  onExit,
}) => {
  const isComplete = run.phase === "complete";
  const canHelp = run.phase === "user";
  const outcome = isComplete ? (runOutcome(run) ?? "solved") : "running";
  const difficulty = PUZZLE_DIFFICULTIES.find(
    (entry) => entry.id === difficultyOf(run.puzzle.rating)
  );

  return (
    <section
      className={`puzzle-bar puzzle-bar--${outcome}`}
      aria-label="Puzzle"
      data-testid="puzzle-bar"
      data-phase={run.phase}
    >
      <div className="puzzle-bar__text">
        <span className="puzzle-bar__title" data-testid="puzzle-bar-title">
          {title} ·{" "}
          {/* Lichess ids are case-sensitive: not upper-cased with the title. */}
          <span className="puzzle-bar__id">{run.puzzle.id}</span>
        </span>
        <span
          className="puzzle-bar__message"
          role="status"
          data-testid="puzzle-bar-message"
        >
          {puzzleRunMessage(run, solverName)}
        </span>
        {isComplete && (
          <span
            className="puzzle-bar__details"
            data-testid="puzzle-bar-details"
          >
            Rating {run.puzzle.rating}
            {difficulty ? ` (${difficulty.label})` : ""} ·{" "}
            {run.puzzle.themes.map(themeLabel).join(", ")}
          </span>
        )}
      </div>
      <div className="puzzle-bar__actions">
        {isComplete ? (
          <button
            type="button"
            className="btn-control btn-control--accent puzzle-bar__btn"
            data-testid="btn-puzzle-next"
            onClick={onNext}
          >
            Next puzzle
          </button>
        ) : (
          <>
            <button
              type="button"
              className="btn-control puzzle-bar__btn"
              data-testid="btn-puzzle-hint"
              disabled={!canHelp}
              onClick={onHint}
            >
              Hint
            </button>
            <button
              type="button"
              className="btn-control puzzle-bar__btn"
              data-testid="btn-puzzle-solution"
              disabled={!canHelp}
              onClick={onShowSolution}
            >
              Show solution
            </button>
          </>
        )}
        <button
          type="button"
          className="btn-control puzzle-bar__btn"
          data-testid="btn-puzzle-exit"
          onClick={onExit}
        >
          Exit
        </button>
      </div>
    </section>
  );
};
