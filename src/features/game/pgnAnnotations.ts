import { createAdapterForFen } from "../../domain/chess/adapters/variantAdapter";
import type {
  CheckedPgnGameTree,
  CheckedPgnLine,
  CheckedPgnMoveNode,
  PgnGameTree,
  PgnLine,
} from "../../domain/chess/pgnTree";
import {
  pgnCommentText,
  splitPgnComment,
} from "../../domain/chess/pgnCommentCommands";
import type { Square } from "../../domain/chess/types";
import { findKingSquare, type HistoricalPlySnapshot } from "./moveHistoryUtils";

/** Symbols for the common NAGs; any other shows as `$n`. */
const NAG_SYMBOLS: Readonly<Record<number, string>> = {
  1: "!",
  2: "?",
  3: "!!",
  4: "??",
  5: "!?",
  6: "?!",
  10: "=",
  13: "∞",
  14: "⩲",
  15: "⩱",
  16: "±",
  17: "∓",
  18: "+−",
  19: "−+",
};

export function nagSymbol(nag: number): string {
  return NAG_SYMBOLS[nag] ?? "$" + String(nag);
}

export function nagText(nags: readonly number[]): string {
  return nags.map(nagSymbol).join(" ");
}

/** What an imported PGN says about one main-line move. */
export interface PlyAnnotation {
  readonly nags: readonly number[];
  readonly commentBefore?: string | undefined;
  readonly comment?: string | undefined;
  /** Side lines that replace this move, each starting from its position. */
  readonly variations: readonly CheckedPgnLine[];
}

/**
 * Main-line annotations by ply. Plies with nothing to show are left out; the
 * game comment, if any, is shown before the first move.
 */
export function annotationsByPly(
  tree: CheckedPgnGameTree
): ReadonlyMap<number, PlyAnnotation> {
  const byPly = new Map<number, PlyAnnotation>();
  tree.moves.forEach((node, ply) => {
    const before =
      ply === 0 && tree.gameComment !== undefined
        ? [tree.gameComment, node.commentBefore]
            .filter((c): c is string => c !== undefined)
            .join(" ")
        : node.commentBefore;
    if (
      node.nags.length === 0 &&
      before === undefined &&
      node.comment === undefined &&
      node.variations.length === 0
    ) {
      return;
    }
    byPly.set(ply, {
      nags: node.nags,
      commentBefore: before,
      comment: node.comment,
      variations: node.variations,
    });
  });
  return byPly;
}

function fenTurnAndNumber(fen: string): {
  readonly turn: "w" | "b";
  readonly moveNumber: number;
} {
  const fields = fen.trim().split(/\s+/);
  const moveNumber = Number.parseInt(fields[5] ?? "1", 10);
  return {
    turn: fields[1] === "b" ? "b" : "w",
    moveNumber: Number.isFinite(moveNumber) && moveNumber > 0 ? moveNumber : 1,
  };
}

/**
 * A move with its number as PGN writes it: `5. Nf3` for White, `5... Nf6`
 * for Black when `withBlackNumber` is set, otherwise just `Nf6`.
 */
export function sideLineMoveLabel(
  node: CheckedPgnMoveNode,
  withBlackNumber: boolean
): string {
  const { turn, moveNumber } = fenTurnAndNumber(node.fenBefore);
  if (turn === "w") return `${moveNumber}. ${node.san}`;
  return withBlackNumber ? `${moveNumber}... ${node.san}` : node.san;
}

/** The board as it stands after a side-line move, for read-only viewing. */
export function sideLineSnapshot(
  node: CheckedPgnMoveNode
): HistoricalPlySnapshot {
  const position = createAdapterForFen(node.fenAfter).getPosition();
  return {
    plyIndex: -1,
    position,
    lastMove: {
      from: node.uci.slice(0, 2) as Square,
      to: node.uci.slice(2, 4) as Square,
      isCapture: node.san.includes("x"),
      san: node.san,
    },
    checkSquare: position.isCheck
      ? findKingSquare(position, position.turn)
      : null,
  };
}

const SIDE_LINE_PATH = /^p(\d+)((?:v\d+\.\d+)+)$/;

/**
 * The moves from the start of the game to the side-line move with the given
 * id (`p2v0.1`, nested `p2v0.1v0.0`): the main-line moves before the branch,
 * then each side line up to the move taken. Null when the id does not name a
 * move of `tree`.
 */
