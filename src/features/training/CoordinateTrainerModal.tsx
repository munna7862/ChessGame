import React, { useRef, useState } from "react";
import { useOnPhone } from "../../hooks/useOnPhone";
import { useFocusTrap } from "../../hooks/useFocusTrap";
import {
  TRAINER_FILES,
  TRAINER_RANKS,
  boardSquares,
  isLightSquare,
  trainerAccuracy,
} from "./coordinateTrainer";
import {
  useCoordinateTrainer,
  type UseCoordinateTrainerOptions,
} from "./useCoordinateTrainer";
import "./CoordinateTrainerModal.css";

export interface CoordinateTrainerModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  /** Overrides for tests: round length and random source. */
  readonly trainerOptions?: UseCoordinateTrainerOptions | undefined;
}

function formatClock(ms: number): string {
  const seconds = Math.ceil(ms / 1000);
  return `0:${String(seconds).padStart(2, "0")}`;
}

const CoordinateTrainer: React.FC<{
  readonly onClose: () => void;
  readonly trainerOptions?: UseCoordinateTrainerOptions | undefined;
}> = ({ onClose, trainerOptions }) => {
  const isOnPhone = useOnPhone();
  const containerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [orientation, setOrientation] = useState<"w" | "b">("w");
  const [showCoordinates, setShowCoordinates] = useState(false);
  const trainer = useCoordinateTrainer(trainerOptions);
  const running = trainer.phase === "running";

  useFocusTrap({
    isOpen: true,
    containerRef,
    initialFocusRef: closeButtonRef,
    onEscape: onClose,
  });

  const squares = boardSquares(orientation);
  const fileLabels =
    orientation === "w" ? TRAINER_FILES : [...TRAINER_FILES].reverse();
  const rankLabels =
    orientation === "w" ? [...TRAINER_RANKS].reverse() : TRAINER_RANKS;
  const accuracy = trainerAccuracy(trainer.correct, trainer.misses);

  return (
    <div
      className="modal-overlay"
      data-testid="trainer-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-dialog coordinate-trainer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="coordinate-trainer-title"
        ref={containerRef}
        data-testid="coordinate-trainer-modal"
        data-phase={trainer.phase}
      >
        <header className="modal-header">
          <h2 id="coordinate-trainer-title" className="modal-title">
            Coordinate Training
          </h2>
          <button
            type="button"
            ref={closeButtonRef}
            className="btn-close"
            data-testid="btn-close-trainer"
            onClick={onClose}
            aria-label="Close coordinate training"
          >
            ×
          </button>
        </header>

        <div className="coordinate-trainer__body">
          <div className="coordinate-trainer__options">
            <div
              className="settings-segmented"
              role="radiogroup"
              aria-label="Board side"
            >
              {(["w", "b"] as const).map((side) => (
                <button
                  key={side}
                  type="button"
                  role="radio"
                  aria-checked={orientation === side}
                  disabled={running}
                  className={`settings-segmented__btn ${
                    orientation === side
                      ? "settings-segmented__btn--active"
                      : ""
                  }`}
                  data-testid={`trainer-side-${side}`}
                  onClick={() => setOrientation(side)}
                >
                  {side === "w" ? "White" : "Black"}
                </button>
              ))}
            </div>
            <label className="coordinate-trainer__check">
              <input
                type="checkbox"
                checked={showCoordinates}
                disabled={running}
                data-testid="trainer-show-coordinates"
                onChange={(e) => setShowCoordinates(e.target.checked)}
              />
              Show coordinates
            </label>
          </div>

          <div className="coordinate-trainer__status">
            <p
              className="coordinate-trainer__target"
              data-testid="trainer-target"
              aria-live="polite"
            >
              {running && trainer.target
                ? `Find ${trainer.target}`
                : trainer.phase === "finished"
                  ? "Time!"
                  : trainer.phase === "paused"
                    ? "Paused while you were away"
                    : isOnPhone
                      ? "Tap Start, then tap each square named here"
                      : "Click Start, then click each square named here"}
            </p>
            <div className="coordinate-trainer__stats">
              <span data-testid="trainer-clock" aria-label="Time left">
                {formatClock(trainer.remainingMs)}
              </span>
              <span data-testid="trainer-score">{trainer.correct} correct</span>
              <span data-testid="trainer-misses">{trainer.misses} missed</span>
            </div>
          </div>

          <div
            className={`coordinate-trainer__board${
              showCoordinates ? " coordinate-trainer__board--labelled" : ""
            }`}
            data-testid="trainer-board"
            data-orientation={orientation}
          >
            {showCoordinates && (
              <>
                <div className="coordinate-trainer__ranks" aria-hidden="true">
                  {rankLabels.map((rank) => (
                    <span key={rank}>{rank}</span>
                  ))}
                </div>
                <div className="coordinate-trainer__files" aria-hidden="true">
                  {fileLabels.map((file) => (
                    <span key={file}>{file}</span>
                  ))}
                </div>
              </>
            )}
            <div
              className="coordinate-trainer__grid"
              role="group"
              aria-label="Board"
            >
              {squares.map((square) => {
                const feedback =
                  trainer.feedback?.square === square ? trainer.feedback : null;
                return (
                  <button
                    key={square}
                    type="button"
                    className={`coordinate-trainer__square coordinate-trainer__square--${
                      isLightSquare(square) ? "light" : "dark"
                    }${
                      feedback
                        ? ` coordinate-trainer__square--${
                            feedback.correct ? "hit" : "miss"
                          }`
                        : ""
                    }`}
                    data-testid={`trainer-square-${square}`}
                    aria-label={square}
                    disabled={!running}
                    onClick={() => trainer.answer(square)}
                  />
                );
              })}
            </div>
          </div>

          {trainer.phase === "finished" && (
            <p
              className="coordinate-trainer__result"
              data-testid="trainer-result"
              role="status"
            >
              {trainer.correct} correct, {trainer.misses} missed
              {accuracy !== null ? ` (${accuracy}% right)` : ""}. Best so far:{" "}
              {trainer.best}.
            </p>
          )}

          <div className="coordinate-trainer__actions">
            {running ? (
              <button
                type="button"
                className="btn-control"
                data-testid="btn-trainer-stop"
                onClick={trainer.stop}
              >
                Stop
              </button>
            ) : trainer.phase === "paused" ? (
              <button
                type="button"
                className="btn-control btn-control--accent"
                data-testid="btn-trainer-resume"
                onClick={trainer.resume}
              >
                Continue
              </button>
            ) : (
              <button
                type="button"
                className="btn-control btn-control--accent"
                data-testid="btn-trainer-start"
                onClick={trainer.start}
              >
                {trainer.phase === "finished" ? "Play again" : "Start"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Coordinate training dialog. The trainer mounts only while open, so each
 * opening starts a fresh session.
 */
export const CoordinateTrainerModal: React.FC<CoordinateTrainerModalProps> = ({
  isOpen,
  onClose,
  trainerOptions,
}) =>
  isOpen ? (
    <CoordinateTrainer onClose={onClose} trainerOptions={trainerOptions} />
  ) : null;
