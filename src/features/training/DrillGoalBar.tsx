import React from "react";
import type { EndgameDrill } from "./endgameDrills";
import { drillGoalText, type DrillOutcome } from "./endgameTrainer";
import "./DrillGoalBar.css";

export interface DrillGoalBarProps {
  readonly drill: EndgameDrill;
  readonly outcome: DrillOutcome;
  /** Moves the user has played in the drill so far. */
  readonly userMoves: number;
  readonly onTryAgain: () => void;
  readonly onExit: () => void;
}

const OUTCOME_TEXT: Record<Exclude<DrillOutcome, "in_progress">, string> = {
  achieved: "Goal achieved",
  not_achieved: "Goal not achieved",
};

/** Shown above the board while a drill runs. */
export const DrillGoalBar: React.FC<DrillGoalBarProps> = ({
  drill,
  outcome,
  userMoves,
  onTryAgain,
  onExit,
}) => (
  <section
    className={`drill-goal-bar drill-goal-bar--${outcome}`}
    aria-label="Endgame drill"
    data-testid="drill-goal-bar"
    data-outcome={outcome}
  >
    <div className="drill-goal-bar__text">
      <span className="drill-goal-bar__name" data-testid="drill-goal-name">
        {drill.name}
      </span>
      <span className="drill-goal-bar__goal" data-testid="drill-goal-text">
        {outcome === "in_progress"
          ? drillGoalText(drill, userMoves)
          : OUTCOME_TEXT[outcome]}
      </span>
    </div>
    <div className="drill-goal-bar__actions">
      <button
        type="button"
        className="btn-control drill-goal-bar__btn"
        data-testid="btn-drill-try-again"
        onClick={onTryAgain}
      >
        Try again
      </button>
      <button
        type="button"
        className="btn-control drill-goal-bar__btn"
        data-testid="btn-exit-drill"
        onClick={onExit}
      >
        Exit drill
      </button>
    </div>
  </section>
);
