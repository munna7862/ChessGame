import React from "react";
import type { EnginePlaybackSpeed } from "./enginePlayback";
import "./EnginePlaybackBar.css";

const SPEED_OPTIONS: ReadonlyArray<{
  readonly speed: EnginePlaybackSpeed;
  readonly label: string;
}> = [
  { speed: "fast", label: "Fast" },
  { speed: "normal", label: "Normal" },
  { speed: "slow", label: "Slow" },
];

export interface EnginePlaybackBarProps {
  readonly paused: boolean;
  readonly isGameOver: boolean;
  readonly speed: EnginePlaybackSpeed;
  readonly onPause: () => void;
  readonly onResume: () => void;
  readonly onSpeedChange: (speed: EnginePlaybackSpeed) => void;
}

/**
 * Controls for watching a Computer vs Computer game: pause or resume the
 * engines (and the clocks), and choose how fast the moves come.
 */
export const EnginePlaybackBar: React.FC<EnginePlaybackBarProps> = ({
  paused,
  isGameOver,
  speed,
  onPause,
  onResume,
  onSpeedChange,
}) => {
  const status = isGameOver ? "Game over" : paused ? "Paused" : "Playing";
  return (
    <section
      className="engine-playback-bar"
      data-testid="engine-playback-bar"
      aria-label="Computer vs Computer playback"
    >
      <div className="engine-playback-bar__row">
        <button
          type="button"
          className="btn-control btn-control--accent engine-playback-bar__toggle"
          data-testid="btn-engine-playback-toggle"
          onClick={paused ? onResume : onPause}
          disabled={isGameOver}
          aria-pressed={paused}
        >
          {paused ? "▶ Resume" : "⏸ Pause"}
        </button>
        <span
          className="engine-playback-bar__status"
          data-testid="engine-playback-status"
          role="status"
          aria-live="polite"
        >
          {status}
        </span>
      </div>
      <div
        className="engine-playback-bar__speeds"
        role="radiogroup"
        aria-label="Move speed"
      >
        {SPEED_OPTIONS.map((option) => (
          <button
            key={option.speed}
            type="button"
            role="radio"
            aria-checked={speed === option.speed}
            className={`btn-control engine-playback-bar__speed ${
              speed === option.speed ? "engine-playback-bar__speed--active" : ""
            }`}
            data-testid={`btn-engine-speed-${option.speed}`}
            onClick={() => onSpeedChange(option.speed)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </section>
  );
};
