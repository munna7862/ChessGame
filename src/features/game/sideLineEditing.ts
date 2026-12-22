/**
 * Adding the user's own side lines to a game's move tree.
 *
 * A side-line id is the one the move list uses: `p{ply}v{k}.{i}` is move `i`
 * of side line `k` that replaces main-line move `ply`; each further
 * `v{k}.{i}` goes one side line deeper, replacing the move before it.
 */

import type {
  CheckedPgnGameTree,
  CheckedPgnLine,
  CheckedPgnMoveNode,
} from "../../domain/chess/pgnTree";
import type { Move } from "../../domain/chess/types";

const STANDARD_START_POSITION =
  "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq";

/** Where a new move is played from. */
export type SideLineAnchor =
  | {
      readonly kind: "main";
      /** Main-line ply shown, -1 for the starting position. */
      readonly ply: number;
    }
  | { readonly kind: "side"; readonly path: string };

/** Where the board should go after a move was added. */
export type SideLineTarget =
  | { readonly kind: "main"; readonly ply: number }
  | {
      readonly kind: "side";
      readonly path: string;
      readonly node: CheckedPgnMoveNode;
    };

export interface SideLineEdit {
  readonly tree: CheckedPgnGameTree;
  readonly target: SideLineTarget;
}

/** A move tree node for a move played on the board. */
export function nodeFromMove(move: Move): CheckedPgnMoveNode {
  return {
    san: move.san,
    nags: [],
    variations: [],
    uci: move.lan,
    fenBefore: move.beforeFen,
    fenAfter: move.afterFen,
  };
}

/** Same placement and side to move; the other FEN fields can be written differently. */
function samePosition(a: string, b: string): boolean {
  const key = (fen: string) => fen.trim().split(/\s+/).slice(0, 2).join(" ");
  return key(a) === key(b);
}

function startsNormally(fen: string): boolean {
  return (
    fen.trim().split(/\s+/).slice(0, 3).join(" ") === STANDARD_START_POSITION
  );
}

/**
 * The tree to add side lines to: `base` with its main line extended to the
 * whole game, or a new tree of the game's moves when there is none.
 */
export function treeForHistory(
  history: readonly Move[],
  base: CheckedPgnGameTree | null,
  variant: "standard" | "chess960" = "standard"
): CheckedPgnGameTree {
  if (base) {
    if (base.moves.length >= history.length) return base;
    return {
      ...base,
      moves: [
        ...base.moves,
        ...history.slice(base.moves.length).map(nodeFromMove),
      ],
    };
  }
  const startFen = history[0]?.beforeFen;
  const customStart = startFen !== undefined && !startsNormally(startFen);
  return {
    tags: variant === "chess960" ? { Variant: "Chess960" } : {},
    result: "*",
    ...(customStart ? { startingFen: startFen } : {}),
    moves: history.map(nodeFromMove),
  };
}

interface ParsedPath {
  readonly ply: number;
  readonly segments: readonly (readonly [number, number])[];
}

function parsePath(path: string): ParsedPath | null {
  const match = /^p(\d+)((?:v\d+\.\d+)+)$/.exec(path);
  if (!match) return null;
  const segments = [...match[2]!.matchAll(/v(\d+)\.(\d+)/g)].map(
    (segment) => [Number(segment[1]), Number(segment[2])] as const
  );
  return { ply: Number(match[1]), segments };
}

function formatPath(parsed: ParsedPath): string {
  return `p${parsed.ply}${parsed.segments.map(([k, i]) => `v${k}.${i}`).join("")}`;
}

/**
 * Puts `node` as the move after `index` in `line` (`index` -1: first move).
 * Returns the new line and where the move is: the next move when it is the
 * same, an existing side line starting with it, or a new side line.
 */
