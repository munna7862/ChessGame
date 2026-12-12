import React from "react";
import type {
  CheckedPgnLine,
  CheckedPgnMoveNode,
} from "../../domain/chess/pgnTree";
import { pgnCommentText } from "../../domain/chess/pgnCommentCommands";
import { nagText, sideLineMoveLabel } from "./pgnAnnotations";

export interface SideLineViewProps {
  readonly line: CheckedPgnLine;
  /** Id of this line, e.g. `p3v0`; each move adds `.index`. */
  readonly path: string;
  /** Id of the side-line move shown on the board, if any. */
  readonly activePath?: string | undefined;
  readonly onSelectMove?:
    | ((path: string, node: CheckedPgnMoveNode, label: string) => void)
    | undefined;
}

/**
 * One side line from an imported PGN, in parentheses, with its comments,
 * NAGs and nested side lines. Each move is a button that shows its position.
 */
export const SideLineView: React.FC<SideLineViewProps> = ({
  line,
  path,
  activePath,
  onSelectMove,
}) => (
  <span className="side-line" data-testid={`side-line-${path}`}>
    <span aria-hidden="true">(</span>
    {line.map((node, i) => {
      const previous = i > 0 ? line[i - 1] : undefined;
      const withNumber =
        previous === undefined ||
        previous.variations.length > 0 ||
        pgnCommentText(previous.comment) !== undefined ||
        pgnCommentText(node.commentBefore) !== undefined;
      const label = sideLineMoveLabel(node, withNumber);
      const fullLabel = sideLineMoveLabel(node, true);
      const movePath = `${path}.${i}`;
      const nags = nagText(node.nags);
      const isActive = activePath === movePath;
      const commentBefore = pgnCommentText(node.commentBefore);
      const comment = pgnCommentText(node.comment);
      return (
        <React.Fragment key={movePath}>
          {commentBefore !== undefined && (
            <span className="side-line__comment">{commentBefore}</span>
          )}
          <button
            type="button"
            className={`side-line__move ${isActive ? "side-line__move--active" : ""}`}
            data-testid={`sideline-move-${movePath}`}
            aria-current={isActive ? "step" : undefined}
            aria-label={`Side line, ${fullLabel}${nags ? ` ${nags}` : ""}`}
            onClick={() => onSelectMove?.(movePath, node, fullLabel)}
          >
            {label}
            {nags && <span className="side-line__nags">{nags}</span>}
          </button>
          {comment !== undefined && (
            <span
              className="side-line__comment"
              data-testid={`sideline-comment-${movePath}`}
            >
              {comment}
            </span>
          )}
          {node.variations.map((variation, k) => (
            <SideLineView
              key={`${movePath}v${k}`}
              line={variation}
              path={`${movePath}v${k}`}
              activePath={activePath}
              onSelectMove={onSelectMove}
            />
          ))}
        </React.Fragment>
      );
    })}
    <span aria-hidden="true">)</span>
  </span>
);
