import React, { useMemo, useRef, useState } from "react";
import { useFocusTrap } from "../../hooks/useFocusTrap";
import {
  DEFAULT_LIBRARY_FILTERS,
  filterLibrary,
  type LibraryEntry,
  type LibraryFilters,
  type LibraryOutcomeFilter,
  type LibrarySort,
  type LibraryTermination,
} from "../../domain/library";
import type { LibraryState } from "./useGameLibrary";
import { resultLabel } from "./libraryLabels";
import "./LibraryModal.css";

export interface LibraryModalProps {
  readonly isOpen: boolean;
  readonly state: LibraryState;
  readonly onClose: () => void;
  readonly onOpenGame: (entry: LibraryEntry) => void;
  readonly onStar: (entry: LibraryEntry, starred: boolean) => void;
  readonly onDelete: (entry: LibraryEntry) => void;
  readonly onExportGame: (entry: LibraryEntry) => void;
  readonly onExportShown: (entries: readonly LibraryEntry[]) => void;
  /** A damaged library: export its stored text as it is. */
  readonly onExportRaw: (raw: string) => void;
  /** A damaged library: replace it with an empty one (the user agreed). */
  readonly onStartNew: () => void;
}

const TERMINATION_LABELS: Readonly<Record<LibraryTermination, string>> = {
  checkmate: "Checkmate",
  stalemate: "Stalemate",
  draw_fifty_moves: "50-move rule",
  draw_threefold_repetition: "Repetition",
  draw_insufficient_material: "Insufficient material",
  draw_agreement: "Draw agreed",
  resigned: "Resignation",
  timeout: "Time",
};

const MODE_LABELS = {
  human_vs_human: "Two players",
  human_vs_engine: "vs Computer",
  engine_vs_engine: "Computer vs Computer",
} as const;

const OUTCOME_OPTIONS: readonly {
  readonly id: LibraryOutcomeFilter;
  readonly label: string;
}[] = [
  { id: "all", label: "Any result" },
  { id: "won", label: "Won (vs Computer)" },
  { id: "lost", label: "Lost (vs Computer)" },
  { id: "drawn", label: "Drawn" },
  { id: "white", label: "White won" },
  { id: "black", label: "Black won" },
];

const SORT_OPTIONS: readonly {
  readonly id: LibrarySort;
  readonly label: string;
}[] = [
  { id: "newest", label: "Newest first" },
  { id: "oldest", label: "Oldest first" },
  { id: "longest", label: "Longest first" },
  { id: "shortest", label: "Shortest first" },
];

function isOutcome(value: string): value is LibraryOutcomeFilter {
  return OUTCOME_OPTIONS.some((o) => o.id === value);
}
function isSort(value: string): value is LibrarySort {
  return SORT_OPTIONS.some((o) => o.id === value);
}
function isModeFilter(value: string): value is LibraryFilters["mode"] {
  return value === "all" || value in MODE_LABELS;
}

function playerLabel(entry: LibraryEntry, color: "w" | "b"): string {
  const p = entry.players[color];
  if (p.type !== "engine") return p.name;
  if (p.elo !== undefined) return `${p.name} (Elo ${p.elo})`;
  if (p.difficulty !== undefined) return `${p.name} (Level ${p.difficulty})`;
  return p.name;
}

