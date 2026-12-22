import React, { useId, useState } from "react";
import { useOnPhone } from "../../hooks/useOnPhone";
import type { MoveExplanation } from "../../domain/chess/moveExplanation";
import { LightbulbIcon } from "../../components/icons/AppIcons";
import "./HintCard.css";

export interface HintCardProps {
  readonly explanation: MoveExplanation;
  /** Explain hints: the card's tooltip and accessible description. */
  readonly explain: boolean;
  /** Hides the hint (the card's close button). */
  readonly onDismiss: () => void;
}

/**
 * The engine's hint for the live position (P13-S38): the move, the
 * evaluation after it and, with Explain hints on, a tooltip of checked facts
 * that opens on hover or focus and closes on Escape.
 */
export const HintCard: React.FC<HintCardProps> = ({
  explanation,
  explain,
  onDismiss,
}) => {
  const isOnPhone = useOnPhone();
  const tooltipId = useId();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [escaped, setEscaped] = useState(false);
  const hasTooltip = explain && explanation.sentences.length > 0;
  const tooltipOpen = hasTooltip && (hovered || focused) && !escaped;

  return (
    <section
      className="hint-card"
      data-testid="hint-card"
      aria-label={`Hint: ${explanation.spoken}`}
    >
      <div
        className="hint-card__body"
        data-testid="hint-card-body"
        tabIndex={0}
        aria-describedby={hasTooltip ? tooltipId : undefined}
        onMouseEnter={() => {
          setHovered(true);
          setEscaped(false);
        }}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => {
          setFocused(true);
          setEscaped(false);
        }}
        onBlur={() => setFocused(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && tooltipOpen) {
            setEscaped(true);
          }
        }}
      >
        <LightbulbIcon size={15} className="hint-card__icon" />
        <div className="hint-card__text">
          <p className="hint-card__move" data-testid="hint-card-move">
            Hint: <strong>{explanation.san}</strong>
          </p>
          {(explanation.evaluationText !== null || explanation.onlyMove) && (
            <p className="hint-card__meta" data-testid="hint-card-meta">
              {[
                explanation.onlyMove ? "the only legal move" : null,
                explanation.evaluationText,
              ]
                .filter((part): part is string => part !== null)
                .join(" · ")}
            </p>
          )}
        </div>
        {hasTooltip && (
          <div
            id={tooltipId}
            role="tooltip"
            className={`hint-card__tooltip${
              tooltipOpen ? " hint-card__tooltip--open" : ""
            }`}
            data-testid="hint-card-tooltip"
            data-open={tooltipOpen ? "true" : "false"}
          >
            {explanation.sentences.join(" ")}
          </div>
        )}
      </div>
      <button
        type="button"
        className="hint-card__close"
        data-testid="btn-hint-dismiss"
        aria-label="Hide the hint"
        title={isOnPhone ? undefined : "Hide the hint (Escape)"}
        onClick={onDismiss}
      >
        ×
      </button>
    </section>
  );
};

export default HintCard;
