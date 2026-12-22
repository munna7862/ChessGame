import type { Square } from "../../domain/chess/types";
import type { BoardOrientation } from "./types";
import { getRowColForSquare } from "./coordinates";

/**
 * Transient, UI-only board annotation colours (right-click highlights and arrows).
 * Annotations never touch chess state, persistence or the engine.
 */
export const ANNOTATION_COLORS = ["green", "red", "amber", "cyan"] as const;
export type AnnotationColor = (typeof ANNOTATION_COLORS)[number];

export interface SquareHighlight {
  readonly square: Square;
  readonly color: AnnotationColor;
}

export interface BoardArrow {
  readonly from: Square;
  readonly to: Square;
  readonly color: AnnotationColor;
}

export interface BoardAnnotations {
  readonly highlights: readonly SquareHighlight[];
  readonly arrows: readonly BoardArrow[];
}

export const EMPTY_ANNOTATIONS: BoardAnnotations = Object.freeze({
  highlights: Object.freeze([]) as readonly SquareHighlight[],
  arrows: Object.freeze([]) as readonly BoardArrow[],
});

export interface AnnotationModifierKeys {
  readonly shiftKey?: boolean | undefined;
  readonly altKey?: boolean | undefined;
  readonly ctrlKey?: boolean | undefined;
  readonly metaKey?: boolean | undefined;
}

/**
 * Maps held modifier keys to an annotation colour:
 * none = green, Shift = red, Alt = amber, Ctrl/Cmd = cyan (first match wins in that order).
 */
export function annotationColorFromModifiers(
  keys: AnnotationModifierKeys
): AnnotationColor {
  if (keys.shiftKey) return "red";
  if (keys.altKey) return "amber";
  if (keys.ctrlKey || keys.metaKey) return "cyan";
  return "green";
}

export function hasAnnotations(annotations: BoardAnnotations): boolean {
  return annotations.highlights.length > 0 || annotations.arrows.length > 0;
}

/**
 * Toggles a square highlight: same square + same colour removes it,
 * a different colour replaces it, otherwise it is added.
 */
export function toggleHighlight(
  annotations: BoardAnnotations,
  square: Square,
  color: AnnotationColor
): BoardAnnotations {
  const existing = annotations.highlights.find((h) => h.square === square);
  const others = annotations.highlights.filter((h) => h.square !== square);
  const highlights =
    existing && existing.color === color
      ? others
      : [...others, { square, color }];
  return { ...annotations, highlights };
}

/**
 * Toggles an arrow between two different squares with the same rules as highlights.
 * Arrows from a square to itself are ignored.
 */
export function toggleArrow(
  annotations: BoardAnnotations,
  from: Square,
  to: Square,
  color: AnnotationColor
): BoardAnnotations {
  if (from === to) return annotations;
  const matches = (a: BoardArrow) => a.from === from && a.to === to;
  const existing = annotations.arrows.find(matches);
  const others = annotations.arrows.filter((a) => !matches(a));
  const arrows =
    existing && existing.color === color
      ? others
      : [...others, { from, to, color }];
  return { ...annotations, arrows };
}

/** Adds or removes one mark: a square's highlight, or an arrow to another. */
export function toggleMark(
  annotations: BoardAnnotations,
  from: Square,
  to: Square,
  color: AnnotationColor
): BoardAnnotations {
  return from === to
    ? toggleHighlight(annotations, to, color)
    : toggleArrow(annotations, from, to, color);
}

/** The drawing with a mark that is still being made, always shown. */
export function withMark(
  annotations: BoardAnnotations,
  mark: { readonly from: Square; readonly to: Square }
): BoardAnnotations {
  const { from, to } = mark;
  return from === to
    ? {
        ...annotations,
        highlights: [
          ...annotations.highlights.filter((h) => h.square !== to),
          { square: to, color: "green" },
        ],
      }
    : {
        ...annotations,
        arrows: [
          ...annotations.arrows.filter((a) => a.from !== from || a.to !== to),
          { from, to, color: "green" },
        ],
      };
}

/**
 * Centre of a square in board units (0..8 on both axes, origin top-left of the
 * rendered board), respecting orientation so annotations rotate with a flip.
 */
export function getSquareCenter(
  square: Square,
  orientation: BoardOrientation
): { readonly x: number; readonly y: number } {
  const { row, col } = getRowColForSquare(square, orientation);
  return { x: col + 0.5, y: row + 0.5 };
}

export interface ArrowGeometry {
  /** Polygon points string for a tapered shaft + arrowhead, in board units. */
  readonly points: string;
  readonly length: number;
}

const ARROW_TAIL_HALF_WIDTH = 0.07;
const ARROW_NECK_HALF_WIDTH = 0.11;
const ARROW_HEAD_HALF_WIDTH = 0.26;
const ARROW_HEAD_LENGTH = 0.38;
const ARROW_START_INSET = 0.2;
const ARROW_END_INSET = 0.12;

const round = (n: number): number => Math.round(n * 1000) / 1000;

/**
 * Builds a tapered arrow polygon from the centre of `from` towards the centre of `to`.
 */
export function getArrowGeometry(
  from: Square,
  to: Square,
  orientation: BoardOrientation
): ArrowGeometry {
  const start = getSquareCenter(from, orientation);
  const end = getSquareCenter(to, orientation);
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const fullLength = Math.hypot(dx, dy);
  if (fullLength === 0) {
    return { points: "", length: 0 };
  }
  const ux = dx / fullLength;
  const uy = dy / fullLength;
  // Perpendicular unit vector
  const px = -uy;
  const py = ux;

  const sx = start.x + ux * ARROW_START_INSET;
  const sy = start.y + uy * ARROW_START_INSET;
  const tipX = end.x - ux * ARROW_END_INSET;
  const tipY = end.y - uy * ARROW_END_INSET;
  const neckX = tipX - ux * ARROW_HEAD_LENGTH;
  const neckY = tipY - uy * ARROW_HEAD_LENGTH;

  const pts: Array<[number, number]> = [
    [sx + px * ARROW_TAIL_HALF_WIDTH, sy + py * ARROW_TAIL_HALF_WIDTH],
    [neckX + px * ARROW_NECK_HALF_WIDTH, neckY + py * ARROW_NECK_HALF_WIDTH],
    [neckX + px * ARROW_HEAD_HALF_WIDTH, neckY + py * ARROW_HEAD_HALF_WIDTH],
    [tipX, tipY],
    [neckX - px * ARROW_HEAD_HALF_WIDTH, neckY - py * ARROW_HEAD_HALF_WIDTH],
    [neckX - px * ARROW_NECK_HALF_WIDTH, neckY - py * ARROW_NECK_HALF_WIDTH],
    [sx - px * ARROW_TAIL_HALF_WIDTH, sy - py * ARROW_TAIL_HALF_WIDTH],
  ];

  return {
    points: pts.map(([x, y]) => `${round(x)},${round(y)}`).join(" "),
    length: round(Math.hypot(tipX - sx, tipY - sy)),
  };
}