function placeAfter(
  line: CheckedPgnLine,
  index: number,
  node: CheckedPgnMoveNode
):
  | { readonly line: CheckedPgnLine; readonly next: "same" }
  | { readonly line: CheckedPgnLine; readonly next: "append" }
  | {
      readonly line: CheckedPgnLine;
      readonly next: "variation";
      readonly variation: number;
    } {
  const following = line[index + 1];
  if (!following) {
    return { line: [...line, node], next: "append" };
  }
  if (following.san === node.san) {
    return { line, next: "same" };
  }
  const existing = following.variations.findIndex(
    (variation) => variation[0]?.san === node.san
  );
  if (existing !== -1) {
    return { line, next: "variation", variation: existing };
  }
  const updated: CheckedPgnMoveNode = {
    ...following,
    variations: [...following.variations, [node]],
  };
  return {
    line: line.map((n, i) => (i === index + 1 ? updated : n)),
    next: "variation",
    variation: following.variations.length,
  };
}

/** Replaces the line a parsed path points into, returning the new tree. */
function replaceLine(
  tree: CheckedPgnGameTree,
  parsed: ParsedPath,
  depth: number,
  replace: (line: CheckedPgnLine) => CheckedPgnLine
): CheckedPgnGameTree | null {
  const rewrite = (
    line: CheckedPgnLine,
    parentIndex: number,
    level: number
  ): CheckedPgnLine | null => {
    const parent = line[parentIndex];
    const segment = parsed.segments[level];
    if (!parent || !segment) return null;
    const [k, i] = segment;
    const variation = parent.variations[k];
    if (!variation || !variation[i]) return null;
    const newVariation =
      level === depth ? replace(variation) : rewrite(variation, i, level + 1);
    if (!newVariation) return null;
    const newParent: CheckedPgnMoveNode = {
      ...parent,
      variations: parent.variations.map((v, j) => (j === k ? newVariation : v)),
    };
    return line.map((n, j) => (j === parentIndex ? newParent : n));
  };
  const moves = rewrite(tree.moves, parsed.ply, 0);
  return moves ? { ...tree, moves } : null;
}

function nodeAt(
  tree: CheckedPgnGameTree,
  parsed: ParsedPath
): CheckedPgnMoveNode | null {
  let parent = tree.moves[parsed.ply];
  let node: CheckedPgnMoveNode | undefined;
  for (const [k, i] of parsed.segments) {
    node = parent?.variations[k]?.[i];
    if (!node) return null;
    parent = node;
  }
  return node ?? null;
}

/**
 * Adds `node`, played from `anchor`, to `tree`. A move that is already there
 * is not added again: the result points at it. Null when the anchor is not a
 * position of the tree or the move does not start from it.
 */
export function addSideLineMove(
  tree: CheckedPgnGameTree,
  anchor: SideLineAnchor,
  node: CheckedPgnMoveNode
): SideLineEdit | null {
  if (anchor.kind === "main") {
    const nextPly = anchor.ply + 1;
    const replaced = tree.moves[nextPly];
    if (!replaced || !samePosition(replaced.fenBefore, node.fenBefore)) {
      return null;
    }
    const placed = placeAfter(tree.moves, anchor.ply, node);
    if (placed.next === "same") {
      return { tree, target: { kind: "main", ply: nextPly } };
    }
    if (placed.next !== "variation") return null;
    const newTree = { ...tree, moves: placed.line };
    const path = `p${nextPly}v${placed.variation}.0`;
    const added = newTree.moves[nextPly]!.variations[placed.variation]![0]!;
    return { tree: newTree, target: { kind: "side", path, node: added } };
  }

  const parsed = parsePath(anchor.path);
  if (!parsed) return null;
  const current = nodeAt(tree, parsed);
  if (!current || !samePosition(current.fenAfter, node.fenBefore)) {
    return null;
  }
  const depth = parsed.segments.length - 1;
  const [k, index] = parsed.segments[depth]!;
  let outcome: ReturnType<typeof placeAfter> | null = null;
  const newTree = replaceLine(tree, parsed, depth, (line) => {
    outcome = placeAfter(line, index, node);
    return outcome.line;
  });
  const placed = outcome as ReturnType<typeof placeAfter> | null;
  if (!newTree || !placed) return null;

  const nextSegments = [...parsed.segments];
  nextSegments[depth] = [k, index + 1];
  const nextParsed: ParsedPath = { ply: parsed.ply, segments: nextSegments };
  const targetParsed: ParsedPath =
    placed.next === "variation"
      ? { ...nextParsed, segments: [...nextSegments, [placed.variation, 0]] }
      : nextParsed;
  const target = nodeAt(newTree, targetParsed);
  if (!target) return null;
  return {
    tree: placed.next === "same" ? tree : newTree,
    target: { kind: "side", path: formatPath(targetParsed), node: target },
  };
}

