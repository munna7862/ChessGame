import { createAdapterForFen } from "../../domain/chess/adapters/variantAdapter";
import type {
  CheckedPgnGameTree,
  CheckedPgnLine,
  CheckedPgnMoveNode,
} from "../../domain/chess/pgnTree";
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
 * The whole line through a side-line move, as a game: the main-line moves
 * before it, the side-line moves that lead to it, the move itself and the
 * rest of its side line. Null when the id is not in the tree.
 */
export function sideLineWholeLine(
  tree: CheckedPgnGameTree,
  path: string
): CheckedPgnMoveNode[] | null {
  const nodes = sideLinePathNodes(tree, path);
  const last = /v(\d+)\.(\d+)$/.exec(path);
  if (!nodes || !last) return null;
  const parentPath = path.slice(0, last.index);
  const parent = parentPath.includes("v")
    ? sideLinePathNodes(tree, parentPath)?.at(-1)
    : tree.moves[Number(parentPath.slice(1))];
  const line = parent?.variations[Number(last[1])];
  if (!line) return null;
  return [...nodes, ...line.slice(Number(last[2]) + 1)];
}