export function sideLinePathNodes(
  tree: CheckedPgnGameTree,
  path: string
): CheckedPgnMoveNode[] | null {
  const match = SIDE_LINE_PATH.exec(path);
  if (!match) return null;
  const ply = Number(match[1]);
  let parent = tree.moves[ply];
  if (!parent) return null;
  const nodes: CheckedPgnMoveNode[] = [...tree.moves.slice(0, ply)];
  const segments = [...match[2]!.matchAll(/v(\d+)\.(\d+)/g)];
  for (const [index, segment] of segments.entries()) {
    const line: CheckedPgnLine | undefined =
      parent.variations[Number(segment[1])];
    const moveIndex = Number(segment[2]);
    const node: CheckedPgnMoveNode | undefined = line?.[moveIndex];
    if (!line || !node) return null;
    if (index === segments.length - 1) {
      nodes.push(...line.slice(0, moveIndex + 1));
    } else {
      nodes.push(...line.slice(0, moveIndex));
      parent = node;
    }
  }
  return nodes;
}

/**
 * Line `line` with the variation `variation` of its move `at` played instead:
 * the variation's first move takes the move's place, the old move and the
 * rest of `line` become its first side line, and the move's other side lines
 * follow. Every comment and mark stays on its own move.
 */
function promoteVariation(
  line: CheckedPgnLine,
  at: number,
  variationIndex: number,
  variation: CheckedPgnLine
): CheckedPgnLine {
  const old = line[at]!;
  const head = variation[0]!;
  const oldLine: CheckedPgnLine = [
    { ...old, variations: [] },
    ...line.slice(at + 1),
  ];
  const others = old.variations.filter((_, k) => k !== variationIndex);
  return [
    ...line.slice(0, at),
    { ...head, variations: [oldLine, ...others, ...head.variations] },
    ...variation.slice(1),
  ];
}

/**
 * The tree with the side line through the move with the given id
 * (`p2v0.1`, nested `p2v0.1v0.0`) made the main line, following that exact
 * branch at every level. The old moves become side lines at each branch
 * point and every other side line is kept. Null when the id does not name a
 * move of `tree`.
 */
export function promoteSideLinePath(
  tree: CheckedPgnGameTree,
  path: string
): CheckedPgnGameTree | null {
  const match = SIDE_LINE_PATH.exec(path);
  if (!match) return null;
  const segments = [...match[2]!.matchAll(/v(\d+)\.(\d+)/g)].map(
    (segment) => [Number(segment[1]), Number(segment[2])] as const
  );
  const promoteIn = (
    line: CheckedPgnLine,
    at: number,
    rest: readonly (readonly [number, number])[]
  ): CheckedPgnLine | null => {
    const [first, ...more] = rest;
    if (first === undefined) return line;
    const [variationIndex, moveIndex] = first;
    const variation = line[at]?.variations[variationIndex];
    if (!variation || !variation[moveIndex]) return null;
    const inner =
      more.length > 0 ? promoteIn(variation, moveIndex, more) : variation;
    return inner ? promoteVariation(line, at, variationIndex, inner) : null;
  };
  const moves = promoteIn(tree.moves, Number(match[1]), segments);
  return moves ? { ...tree, moves } : null;
}

/**
 * The line with every `[%…]` command (clock times, evaluations, arrows and
 * highlights) left out of its comments, side lines included. Each comment
 * keeps its own words; one left with none is dropped.
 */
export function plainPgnLine(line: PgnLine): PgnLine {
  return line.map((node) => ({
    ...node,
    commentBefore: pgnCommentText(node.commentBefore),
    comment: pgnCommentText(node.comment),
    variations: node.variations.map(plainPgnLine),
  }));
}

function hasCommand(comment: string | undefined): boolean {
  return splitPgnComment(comment).commands.length > 0;
}

function lineHasCommands(line: PgnLine): boolean {
  return line.some(
    (node) =>
      hasCommand(node.commentBefore) ||
      hasCommand(node.comment) ||
      node.variations.some(lineHasCommands)
  );
}

/**
 * Whether any comment of the game, side lines included, holds a `[%…]`
 * command. Tags are not comments, so text in them does not count.
 */
export function pgnTreeHasCommands(tree: PgnGameTree): boolean {
  return hasCommand(tree.gameComment) || lineHasCommands(tree.moves);
}

/** The line with its side lines left out; each move keeps its comments and marks. */
export function mainLinePgnLine(line: PgnLine): PgnLine {
  return line.map((node) => ({ ...node, variations: [] }));
}

/** Whether the game has a side line anywhere. */
export function pgnTreeHasSideLines(tree: PgnGameTree): boolean {
  return tree.moves.some((node) => node.variations.length > 0);
}
