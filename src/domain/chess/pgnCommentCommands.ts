import type { Square } from "./types";

/**
 * PGN comment commands, as Lichess, ChessBase and other tools write them inside
 * `{...}` comments: `[%clk 0:05:00]`, `[%eval 0.31]`, `[%cal Ge2e4,Rd7d5]`
 * (arrows) and `[%csl Rd5]` (square highlights).
 *
 * The commands stay in the stored comment so that export keeps them; this module
 * splits them off for display and reads the drawings out of them.
 */

export const PGN_DRAWING_COLORS = ["green", "red", "amber", "cyan"] as const;
export type PgnDrawingColor = (typeof PGN_DRAWING_COLORS)[number];

export interface PgnArrow {
  readonly from: Square;
  readonly to: Square;
  readonly color: PgnDrawingColor;
}

export interface PgnHighlight {
  readonly square: Square;
  readonly color: PgnDrawingColor;
}

export interface PgnDrawings {
  readonly arrows: readonly PgnArrow[];
  readonly highlights: readonly PgnHighlight[];
}

export interface SplitPgnComment {
  /** The comment's own words, with every command taken out; undefined when none are left. */
  readonly text: string | undefined;
  /** Every command, as written, in order, separated by single spaces; "" when there are none. */
  readonly commands: string;
  readonly drawings: PgnDrawings;
}

const COMMAND = /\[%([A-Za-z]+)((?:\s+[^\]]*)?)\]/g;
const SQUARE = "[a-h][1-8]";
const ARROW_ITEM = new RegExp(`^([GRYB])(${SQUARE})(${SQUARE})$`);
const HIGHLIGHT_ITEM = new RegExp(`^([GRYB])(${SQUARE})$`);

const COLOR_BY_LETTER: Readonly<Record<string, PgnDrawingColor>> = {
  G: "green",
  R: "red",
  Y: "amber",
  B: "cyan",
};

/** Keeps the last drawing for each arrow or square, as a repeated command redraws it. */
function lastOfEach<T>(list: readonly T[], key: (item: T) => string): T[] {
  const byKey = new Map<string, T>();
  for (const item of list) {
    byKey.delete(key(item));
    byKey.set(key(item), item);
  }
  return [...byKey.values()];
}

function items(value: string): string[] {
  return value
    .split(/[\s,]+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

/** Splits a PGN comment into its own words, its commands and the drawings those commands hold. */
export function splitPgnComment(comment: string | undefined): SplitPgnComment {
  if (comment === undefined) {
    return {
      text: undefined,
      commands: "",
      drawings: { arrows: [], highlights: [] },
    };
  }
  const commands: string[] = [];
  const arrows: PgnArrow[] = [];
  const highlights: PgnHighlight[] = [];
  const text = comment
    .replace(COMMAND, (whole: string, name: string, value: string) => {
      commands.push(whole);
      const key = name.toLowerCase();
      for (const item of items(value)) {
        if (key === "cal") {
          const m = ARROW_ITEM.exec(item);
          if (m && m[2] !== m[3]) {
            arrows.push({
              color: COLOR_BY_LETTER[m[1]!]!,
              from: m[2] as Square,
              to: m[3] as Square,
            });
          }
        } else if (key === "csl") {
          const m = HIGHLIGHT_ITEM.exec(item);
          if (m) {
            highlights.push({
              color: COLOR_BY_LETTER[m[1]!]!,
              square: m[2] as Square,
            });
          }
        }
      }
      return " ";
    })
    .replace(/\s+/g, " ")
    .trim();
  return {
    text: text.length > 0 ? text : undefined,
    commands: commands.join(" "),
    drawings: {
      arrows: lastOfEach(arrows, (a) => `${a.from}${a.to}`),
      highlights: lastOfEach(highlights, (h) => h.square),
    },
  };
}

/** The comment's own words, without commands; undefined when only commands (or nothing) are there. */
export function pgnCommentText(
  comment: string | undefined
): string | undefined {
  return splitPgnComment(comment).text;
}

/** The arrows and highlights a comment's `[%cal]` and `[%csl]` commands draw. */
export function pgnCommentDrawings(comment: string | undefined): PgnDrawings {
  return splitPgnComment(comment).drawings;
}

/**
 * Replaces a comment's own words and keeps its commands, so editing a comment's
 * text never loses its clock times, evaluations or drawings. Returns undefined
 * when neither words nor commands are left.
 */
export function replacePgnCommentText(
  comment: string | undefined,
  text: string | undefined
): string | undefined {
  const { commands } = splitPgnComment(comment);
  const words = text?.trim() ?? "";
  const joined = [words, commands].filter((part) => part.length > 0).join(" ");
  return joined.length > 0 ? joined : undefined;
}

const CLOCK = /\[%clk\s+(\d+):([0-5]\d):([0-5]\d)(\.\d+)?\s*\]/i;

/**
 * The time left on the mover's clock after the move, in milliseconds, from a
 * `[%clk H:MM:SS]` command. Undefined when the comment has no clock time, or
 * one too large to hold as whole milliseconds.
 */
export function pgnCommentClockMs(
  comment: string | undefined
): number | undefined {
  if (comment === undefined) return undefined;
  const m = CLOCK.exec(comment);
  if (!m) return undefined;
  const seconds =
    Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4] ?? 0);
  const ms = Math.round(seconds * 1000);
  // An hour count too large to hold reads as no clock time, not Infinity.
  return Number.isSafeInteger(ms) ? ms : undefined;
}

