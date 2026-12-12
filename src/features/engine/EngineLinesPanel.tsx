import React, { useMemo } from "react";
import { formatPrincipalVariation } from "./principalVariation";
import { describeEvaluation, formatEvaluation } from "./evaluationScore";
import type {
  EvaluationLine,
  PositionEvaluationStatus,
} from "./usePositionEvaluation";
import "./EngineLinesPanel.css";

const STATUS_TEXT: Partial<Record<PositionEvaluationStatus, string>> = {
  paused: "Paused while the engine plays",
  error: "Engine unavailable",
  terminal: "Game over: no moves to analyze",
};

export interface EngineLinesPanelProps {
  readonly fen: string;
  readonly lines: readonly EvaluationLine[];
  readonly status: PositionEvaluationStatus;
  /** Number of lines requested (1 to 5). */
  readonly lineCount: number;
}

export const EngineLinesPanel: React.FC<EngineLinesPanelProps> = ({
  fen,
  lines,
  status,
  lineCount,
}) => {
  const rows = useMemo(
    () =>
      lines
        .filter((line) => line.rank <= lineCount)
        .map((line) => ({
          line,
          moves: formatPrincipalVariation(fen, line.pv),
        }))
        .filter((row) => row.moves.length > 0),
    [fen, lines, lineCount]
  );
  const depth = rows[0]?.line.depth;
  const statusText =
    STATUS_TEXT[status] ??
    (depth !== undefined ? `Depth ${depth}` : "Analyzing");

  return (
    <section
      className="engine-lines"
      data-testid="engine-lines-panel"
      data-status={status}
      aria-label="Engine lines"
    >
      <div className="engine-lines__header">
        <h2 className="engine-lines__title">Engine Lines</h2>
        <span className="engine-lines__meta" data-testid="engine-lines-status">
          {statusText}
        </span>
      </div>
      {status !== "terminal" && rows.length > 0 ? (
        <ol className="engine-lines__list">
          {rows.map(({ line, moves }) => (
            <li
              key={line.rank}
              className="engine-lines__row"
              data-testid={`engine-line-${line.rank}`}
            >
              <span
                className="engine-lines__score"
                data-testid={`engine-line-score-${line.rank}`}
                aria-label={describeEvaluation(line.score)}
              >
                {formatEvaluation(line.score)}
              </span>
              <span
                className="engine-lines__moves"
                data-testid={`engine-line-moves-${line.rank}`}
                title={moves}
              >
                {moves}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        status !== "terminal" &&
        status !== "error" && (
          <p className="engine-lines__empty" data-testid="engine-lines-empty">
            Lines appear as the engine searches.
          </p>
        )
      )}
    </section>
  );
};