/** The move shown before the move at `parsed`: in its own line, or before the move its line replaces. */
function previousTarget(
  tree: CheckedPgnGameTree,
  parsed: ParsedPath
): SideLineTarget | null {
  const last = parsed.segments[parsed.segments.length - 1];
  if (!last) {
    return { kind: "main", ply: parsed.ply - 1 };
  }
  const prefix = parsed.segments.slice(0, -1);
  const [k, i] = last;
  if (i > 0) {
    const previous: ParsedPath = {
      ply: parsed.ply,
      segments: [...prefix, [k, i - 1]],
    };
    const node = nodeAt(tree, previous);
    return node ? { kind: "side", path: formatPath(previous), node } : null;
  }
  return previousTarget(tree, { ply: parsed.ply, segments: prefix });
}

/**
 * Removes the side-line move at `path`, the moves after it in its line and
 * the lines branching from them. Returns the new tree and the move to show
 * next (the one before it), or null when `path` names no side-line move.
 */
export function deleteSideLineFrom(
  tree: CheckedPgnGameTree,
  path: string
): SideLineEdit | null {
  const parsed = parsePath(path);
  if (!parsed || !nodeAt(tree, parsed)) return null;
  const depth = parsed.segments.length - 1;
  const [k, i] = parsed.segments[depth]!;
  const parentPath: ParsedPath = {
    ply: parsed.ply,
    segments: parsed.segments.slice(0, -1),
  };
  let updated: CheckedPgnGameTree | null;
  if (i > 0) {
    updated = replaceLine(tree, parsed, depth, (line) => line.slice(0, i));
  } else {
    const removeVariation = (node: CheckedPgnMoveNode): CheckedPgnMoveNode => ({
      ...node,
      variations: node.variations.filter((_, j) => j !== k),
    });
    if (depth === 0) {
      updated = {
        ...tree,
        moves: tree.moves.map((node, j) =>
          j === parsed.ply ? removeVariation(node) : node
        ),
      };
    } else {
      const [, pi] = parentPath.segments[depth - 1]!;
      updated = replaceLine(tree, parentPath, depth - 1, (line) =>
        line.map((node, j) => (j === pi ? removeVariation(node) : node))
      );
    }
  }
  if (!updated) return null;
  const target = previousTarget(updated, parsed);
  return target ? { tree: updated, target } : null;
}

/** The longest comment a move can have. */
export const MAX_MOVE_COMMENT_LENGTH = 2000;

