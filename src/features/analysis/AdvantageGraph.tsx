import React from "react";
import {
  MOVE_QUALITY_SYMBOL,
  type GameAnalysisReport,
} from "./moveClassification";
import { advantageSeries } from "./advantageSeries";
import "./AdvantageGraph.css";

export interface AdvantageGraphProps {
  readonly report: GameAnalysisReport;
  /** Ply shown on the board; undefined means the live (last) position. */
  readonly activePlyIndex?: number | undefined;
  readonly onSelectPly: (plyIndex: number) => void;
}

const QUALITY_WORD = {
  inaccuracy: "inaccuracy",
  mistake: "mistake",
  blunder: "blunder",
} as const;

/** Width and height of the drawing in SVG units; it stretches to fit. */
const W = 100;
const H = 40;

/**
 * Line of White's winning chances through the game, with a button on every
 * marked move. Clicking the graph opens the nearest move for review.
 */
export const AdvantageGraph: React.FC<AdvantageGraphProps> = ({
  report,
  activePlyIndex,
  onSelectPly,
}) => {
  const points = advantageSeries(report);
  if (points.length < 2) return null;

  const last = points.length - 1;
  const xOf = (index: number): number => (index / last) * W;
  const yOf = (white: number): number => H - (white / 100) * H;
  const line = points
    .map(
      (p, i) =>
        `${i === 0 ? "M" : "L"}${xOf(i).toFixed(2)},${yOf(p.white).toFixed(2)}`
    )
    .join(" ");
  const area = `${line} L${W},${H} L0,${H} Z`;

  const firstPly = points[0]?.plyIndex ?? -1;
  const lastPly = points[last]?.plyIndex ?? -1;
  const cursorPly = activePlyIndex ?? lastPly;
  const cursorIndex = Math.min(last, Math.max(0, cursorPly - firstPly));

  const handleClick = (event: React.MouseEvent<HTMLDivElement>): void => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.min(
      1,
      Math.max(0, (event.clientX - rect.left) / rect.width)
    );
    const index = Math.round(ratio * last);
    const point = points[index];
    if (point) onSelectPly(point.plyIndex);
  };

  return (
    <figure className="advantage-graph" data-testid="advantage-graph">
      <figcaption className="advantage-graph__caption">
        White&apos;s winning chances
      </figcaption>
      <div
        className="advantage-graph__plot"
        data-testid="advantage-graph-plot"
        data-points={points.length}
        onClick={handleClick}
      >
        <svg
          className="advantage-graph__svg"
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          <rect
            className="advantage-graph__bg"
            x="0"
            y="0"
            width={W}
            height={H}
          />
          <path className="advantage-graph__area" d={area} />
          <line
            className="advantage-graph__mid"
            x1="0"
            y1={H / 2}
            x2={W}
            y2={H / 2}
            vectorEffect="non-scaling-stroke"
          />
          <path
            className="advantage-graph__line"
            d={line}
            data-testid="advantage-graph-line"
            vectorEffect="non-scaling-stroke"
          />
          <line
            className="advantage-graph__cursor"
            data-testid="advantage-cursor"
            data-ply={points[cursorIndex]?.plyIndex}
            x1={xOf(cursorIndex)}
            y1="0"
            x2={xOf(cursorIndex)}
            y2={H}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {report.moves.map((move) => {
          if (move.quality === "good") return null;
          const index = move.plyIndex - firstPly;
          const point = points[index];
          if (!point) return null;
          const number = Math.floor(move.plyIndex / 2) + 1;
          return (
            <button
              key={move.plyIndex}
              type="button"
              className={`advantage-graph__marker advantage-graph__marker--${move.quality}`}
              data-testid={`advantage-marker-${move.plyIndex}`}
              data-quality={move.quality}
              style={{
                left: `${(xOf(index) / W) * 100}%`,
                top: `${(yOf(point.white) / H) * 100}%`,
              }}
              aria-label={`Move ${number}, ${move.color === "w" ? "White" : "Black"}, ${move.san}, ${QUALITY_WORD[move.quality]}`}
              title={`${move.san}${MOVE_QUALITY_SYMBOL[move.quality]}`}
              onClick={(event) => {
                event.stopPropagation();
                onSelectPly(move.plyIndex);
              }}
            />
          );
        })}
      </div>
    </figure>
  );
};