function formatDate(time: number): string {
  return new Date(time).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function gamesWord(n: number): string {
  return `${n} ${n === 1 ? "game" : "games"}`;
}

/**
 * Rows drawn when the list opens: about a dialog's height. A full library
 * (500 games) drawn at once takes a quarter of a second to open, and 50 rows
 * came too close to the plan's 100 ms in CI (P13-S39, CHK-40-01).
 */
export const LIBRARY_ROW_PAGE = 25;
/** Rows each "Show more" adds. */
export const LIBRARY_ROW_MORE = 100;

const LibraryDialog: React.FC<Omit<LibraryModalProps, "isOpen">> = ({
  state,
  onClose,
  onOpenGame,
  onStar,
  onDelete,
  onExportGame,
  onExportShown,
  onExportRaw,
  onStartNew,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [filters, setFilters] = useState<LibraryFilters>(
    DEFAULT_LIBRARY_FILTERS
  );
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [confirmStartNew, setConfirmStartNew] = useState(false);

  useFocusTrap({
    isOpen: true,
    containerRef,
    initialFocusRef: closeButtonRef,
    onEscape: onClose,
  });

  const entries = useMemo(
    () => (state.status === "ok" ? state.library.entries : []),
    [state]
  );
  const shown = useMemo(
    () => filterLibrary(entries, filters),
    [entries, filters]
  );
  // New filters start the list from its first page again (adjusting state
  // during render); a star or a delete keeps the rows already shown.
  const [rowLimit, setRowLimit] = useState(LIBRARY_ROW_PAGE);
  const [rowLimitFilters, setRowLimitFilters] = useState(filters);
  if (rowLimitFilters !== filters) {
    setRowLimitFilters(filters);
    setRowLimit(LIBRARY_ROW_PAGE);
  }
  const drawn = shown.length > rowLimit ? shown.slice(0, rowLimit) : shown;
  const notDrawn = shown.length - drawn.length;
  const update = (patch: Partial<LibraryFilters>) =>
    setFilters((prev) => ({ ...prev, ...patch }));

  return (
    <div
      className="modal-overlay"
      data-testid="library-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-dialog library-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="library-title"
        ref={containerRef}
        data-testid="library-modal"
      >
        <header className="modal-header">
          <h2 id="library-title" className="modal-title">
            Game Library
          </h2>
          <button
            type="button"
            ref={closeButtonRef}
            className="btn-close"
            data-testid="btn-close-library"
            onClick={onClose}
            aria-label="Close the game library"
          >
            ×
          </button>
        </header>

        <div className="library-modal__body">
          {state.status === "damaged" && (
            <div
              className="library-modal__damaged"
              data-testid="library-damaged"
            >
              <p>
                The saved library could not be read, so it is not used and has
                not been changed. You can export what is stored before starting
                a new library.
              </p>
              <div className="library-modal__row">
                <button
                  type="button"
                  className="btn-control"
                  data-testid="btn-library-export-raw"
                  onClick={() => onExportRaw(state.raw)}
                >
                  Export the stored text
                </button>
                {confirmStartNew ? (
                  <>
                    <span>This replaces the stored library.</span>
                    <button
                      type="button"
                      className="btn-control btn-control--danger"
                      data-testid="btn-library-confirm-start-new"
                      onClick={onStartNew}
                    >
                      Replace it
                    </button>
                    <button
                      type="button"
                      className="btn-control"
                      onClick={() => setConfirmStartNew(false)}
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="btn-control"
                    data-testid="btn-library-start-new"
                    onClick={() => setConfirmStartNew(true)}
                  >
                    Start a new library
                  </button>
                )}
              </div>
            </div>
          )}

          {state.status === "unavailable" && (
            <p
              className="library-modal__note"
              data-testid="library-unavailable"
            >
              The library cannot be read on this computer.
            </p>
          )}

          {state.status === "ok" && (
            <>
              <div
                className="library-modal__filters"
                role="group"
                aria-label="Filter games"
              >
                <label className="library-modal__field">
                  <span>Result</span>
                  <select
                    data-testid="library-filter-outcome"
                    value={filters.outcome}
                    onChange={(e) => {
                      if (isOutcome(e.target.value)) {
                        update({ outcome: e.target.value });
                      }
                    }}
                  >
                    {OUTCOME_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="library-modal__field">
                  <span>Mode</span>
                  <select
                    data-testid="library-filter-mode"
                    value={filters.mode}
                    onChange={(e) => {
                      if (isModeFilter(e.target.value)) {
                        update({ mode: e.target.value });
                      }
                    }}
                  >
                    <option value="all">Any mode</option>
                    {(
                      Object.keys(MODE_LABELS) as (keyof typeof MODE_LABELS)[]
                    ).map((m) => (
                      <option key={m} value={m}>
                        {MODE_LABELS[m]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="library-modal__field">
                  <span>Player</span>
                  <input
                    type="text"
                    data-testid="library-filter-opponent"
                    value={filters.opponent}
                    placeholder="Name contains"
                    onChange={(e) => update({ opponent: e.target.value })}
                  />
                </label>
                <label className="library-modal__field">
                  <span>Opening</span>
                  <input
                    type="text"
                    data-testid="library-filter-opening"
                    value={filters.opening}
                    placeholder="ECO or name"
                    onChange={(e) => update({ opening: e.target.value })}
                  />
                </label>
                <label className="library-modal__field">
                  <span>From</span>
                  <input
                    type="date"
                    data-testid="library-filter-from"
                    value={filters.from}
                    onChange={(e) => update({ from: e.target.value })}
                  />
                </label>
                <label className="library-modal__field">
                  <span>To</span>
                  <input
                    type="date"
                    data-testid="library-filter-to"
                    value={filters.to}
                    onChange={(e) => update({ to: e.target.value })}
                  />
                </label>
                <label className="library-modal__field">
                  <span>Sort</span>
                  <select
                    data-testid="library-sort"
                    value={filters.sort}
                    onChange={(e) => {
                      if (isSort(e.target.value)) {
                        update({ sort: e.target.value });
                      }
                    }}
                  >
                    {SORT_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <p
                className="library-modal__count"
                data-testid="library-count"
                aria-live="polite"
              >
                {entries.length === shown.length
                  ? gamesWord(entries.length)
                  : `${gamesWord(entries.length)}, ${shown.length} shown`}
              </p>

              {entries.length === 0 ? (
                <p className="library-modal__note" data-testid="library-empty">
                  No games yet. Each game you finish is saved here, to reopen,
                  review and export later. You can turn this off in Settings ›
                  Gameplay.
                </p>
              ) : (
                <div className="library-modal__table-wrap">
                  <table
                    className="library-modal__table"
                    data-testid="library-table"
                  >
                    <thead>
                      <tr>
                        <th scope="col">
                          <span className="sr-only">Starred</span>
                        </th>
                        <th scope="col">Date</th>
                        <th scope="col">White</th>
                        <th scope="col">Black</th>
                        <th scope="col">Result</th>
                        <th scope="col">Ending</th>
                        <th scope="col">Moves</th>
                        <th scope="col">Opening</th>
                        <th scope="col">Mode</th>
                        <th scope="col" className="library-modal__actions">
                          <span className="sr-only">Actions</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {drawn.map((entry) => (
                        <tr
                          key={entry.id}
                          data-testid={`library-row-${entry.id}`}
                        >
                          <td>
                            <button
                              type="button"
                              className={`library-modal__star${
                                entry.starred ? " library-modal__star--on" : ""
                              }`}
                              aria-pressed={entry.starred}
                              aria-label="Star this game"
                              data-testid={`library-star-${entry.id}`}
                              onClick={() => onStar(entry, !entry.starred)}
                            >
                              {entry.starred ? "★" : "☆"}
                            </button>
                          </td>
                          <td>{formatDate(entry.endedAt)}</td>
                          <td>{playerLabel(entry, "w")}</td>
                          <td>{playerLabel(entry, "b")}</td>
                          <td data-testid={`library-result-${entry.id}`}>
                            {resultLabel(entry)}
                          </td>
                          <td>{TERMINATION_LABELS[entry.termination]}</td>
                          <td>{Math.ceil(entry.plies / 2)}</td>
                          <td title={entry.opening}>
                            {entry.eco
                              ? `${entry.eco}${entry.opening ? ` ${entry.opening}` : ""}`
                              : "—"}
                          </td>
                          <td>{MODE_LABELS[entry.mode]}</td>
                          <td className="library-modal__actions">
                            <div className="library-modal__actions-row">
                              {pendingDelete === entry.id ? (
                                <>
                                  <button
                                    type="button"
                                    className="btn-control btn-control--danger"
                                    data-testid={`library-confirm-delete-${entry.id}`}
                                    onClick={() => {
                                      setPendingDelete(null);
                                      onDelete(entry);
                                    }}
                                  >
                                    Delete
                                  </button>
                                  <button
                                    type="button"
                                    className="btn-control"
                                    onClick={() => setPendingDelete(null)}
                                  >
                                    Keep
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    className="btn-control btn-control--accent"
                                    data-testid={`library-open-${entry.id}`}
                                    onClick={() => onOpenGame(entry)}
                                  >
                                    Open
                                  </button>
                                  <button
                                    type="button"
                                    className="btn-control"
                                    data-testid={`library-export-${entry.id}`}
                                    onClick={() => onExportGame(entry)}
                                  >
                                    PGN
                                  </button>
                                  <button
                                    type="button"
                                    className="btn-control"
                                    data-testid={`library-delete-${entry.id}`}
                                    aria-label="Delete this game"
                                    onClick={() => setPendingDelete(entry.id)}
                                  >
                                    Delete
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {notDrawn > 0 && (
                    <button
                      type="button"
                      className="btn-control library-modal__more"
                      data-testid="btn-library-show-more"
                      onClick={() =>
                        setRowLimit((limit) => limit + LIBRARY_ROW_MORE)
                      }
                    >
                      {`Show more games (${notDrawn} left)`}
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {state.status === "ok" && (
          <footer className="modal-footer library-modal__footer">
            <button
              type="button"
              className="btn-control"
              data-testid="btn-library-export-shown"
              disabled={shown.length === 0}
              title={`All ${gamesWord(shown.length)} that match the filters, in one PGN file, including any not drawn yet`}
              onClick={() => onExportShown(shown)}
            >
              Export shown as PGN
            </button>
            <button
              type="button"
              className="btn-control btn-control--accent"
              onClick={onClose}
            >
              Done
            </button>
          </footer>
        )}
      </div>
    </div>
  );
};

/** The game library dialog (P13-S39). */
export const LibraryModal: React.FC<LibraryModalProps> = ({
  isOpen,
  ...props
}) => (isOpen ? <LibraryDialog {...props} /> : null);

export default LibraryModal;
