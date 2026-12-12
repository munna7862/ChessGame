import React from "react";
import type { BoardOrientation } from "./types";
import {
  getArrowGeometry,
  getSquareCenter,
  type BoardAnnotations,
} from "./annotations";
import "./BoardAnnotationOverlay.css";

export interface BoardAnnotationOverlayProps {
  readonly annotations: BoardAnnotations;
  readonly orientation: BoardOrientation;
}

/**
 * Pointer-transparent SVG layer that draws right-click highlights and arrows
 * on top of the 8×8 grid. Purely visual: hidden from assistive tech.
 */
export const BoardAnnotationOverlay: React.FC<BoardAnnotationOverlayProps> = ({
  annotations,
  orientation,
}) => {
  if (annotations.highlights.length === 0 && annotations.arrows.length === 0) {
    return null;
  }

  return (
    <svg
      className="board-annotation-overlay"
      data-testid="board-annotation-overlay"
      viewBox="0 0 8 8"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      {annotations.highlights.map((h) => {
        const c = getSquareCenter(h.square, orientation);
        return (
          <rect
            key={`hl-${h.square}`}
            className={`board-annotation-highlight board-annotation--${h.color}`}
            data-testid={`annotation-highlight-${h.square}`}
            data-color={h.color}
            x={c.x - 0.5}
            y={c.y - 0.5}
            width={1}
            height={1}
          />
        );
      })}
      {annotations.arrows.map((a) => {
        const geometry = getArrowGeometry(a.from, a.to, orientation);
        return (
          <polygon
            key={`ar-${a.from}-${a.to}`}
            className={`board-annotation-arrow board-annotation--${a.color}`}
            data-testid={`annotation-arrow-${a.from}-${a.to}`}
            data-color={a.color}
            points={geometry.points}
          />
        );
      })}
    </svg>
  );
};

export default BoardAnnotationOverlay;
