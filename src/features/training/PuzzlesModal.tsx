import React, { useRef } from "react";
import { useFocusTrap } from "../../hooks/useFocusTrap";
import {
  PUZZLE_DIFFICULTIES,
  PUZZLE_THEMES,
  dailyPuzzle,
  matchingPuzzles,
  type DifficultyFilter,
  type PracticeFilter,
  type Puzzle,
  type ThemeFilter,
} from "../../domain/puzzles";
import { puzzleResultOf, type PuzzleProgress } from "./puzzleProgress";
import "./PuzzlesModal.css";

export interface PuzzlesModalProps {
  readonly isOpen: boolean;
  /** The bundled puzzles, or null while they load. */
  readonly puzzles: readonly Puzzle[] | null;
  readonly loadFailed: boolean;
  readonly progress: PuzzleProgress;
  /** The date the daily puzzle is picked for. */
  readonly today: Date;
  readonly filter: PracticeFilter;
  readonly onFilterChange: (filter: PracticeFilter) => void;
  readonly onStartDaily: (puzzle: Puzzle) => void;
  readonly onStartPractice: () => void;
  readonly onClose: () => void;
}

const DIFFICULTY_OPTIONS: readonly {
  readonly id: DifficultyFilter;
  readonly label: string;
}[] = [
  { id: "any", label: "Any" },
  ...PUZZLE_DIFFICULTIES.map(({ id, label }) => ({ id, label })),
];

const THEME_OPTIONS: readonly {
  readonly id: ThemeFilter;
  readonly label: string;
}[] = [
  { id: "any", label: "Any" },
  ...PUZZLE_THEMES.map(({ id, label }) => ({ id, label })),
];

function isDifficultyFilter(value: string): value is DifficultyFilter {
  return DIFFICULTY_OPTIONS.some((option) => option.id === value);
}

function isThemeFilter(value: string): value is ThemeFilter {
  return THEME_OPTIONS.some((option) => option.id === value);
}

const PuzzlesDialog: React.FC<Omit<PuzzlesModalProps, "isOpen">> = ({
  puzzles,
  loadFailed,
  progress,
  today,
  filter,
  onFilterChange,
  onStartDaily,
  onStartPractice,
  onClose,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useFocusTrap({
    isOpen: true,
    containerRef,
    initialFocusRef: closeButtonRef,
    onEscape: onClose,
  });

  const daily = puzzles ? dailyPuzzle(puzzles, today) : null;
  const dailyResult = daily ? puzzleResultOf(progress, daily.id) : null;
  const matchCount = puzzles ? matchingPuzzles(puzzles, filter).length : 0;
  const tried = progress.solved.length + progress.failed.length;

  return (
    <div
      className="modal-overlay"
      data-testid="puzzles-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-dialog puzzles-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="puzzles-title"
        ref={containerRef}
        data-testid="puzzles-modal"
      >
        <header className="modal-header">
          <h2 id="puzzles-title" className="modal-title">
            Puzzles
          </h2>
          <button
            type="button"
            ref={closeButtonRef}
            className="btn-close"
            data-testid="btn-close-puzzles"
            onClick={onClose}
            aria-label="Close puzzles"
          >
            ×
          </button>
        </header>

        <div className="puzzles-modal__body">
          <dl className="puzzles-modal__stats" data-testid="puzzle-stats">
            <div>
              <dt>Solved</dt>
              <dd data-testid="puzzle-stat-solved">{progress.solved.length}</dd>
            </div>
            <div>
              <dt>Tried</dt>
              <dd data-testid="puzzle-stat-tried">{tried}</dd>
            </div>
            <div>
              <dt>Streak</dt>
              <dd data-testid="puzzle-stat-streak">{progress.streak}</dd>
            </div>
            <div>
              <dt>Best streak</dt>
              <dd data-testid="puzzle-stat-best">{progress.bestStreak}</dd>
            </div>
          </dl>

          {loadFailed ? (
            <p className="puzzles-modal__note" role="alert">
              The puzzles could not be loaded.
            </p>
          ) : puzzles === null ? (
            <p className="puzzles-modal__note" data-testid="puzzles-loading">
              Loading puzzles…
            </p>
          ) : (
            <>
              <section
                className="puzzles-modal__section"
                aria-labelledby="puzzles-daily-title"
                data-testid="puzzle-daily"
              >
                <h3 id="puzzles-daily-title" className="puzzles-modal__heading">
                  Daily puzzle
                </h3>
                {daily ? (
                  <div className="puzzles-modal__daily">
                    <div className="puzzles-modal__daily-text">
                      <span>
                        {today.toLocaleDateString(undefined, {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                        })}
                      </span>
                      <span
                        className="puzzles-modal__daily-id"
                        data-testid="puzzle-daily-id"
                      >
                        Puzzle {daily.id}
                      </span>
                      {dailyResult && (
                        <span
                          className={`puzzles-modal__mark puzzles-modal__mark--${dailyResult}`}
                          data-testid="puzzle-daily-mark"
                        >
                          {dailyResult === "solved" ? "✓ Solved" : "✗ Failed"}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      className="btn-control btn-control--accent puzzles-modal__start"
                      data-testid="btn-start-daily-puzzle"
                      onClick={() => onStartDaily(daily)}
                    >
                      Play
                    </button>
                  </div>
                ) : (
                  <p className="puzzles-modal__note">No daily puzzle.</p>
                )}
              </section>

              <section
                className="puzzles-modal__section"
                aria-labelledby="puzzles-practice-title"
                data-testid="puzzle-practice"
              >
                <h3
                  id="puzzles-practice-title"
                  className="puzzles-modal__heading"
                >
                  Practice
                </h3>
                <div className="puzzles-modal__filters">
                  <label className="puzzles-modal__field">
                    <span>Difficulty</span>
                    <select
                      data-testid="select-puzzle-difficulty"
                      value={filter.difficulty}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (isDifficultyFilter(value)) {
                          onFilterChange({ ...filter, difficulty: value });
                        }
                      }}
                    >
                      {DIFFICULTY_OPTIONS.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="puzzles-modal__field">
                    <span>Theme</span>
                    <select
                      data-testid="select-puzzle-theme"
                      value={filter.theme}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (isThemeFilter(value)) {
                          onFilterChange({ ...filter, theme: value });
                        }
                      }}
                    >
                      {THEME_OPTIONS.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="puzzles-modal__practice-row">
                  <span
                    className="puzzles-modal__note"
                    data-testid="puzzle-match-count"
                    aria-live="polite"
                  >
                    {matchCount === 0
                      ? "No puzzle matches this choice."
                      : `${matchCount} ${matchCount === 1 ? "puzzle matches" : "puzzles match"}.`}
                  </span>
                  <button
                    type="button"
                    className="btn-control btn-control--accent puzzles-modal__start"
                    data-testid="btn-start-practice-puzzle"
                    disabled={matchCount === 0}
                    onClick={onStartPractice}
                  >
                    Start
                  </button>
                </div>
              </section>
            </>
          )}

          <p className="puzzles-modal__credit">
            Puzzles from the Lichess puzzle database (CC0). Starting a puzzle
            replaces the current game.
          </p>
        </div>
      </div>
    </div>
  );
};

/** Puzzles dialog. It mounts only while open. */
export const PuzzlesModal: React.FC<PuzzlesModalProps> = ({
  isOpen,
  ...props
}) => (isOpen ? <PuzzlesDialog {...props} /> : null);
