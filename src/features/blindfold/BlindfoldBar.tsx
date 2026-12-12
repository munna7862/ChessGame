import React from "react";
import "./Blindfold.css";

export interface BlindfoldBarProps {
  readonly peeking: boolean;
  readonly onPeekChange: (peeking: boolean) => void;
  readonly onTurnOff: () => void;
}

const PEEK_KEYS = new Set([" ", "Enter"]);

/**
 * Shown above the board while blindfold mode is on: says the pieces are
 * hidden, offers a hold-to-peek button and a way to turn the mode off.
 */
export const BlindfoldBar: React.FC<BlindfoldBarProps> = ({
  peeking,
  onPeekChange,
  onTurnOff,
}) => (
  <div
    className="blindfold-bar"
    data-testid="blindfold-bar"
    role="region"
    aria-label="Blindfold mode"
  >
    <span className="blindfold-bar__text" data-testid="blindfold-status">
      {peeking ? "Peeking" : "Blindfold: pieces hidden"}
    </span>
    <div className="blindfold-bar__actions">
      <button
        type="button"
        className="btn-control blindfold-bar__btn"
        data-testid="btn-blindfold-peek"
        aria-pressed={peeking}
        title="Hold to show the pieces"
        onPointerDown={(e) => {
          // Only the primary button (or a touch or pen) peeks.
          if (e.button > 0) return;
          onPeekChange(true);
        }}
        onPointerUp={() => onPeekChange(false)}
        onPointerLeave={() => onPeekChange(false)}
        onPointerCancel={() => onPeekChange(false)}
        onKeyDown={(e) => {
          if (PEEK_KEYS.has(e.key)) {
            e.preventDefault();
            if (!e.repeat) onPeekChange(true);
          }
        }}
        onKeyUp={(e) => {
          if (PEEK_KEYS.has(e.key)) {
            e.preventDefault();
            onPeekChange(false);
          }
        }}
        onBlur={() => onPeekChange(false)}
      >
        Hold to peek
      </button>
      <button
        type="button"
        className="btn-control blindfold-bar__btn"
        data-testid="btn-blindfold-off"
        onClick={onTurnOff}
      >
        Show pieces
      </button>
    </div>
  </div>
);
