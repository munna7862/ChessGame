import React, { useState } from "react";
import {
  ELO_QUICK_PICKS,
  ELO_SCALE_NOTE,
  ELO_UI_MAX,
  ELO_UI_MIN,
  ELO_UI_STEP,
  clampUiElo,
} from "../engine/difficulty";
import "./EngineStrengthControls.css";

export interface EngineStrengthControlsProps {
  /** Prefix for ids and test ids, e.g. "engine", "white", "settings". */
  readonly idPrefix: string;
  readonly kind: "level" | "elo";
  readonly elo: number;
  readonly onKindChange: (kind: "level" | "elo") => void;
  readonly onEloChange: (elo: number) => void;
  /** Fewer words and quick picks, for a half-width column. */
  readonly compact?: boolean | undefined;
  /** The level controls, shown while Level is chosen. */
  readonly children: React.ReactNode;
}

/**
 * Strength choice for a computer opponent: one of the eight levels, or an
 * Elo on Stockfish's scale (P13-S37).
 */
export const EngineStrengthControls: React.FC<EngineStrengthControlsProps> = ({
  idPrefix,
  kind,
  elo,
  onKindChange,
  onEloChange,
  compact = false,
  children,
}) => {
  const [eloText, setEloText] = useState<string>(String(elo));
  const [shownElo, setShownElo] = useState<number>(elo);

  // Keep the field in step when the value changes elsewhere (slider, picks),
  // adjusting state during render rather than in an effect.
  if (shownElo !== elo) {
    setShownElo(elo);
    setEloText(String(elo));
  }

  const handleEloText = (text: string) => {
    setEloText(text);
    const n = Number(text);
    if (text.trim() !== "" && Number.isFinite(n)) {
      if (n >= ELO_UI_MIN && n <= ELO_UI_MAX) {
        onEloChange(clampUiElo(n));
      }
    }
  };

  // A radio group moves with the arrow keys and is one tab stop (WAI-ARIA).
  const handleKindKey = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (
      e.key === "ArrowRight" ||
      e.key === "ArrowDown" ||
      e.key === "ArrowLeft" ||
      e.key === "ArrowUp"
    ) {
      e.preventDefault();
      const next = kind === "level" ? "elo" : "level";
      onKindChange(next);
      const group = e.currentTarget.parentElement;
      const target = group?.querySelector<HTMLButtonElement>(
        `[data-testid="${idPrefix}-strength-${next}"]`
      );
      target?.focus();
    }
  };

  const quickPicks = compact
    ? ELO_QUICK_PICKS.filter((v) => v !== 1400 && v !== 2200)
    : ELO_QUICK_PICKS;

  return (
    <div
      className={`engine-strength${compact ? " engine-strength--compact" : ""}`}
      data-testid={`${idPrefix}-strength`}
    >
      <div
        className="engine-strength__kind"
        role="radiogroup"
        aria-label="Strength"
      >
        {(["level", "elo"] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={kind === k}
            tabIndex={kind === k ? 0 : -1}
            onKeyDown={handleKindKey}
            className={`engine-strength__kind-btn${
              kind === k ? " engine-strength__kind-btn--active" : ""
            }`}
            data-testid={`${idPrefix}-strength-${k}`}
            onClick={() => onKindChange(k)}
          >
            {k === "level" ? "Level" : "Elo"}
          </button>
        ))}
      </div>

      {kind === "level" ? (
        children
      ) : (
        <div className="engine-strength__elo">
          <div className="engine-strength__elo-row">
            <input
              id={`${idPrefix}-elo-range`}
              type="range"
              className="range-slider engine-strength__range"
              min={ELO_UI_MIN}
              max={ELO_UI_MAX}
              step={ELO_UI_STEP}
              value={elo}
              aria-label="Elo rating"
              aria-valuetext={`Elo ${elo}`}
              data-testid={`${idPrefix}-elo-range`}
              onChange={(e) => onEloChange(clampUiElo(Number(e.target.value)))}
            />
            <input
              id={`${idPrefix}-elo-number`}
              type="number"
              className="form-input engine-strength__number"
              min={ELO_UI_MIN}
              max={ELO_UI_MAX}
              step={ELO_UI_STEP}
              value={eloText}
              aria-label="Elo rating, number"
              data-testid={`${idPrefix}-elo-number`}
              onChange={(e) => handleEloText(e.target.value)}
              onBlur={() => setEloText(String(elo))}
            />
          </div>
          <div
            className="engine-strength__picks"
            role="group"
            aria-label="Common Elo ratings"
          >
            {quickPicks.map((v) => (
              <button
                key={v}
                type="button"
                className={`engine-strength__pick${
                  v === elo ? " engine-strength__pick--active" : ""
                }`}
                aria-pressed={v === elo}
                data-testid={`${idPrefix}-elo-pick-${v}`}
                onClick={() => onEloChange(v)}
              >
                {v}
              </button>
            ))}
          </div>
          <p
            className="engine-strength__note"
            data-testid={`${idPrefix}-elo-note`}
          >
            {ELO_SCALE_NOTE}
            {compact ? "" : " For weaker play, choose Level 1 or 2."}
          </p>
        </div>
      )}
    </div>
  );
};
