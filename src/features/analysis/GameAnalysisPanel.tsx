import React from "react";
import {
  MOVE_QUALITY_SYMBOL,
  type GameAnalysisReport,
  type MoveAnalysis,
  type SideSummary,
} from "./moveClassification";
import type { GameAnalysisStatus } from "./useGameAnalysis";
import { AdvantageGraph } from "./AdvantageGraph";
import "./GameAnalysisPanel.css";

const QUALITY_LABEL: Readonly<Record<MoveAnalysis["quality"], string>> = {
  good: "Good",
  inaccuracy: "Inaccuracy",
  mistake: "Mistake",
  blunder: "Blunder",
};

export interface GameAnalysisPanelProps {
  readonly status: GameAnalysisStatus;
  readonly analysed: number;
  readonly total: number;
  readonly report: GameAnalysisReport | null;
  /** Where the report's evaluations came from: the engine, or the imported PGN. */
  readonly source?: "engine" | "pgn" | undefined;
  readonly whiteName: string;
  readonly blackName: string;
  readonly activePlyIndex?: number | undefined;
  readonly onStart: () => void;
  readonly onCancel: () => void;
  readonly onSelectPly: (plyIndex: number) => void;
}

function moveLabel(move: MoveAnalysis): string {
  const number = Math.floor(move.plyIndex / 2) + 1;
  return `${number}${move.color === "w" ? "." : "..."} ${move.san}${
    MOVE_QUALITY_SYMBOL[move.quality]
  }`;
}

function formatAccuracy(summary: SideSummary): string {
  return summary.accuracy === null ? "–" : `${summary.accuracy.toFixed(1)}%`;
}

export const GameAnalysisPanel: React.FC<GameAnalysisPanelProps> = ({
  status,
  analysed,
  total,
  report,
  source = "engine",
  whiteName,
  blackName,
  activePlyIndex,
  onStart,
  onCancel,
  onSelectPly,
}) => {
  const flagged = report
    ? report.moves.filter((move) => move.quality !== "good")
    : [];

  return (
    <section
      className="game-analysis"
      data-testid="game-analysis-panel"
      data-status={status}
      aria-label="Game analysis"
    >
      <div className="game-analysis__header">
        <h2 className="game-analysis__title">Game Analysis</h2>
        {status === "running" ? (
          <button
            type="button"
            className="game-analysis__btn"
            data-testid="btn-cancel-analysis"
            onClick={onCancel}
          >
            Cancel
          </button>
        ) : (
          <button
            type="button"
            className="game-analysis__btn game-analysis__btn--primary"
            data-testid="btn-analyze-game"
            onClick={onStart}
          >
            {source === "pgn"
              ? "Analyze with engine"
              : status === "idle"
                ? "Analyze game"
                : "Analyze again"}
          </button>
        )}
      </div>

      {status === "running" && (
        <div className="game-analysis__progress">
          <progress
            className="game-analysis__progress-bar"
            data-testid="analysis-progress"
            max={total}
            value={analysed}
            aria-label="Analysis progress"
          />
          <span
            className="game-analysis__note"
            data-testid="analysis-progress-text"
            aria-live="polite"
          >
            Analyzing position {Math.min(analysed + 1, total)} of {total}
          </span>
        </div>
      )}

      {status === "error" && (
        <p
          className="game-analysis__note"
          data-testid="analysis-error"
          role="status"
        >
          The engine stopped before the analysis finished. Try again.
        </p>
      )}

      {status === "done" && report && (
        <>
          {source === "pgn" && (
            <p
              className="game-analysis__note"
              data-testid="analysis-source-pgn"
            >
              From the evaluations in the imported PGN.
            </p>
          )}
          <table
            className="game-analysis__summary"
            data-testid="analysis-summary"
          >
            <thead>
              <tr>
                <th scope="col">
                  <span className="game-analysis__sr-only">Player</span>
                </th>
                <th scope="col">Accuracy</th>
                <th scope="col" title="Inaccuracies">
                  ?!
                </th>
                <th scope="col" title="Mistakes">
                  ?
                </th>
                <th scope="col" title="Blunders">
                  ??
                </th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ["w", whiteName, report.white],
                  ["b", blackName, report.black],
                ] as const
              ).map(([color, name, summary]) => (
                <tr key={color} data-testid={`analysis-row-${color}`}>
                  <th
                    scope="row"
                    className="game-analysis__player"
                    title={name}
                  >
                    {name}
                  </th>
                  <td data-testid={`analysis-accuracy-${color}`}>
                    {formatAccuracy(summary)}
                  </td>
                  <td data-testid={`analysis-inaccuracies-${color}`}>
                    {summary.inaccuracies}
                  </td>
                  <td data-testid={`analysis-mistakes-${color}`}>
                    {summary.mistakes}
                  </td>
                  <td data-testid={`analysis-blunders-${color}`}>
                    {summary.blunders}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <AdvantageGraph
            report={report}
            activePlyIndex={activePlyIndex}
            onSelectPly={onSelectPly}
          />

          {flagged.length === 0 ? (
            <p className="game-analysis__note" data-testid="analysis-no-errors">
              No inaccuracies, mistakes or blunders found.
            </p>
          ) : (
            <ol className="game-analysis__moves" data-testid="analysis-moves">
              {flagged.map((move) => (
                <li key={move.plyIndex}>
                  <button
                    type="button"
                    className={`game-analysis__move game-analysis__move--${move.quality}`}
                    data-testid={`analysis-move-${move.plyIndex}`}
                    data-quality={move.quality}
                    aria-current={
                      activePlyIndex === move.plyIndex ? "step" : undefined
                    }
                    onClick={() => onSelectPly(move.plyIndex)}
                  >
                    <span className="game-analysis__move-san">
                      {moveLabel(move)}
                    </span>
                    <span className="game-analysis__move-kind">
                      {QUALITY_LABEL[move.quality]}
                    </span>
                    {move.bestMoveSan && (
                      <span
                        className="game-analysis__move-best"
                        data-testid={`analysis-best-${move.plyIndex}`}
                      >
                        Best: {move.bestMoveSan}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </section>
  );
};
