import React, { useRef, useState } from "react";
import { useFocusTrap } from "../../hooks/useFocusTrap";
import { ENDGAME_DRILL_GROUPS, type EndgameDrill } from "./endgameDrills";
import { drillGoalLabel, drillSideLabel } from "./endgameTrainer";
import "./EndgameTrainerModal.css";

export interface EndgameTrainerModalProps {
  readonly isOpen: boolean;
  readonly drills: readonly EndgameDrill[];
  /** Ids of the drills already solved. */
  readonly solvedIds: readonly string[];
  readonly onStart: (drill: EndgameDrill) => void;
  readonly onClose: () => void;
}

const EndgameTrainer: React.FC<Omit<EndgameTrainerModalProps, "isOpen">> = ({
  drills,
  solvedIds,
  onStart,
  onClose,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = drills.find((drill) => drill.id === selectedId) ?? null;

  useFocusTrap({
    isOpen: true,
    containerRef,
    initialFocusRef: closeButtonRef,
    onEscape: onClose,
  });

  return (
    <div
      className="modal-overlay"
      data-testid="endgame-trainer-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-dialog endgame-trainer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="endgame-trainer-title"
        ref={containerRef}
        data-testid="endgame-trainer-modal"
      >
        <header className="modal-header">
          <h2 id="endgame-trainer-title" className="modal-title">
            Endgame Training
          </h2>
          <button
            type="button"
            ref={closeButtonRef}
            className="btn-close"
            data-testid="btn-close-endgame-trainer"
            onClick={onClose}
            aria-label="Close endgame training"
          >
            ×
          </button>
        </header>

        <div className="endgame-trainer__body">
          <p className="endgame-trainer__intro">
            Play a classic ending against the engine at full strength. Starting
            a drill replaces the current game.
          </p>

          {ENDGAME_DRILL_GROUPS.map((group) => {
            const groupDrills = drills.filter(
              (drill) => drill.group === group.id
            );
            if (groupDrills.length === 0) return null;
            const headingId = `endgame-group-${group.id}`;
            return (
              <section
                key={group.id}
                className="endgame-trainer__group"
                aria-labelledby={headingId}
                data-testid={`endgame-group-${group.id}`}
              >
                <h3 id={headingId} className="endgame-trainer__group-title">
                  {group.name}
                </h3>
                <ul className="endgame-trainer__list">
                  {groupDrills.map((drill) => {
                    const solved = solvedIds.includes(drill.id);
                    const isSelected = drill.id === selectedId;
                    return (
                      <li key={drill.id}>
                        <button
                          type="button"
                          className={`endgame-trainer__drill${
                            isSelected
                              ? " endgame-trainer__drill--selected"
                              : ""
                          }`}
                          aria-pressed={isSelected}
                          data-testid={`drill-option-${drill.id}`}
                          onClick={() => setSelectedId(drill.id)}
                        >
                          <span className="endgame-trainer__drill-name">
                            {drill.name}
                          </span>
                          <span className="endgame-trainer__drill-meta">
                            {drillGoalLabel(drill)} · {drillSideLabel(drill)}
                          </span>
                          {solved && (
                            <span
                              className="endgame-trainer__solved"
                              data-testid={`drill-solved-${drill.id}`}
                            >
                              ✓ Solved
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}

          <div
            className="endgame-trainer__detail"
            data-testid="endgame-drill-detail"
            aria-live="polite"
          >
            {selected ? (
              <>
                <p className="endgame-trainer__detail-title">
                  {selected.name}: {selected.objective.toLowerCase()}
                </p>
                <p
                  className="endgame-trainer__hint"
                  data-testid="endgame-drill-hint"
                >
                  {selected.hint}
                </p>
                <button
                  type="button"
                  className="btn-control btn-control--accent endgame-trainer__start"
                  data-testid="btn-start-drill"
                  onClick={() => onStart(selected)}
                >
                  Start
                </button>
              </>
            ) : (
              <p className="endgame-trainer__hint">
                Choose a drill to see its goal and a hint.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Endgame training dialog. It mounts only while open, so each opening starts
 * with no drill chosen.
 */
export const EndgameTrainerModal: React.FC<EndgameTrainerModalProps> = ({
  isOpen,
  ...props
}) => (isOpen ? <EndgameTrainer {...props} /> : null);