/** A comment as it is kept: one line, trimmed; empty means none. */
export function normalizeMoveComment(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function withComment(
  node: CheckedPgnMoveNode,
  comment: string
): CheckedPgnMoveNode {
  const { comment: _previous, ...rest } = node;
  return comment ? { ...rest, comment } : rest;
}

/** Changes one game move (ply 0 or later) or side-line move. */
function updateMove(
  tree: CheckedPgnGameTree,
  at: SideLineAnchor,
  change: (node: CheckedPgnMoveNode) => CheckedPgnMoveNode
): {
  readonly tree: CheckedPgnGameTree;
  readonly node: CheckedPgnMoveNode;
} | null {
  if (at.kind === "main") {
    const node = tree.moves[at.ply];
    if (at.ply < 0 || !node) return null;
    const updated = change(node);
    return {
      tree: {
        ...tree,
        moves: tree.moves.map((n, j) => (j === at.ply ? updated : n)),
      },
      node: updated,
    };
  }
  const parsed = parsePath(at.path);
  const node = parsed ? nodeAt(tree, parsed) : null;
  if (!parsed || !node) return null;
  const depth = parsed.segments.length - 1;
  const index = parsed.segments[depth]![1];
  const updated = change(node);
  const next = replaceLine(tree, parsed, depth, (line) =>
    line.map((n, j) => (j === index ? updated : n))
  );
  return next ? { tree: next, node: updated } : null;
}

/**
 * Sets the comment after a game move (`{kind: "main", ply}`, ply 0 or later)
 * or a side-line move; an empty comment removes it. Returns the new tree and
 * the changed move, or null when there is no such move.
 */
export function setMoveComment(
  tree: CheckedPgnGameTree,
  at: SideLineAnchor,
  text: string
): {
  readonly tree: CheckedPgnGameTree;
  readonly node: CheckedPgnMoveNode;
} | null {
  const comment = normalizeMoveComment(text);
  return updateMove(tree, at, (node) => withComment(node, comment));
}

/** The move marks: ! ? !! ?? !? ?! as PGN NAGs $1 to $6. */
export const MOVE_MARK_NAGS = [1, 2, 3, 4, 5, 6] as const;
export type MoveMarkNag = (typeof MOVE_MARK_NAGS)[number];

export function isMoveMarkNag(nag: number): nag is MoveMarkNag {
  return (MOVE_MARK_NAGS as readonly number[]).includes(nag);
}

/** The move's mark, if it has one. */
export function moveMarkNagOf(node: CheckedPgnMoveNode): MoveMarkNag | null {
  return node.nags.find(isMoveMarkNag) ?? null;
}

/**
 * Sets a move's mark, or removes it with null. Other NAGs on the move, such
 * as a position judgement, are kept after the mark.
 */
export function setMoveMarkNag(
  tree: CheckedPgnGameTree,
  at: SideLineAnchor,
  mark: MoveMarkNag | null
): {
  readonly tree: CheckedPgnGameTree;
  readonly node: CheckedPgnMoveNode;
} | null {
  return updateMove(tree, at, (node) => {
    const others = node.nags.filter((nag) => !isMoveMarkNag(nag));
    return { ...node, nags: mark === null ? others : [mark, ...others] };
  });
}

/**
 * The move one step back (-1) or forward (1) from the side-line move at
 * `path`. Forward stays in the same line; back from a line's first move goes
 * to the move before the one it replaces. Null when there is no such move.
 */
export function sideLineStep(
  tree: CheckedPgnGameTree,
  path: string,
  direction: -1 | 1
): SideLineTarget | null {
  const parsed = parsePath(path);
  if (!parsed || !nodeAt(tree, parsed)) return null;
  if (direction === -1) return previousTarget(tree, parsed);
  const last = parsed.segments[parsed.segments.length - 1]!;
  const next: ParsedPath = {
    ply: parsed.ply,
    segments: [...parsed.segments.slice(0, -1), [last[0], last[1] + 1]],
  };
  const node = nodeAt(tree, next);
  return node ? { kind: "side", path: formatPath(next), node } : null;
}

/**
 * Makes the tree's main line follow `history` where the game took another
 * move: from the first move that differs, the old continuation becomes a side
 * line of the move played. A side line that starts with the move played
 * becomes the main line, keeping its continuation. Moves of `history` past
 * the end of the tree are left for `treeForHistory` to add.
 */
export function followHistory(
  tree: CheckedPgnGameTree,
  history: readonly Move[]
): CheckedPgnGameTree {
  let moves: CheckedPgnLine = tree.moves;
  for (;;) {
    const at = history.findIndex(
      (move, i) => i < moves.length && moves[i]!.san !== move.san
    );
    if (at === -1) break;
    const played = history[at]!;
    const old = moves[at]!;
    const oldLine: CheckedPgnLine = [
      { ...old, variations: [] },
      ...moves.slice(at + 1),
    ];
    const promotedIndex = old.variations.findIndex(
      (variation) => variation[0]?.san === played.san
    );
    const otherLines = old.variations.filter((_, k) => k !== promotedIndex);
    if (promotedIndex !== -1) {
      const promoted = old.variations[promotedIndex]!;
      const head = promoted[0]!;
      moves = [
        ...moves.slice(0, at),
        { ...head, variations: [oldLine, ...otherLines, ...head.variations] },
        ...promoted.slice(1),
      ];
    } else {
      moves = [
        ...moves.slice(0, at),
        { ...nodeFromMove(played), variations: [oldLine, ...otherLines] },
      ];
    }
  }
  return moves === tree.moves ? tree : { ...tree, moves };
}