/**
 * The time left on the mover's clock after the move, from a `[%clk H:MM:SS]`
 * command, written as a chess clock shows it: `4:58`, `1:02:30`, `0:09.5`.
 * Undefined when the comment has no clock time, or one too large to hold.
 */
export function pgnCommentClock(
  comment: string | undefined
): string | undefined {
  if (comment === undefined) return undefined;
  const m = CLOCK.exec(comment);
  // A time too large to hold is no clock time here either.
  if (!m || pgnCommentClockMs(comment) === undefined) return undefined;
  const hours = Number(m[1]);
  const minutes = Number(m[2]);
  const seconds = `${m[3]!}${m[4] ?? ""}`;
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}`
    : `${minutes}:${seconds}`;
}

/**
 * An evaluation written in a PGN comment, from White's side: centipawns, or a
 * forced mate in `moves` moves (positive when White mates, negative when
 * Black does).
 */
export type PgnEval =
  | { readonly kind: "cp"; readonly centipawns: number }
  | { readonly kind: "mate"; readonly moves: number };

const EVAL = /\[%eval\s+(#)?([+-]?\d+(?:\.\d+)?)(?:,\d+)?\s*\]/i;

/**
 * Reads the `[%eval 0.35]` or `[%eval #-3]` command that lichess and other
 * tools write after each move. Undefined when the comment has none, when a
 * mate count does not say which side mates or is not a whole number, or when
 * the value is too large to hold as whole centipawns.
 */
export function pgnCommentEval(
  comment: string | undefined
): PgnEval | undefined {
  if (comment === undefined) return undefined;
  const m = EVAL.exec(comment);
  if (!m) return undefined;
  const value = Number(m[2]);
  if (!Number.isFinite(value)) return undefined;
  if (m[1] !== undefined) {
    // A mate count is a whole number of moves; "#1.9" is not one.
    if (!Number.isSafeInteger(value) || value === 0) return undefined;
    return { kind: "mate", moves: value };
  }
  const centipawns = Math.round(value * 100);
  // A huge value overflows to Infinity or loses precision once scaled.
  if (!Number.isSafeInteger(centipawns)) return undefined;
  return { kind: "cp", centipawns: centipawns === 0 ? 0 : centipawns };
}

/** Writes an evaluation as the `[%eval]` command lichess reads. */
export function formatPgnEval(value: PgnEval): string {
  if (value.kind === "mate") {
    return `[%eval #${value.moves}]`;
  }
  const pawns = (value.centipawns / 100).toFixed(2);
  return `[%eval ${pawns === "-0.00" ? "0.00" : pawns}]`;
}

const EVAL_COMMANDS = /\s*\[%eval(?:\s+[^\]]*)?\]/gi;

/**
 * Sets a comment's `[%eval]` command, replacing any it had and keeping its
 * words and other commands.
 */
export function withPgnEval(
  comment: string | undefined,
  value: PgnEval
): string {
  const rest = (comment ?? "").replace(EVAL_COMMANDS, "").trim();
  const command = formatPgnEval(value);
  return rest.length > 0 ? `${rest} ${command}` : command;
}
