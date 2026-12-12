import React from "react";
import type { Color } from "../../domain/chess/types";
import {
  type EvaluationScore,
  describeEvaluation,
  evaluationToWhitePercent,
  formatEvaluation,
} from "./evaluationScore";
import type { PositionEvaluationStatus } from "./usePositionEvaluation";
import "./EvaluationBar.css";

export interface EvaluationBarProps {
  readonly score: EvaluationScore | null;
  readonly orientation: Color;
  readonly status?: PositionEvaluationStatus | undefined;
  readonly depth?: number | null | undefined;
  readonly reducedMotion?: boolean | undefined;
}

const STATUS_SUFFIX: Partial<Record<PositionEvaluationStatus, string>> = {
  paused: " (paused while the engine plays)",
  error: " (engine unavailable)",
};

/**
 * Vertical White/Black advantage bar shown beside the board.
 * White's share fills from White's side of the board, so it follows orientation.
 */
export const EvaluationBar: React.FC<EvaluationBarProps> = ({
  score,
  orientation,
  status = "ready",
  depth,
  reducedMotion = false,
}) => {
  const whitePercent = evaluationToWhitePercent(score);
  const label = formatEvaluation(score);
  const description = `${describeEvaluation(score)}${
    depth ? `, depth ${depth}` : ""
  }${STATUS_SUFFIX[status] ?? ""}`;
  const leader: Color = whitePercent >= 50 ? "w" : "b";

  const classes = [
    "evaluation-bar",
    `evaluation-bar--${orientation === "w" ? "white-bottom" : "black-bottom"}`,
    reducedMotion ? "evaluation-bar--reduced-motion" : "",
    status === "paused" || status === "error" ? "evaluation-bar--muted" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={classes}
      role="meter"
      aria-label="Position evaluation"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={whitePercent}
      aria-valuetext={description}
      data-testid="evaluation-bar"
      data-orientation={orientation}
      data-status={status}
      data-white-percent={whitePercent}
    >
      <div
        className="evaluation-bar__white"
        data-testid="evaluation-bar-white"
        style={{ height: `${whitePercent}%` }}
      />
      <span
        className={`evaluation-bar__label evaluation-bar__label--${
          leader === "w" ? "white" : "black"
        }`}
        data-testid="evaluation-bar-label"
        aria-hidden="true"
      >
        {label}
      </span>
    </div>
  );
};
