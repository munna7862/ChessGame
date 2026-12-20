import { createAdapterForFen } from "./adapters/variantAdapter";
import type { ChessAdapterPort } from "./ports";
import type {
  Color,
  Move,
  MoveInput,
  PieceType,
  PromotionPieceType,
  Square,
} from "./types";
import { SQUARES } from "./types";

/**
 * Rule-based explanation of a hinted move (P13-S38). Every sentence states a
 * fact the function checked on the board or read from the engine's lines;
 * nothing is guessed. Pure: no engine, React or DOM.
 */

/** One engine line for the position before the move, best first. */
export interface ExplanationLine {
  /** Moves in UCI notation from the position before the move. */
  readonly pv: readonly string[];
  /** Centipawns from the side to move's view. */
  readonly scoreCp?: number | undefined;
  /** Mate in N from the side to move's view (negative: it is mated). */
  readonly mate?: number | undefined;
}

export interface MoveExplanationInput {
  /** The position the hint is for. */
  readonly fen: string;
  /** The hinted move, in UCI notation (Chess960 castling as king takes rook). */
  readonly moveUci: string;
  /** The engine's lines, best first; the first starts with the hinted move. */
  readonly lines: readonly ExplanationLine[];
}

/** The evaluation after the move, from White's side, as the bar shows it. */
export type HintEvaluation =
  | { readonly kind: "cp"; readonly value: number }
  | { readonly kind: "mate"; readonly winner: Color; readonly moves: number };

export interface MoveExplanation {
  /** The move in SAN, e.g. "Nf3". */
  readonly san: string;
  /** The move in words for screen readers, e.g. "knight to f3". */
  readonly spoken: string;
  /** "White +0.4", "White mates in 3", or null without a score. */
  readonly evaluationText: string | null;
  readonly evaluation: HintEvaluation | null;
  /** At most three sentences, each one checked. */
  readonly sentences: readonly string[];
  /** True when the side to move has no other legal move. */
  readonly onlyMove: boolean;
}

const PIECE_NAMES: Readonly<Record<PieceType, string>> = {
  p: "pawn",
  n: "knight",
  b: "bishop",
  r: "rook",
  q: "queen",
  k: "king",
};

const PIECE_VALUES: Readonly<Record<PieceType, number>> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 100,
};

const COLOR_NAMES: Readonly<Record<Color, string>> = {
  w: "White",
  b: "Black",
};

/** Gap, in centipawns, from which the hint calls the move clearly best. */
export const CLEAR_BEST_GAP_CP = 100;

function other(color: Color): Color {
  return color === "w" ? "b" : "w";
}

/** Parses "e2e4" or "e7e8q"; null for anything else. */
export function uciToMoveInput(uci: string): MoveInput | null {
  const s = uci.trim().toLowerCase();
  if (s.length < 4 || s.length > 5) return null;
  const from = s.slice(0, 2) as Square;
  const to = s.slice(2, 4) as Square;
  if (!SQUARES.includes(from) || !SQUARES.includes(to)) return null;
  if (s.length === 5) {
    const p = s.charAt(4);
    if (!["q", "r", "b", "n"].includes(p)) return null;
    return { from, to, promotion: p as PromotionPieceType };
  }
  return { from, to };
}

/** The same position with the other side to move (no en passant). */
function withTurn(fen: string, turn: Color): string | null {
  const f = fen.trim().split(/\s+/);
  if (f.length < 4) return null;
  f[1] = turn;
  f[3] = "-";
  return f.join(" ");
}

function adapterFor(fen: string): ChessAdapterPort | null {
  try {
    return createAdapterForFen(fen);
  } catch {
    return null;
  }
}

/** Legal captures onto `square` in the position of `adapter`. */
function capturesOnto(adapter: ChessAdapterPort, square: Square): Move[] {
  return adapter
    .getLegalMoves()
    .filter((m) => m.to === square && m.captured !== undefined);
}

/**
 * Whether `side` could legally capture on `square` if it were its turn.
 * Uses legal moves, so a pinned piece does not count.
 */
function canCapture(fen: string, side: Color, square: Square): Move[] {
  const flipped = withTurn(fen, side);
  if (!flipped) return [];
  const adapter = adapterFor(flipped);
  if (!adapter) return [];
  // A position where the side not to move is in check is not one a game can
  // reach; ignore it rather than read captures of a king from it.
  if (isOtherKingAttacked(adapter, side)) {
    return [];
  }
  return capturesOnto(adapter, square);
}

/** True when `side`, to move, could capture the other king. */
function isOtherKingAttacked(adapter: ChessAdapterPort, side: Color): boolean {
  return adapter
    .getLegalMoves()
    .some((m) => m.captured?.type === "k" && m.piece.color === side);
}

/**
 * Whether a piece of `owner` on `square` is defended: after the best legal
 * capture of it by the other side, `owner` can legally capture back there.
 */
function isDefended(fen: string, owner: Color, square: Square): boolean {
  const attacks = canCapture(fen, other(owner), square);
  for (const capture of attacks) {
    const after = adapterFor(capture.afterFen);
    if (after && capturesOnto(after, square).length > 0) {
      return true;
    }
  }
  return false;
}

function describeMoveAction(move: Move): string | null {
  const parts: string[] = [];
  if (move.isCastling) {
    parts.push(
      move.isCastling === "kingside" ? "castles kingside" : "castles queenside"
    );
  }
  if (move.captured) {
    parts.push(`takes the ${PIECE_NAMES[move.captured.type]} on ${move.to}`);
  }
  if (move.promotion) {
    parts.push(`promotes to a ${PIECE_NAMES[move.promotion]}`);
  }
  if (move.isCheckmate) {
    return parts.length > 0
      ? `${capitalize(joinParts(parts))}, giving checkmate.`
      : "It is checkmate.";
  }
  if (move.isCheck) {
    parts.push("gives check");
  }
  if (parts.length === 0) return null;
  return `It ${joinParts(parts)}.`;
}

function joinParts(parts: readonly string[]): string {
  if (parts.length <= 1) return parts.join("");
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/**
 * What the move changes: it takes an attacked, undefended piece to a safe
 * square, or it attacks a piece worth more than the mover or an undefended
 * one. Checks are left out: the check sentence covers them.
 */
function describeChange(fen: string, move: Move): string | null {
  const mover = move.piece.color;
  const enemy = other(mover);
  if (move.isCheck || move.isCheckmate || move.isCastling) return null;

  // Escape: attacked and undefended before, and no capture on the new square.
  const threatened = canCapture(fen, enemy, move.from).length > 0;
  if (
    threatened &&
    !isDefended(fen, mover, move.from) &&
    capturesOnto(adapterFor(move.afterFen) ?? emptyAdapter(), move.to)
      .length === 0
  ) {
    return `It moves the attacked ${PIECE_NAMES[move.piece.type]} to a safe square.`;
  }

  // Attack: a legal capture the moved piece would have next move.
  const pieceType = move.promotion ?? move.piece.type;
  const after = adapterFor(withTurn(move.afterFen, mover) ?? "");
  if (!after || isOtherKingAttacked(after, mover)) return null;
  const targets = after
    .getLegalMoves()
    .filter(
      (m) =>
        m.from === move.to &&
        m.captured !== undefined &&
        m.captured.type !== "k"
    )
    .map((m) => ({
      square: m.to,
      type: m.captured!.type,
      worthMore: PIECE_VALUES[m.captured!.type] > PIECE_VALUES[pieceType],
      undefended: !isDefended(move.afterFen, enemy, m.to),
    }))
    .filter((t) => t.worthMore || t.undefended)
    .sort((a, b) => PIECE_VALUES[b.type] - PIECE_VALUES[a.type]);
  const target = targets[0];
  if (!target) return null;
  return target.worthMore
    ? `It attacks the ${PIECE_NAMES[target.type]} on ${target.square}.`
    : `It attacks the undefended ${PIECE_NAMES[target.type]} on ${target.square}.`;
}

function emptyAdapter(): ChessAdapterPort {
  return createAdapterForFen("4k3/8/8/8/8/8/8/4K3 w - - 0 1");
}

/** "+0.4", "-1.3", "0.0". */
export function formatPawns(cp: number): string {
  const pawns = cp / 100;
  const text = Math.abs(pawns).toFixed(1);
  if (text === "0.0") return "0.0";
  return `${pawns > 0 ? "+" : "-"}${text}`;
}

function evaluationAfter(
  line: ExplanationLine | undefined,
  mover: Color
): HintEvaluation | null {
  if (!line) return null;
  if (line.mate !== undefined && line.mate !== 0) {
    return {
      kind: "mate",
      winner: line.mate > 0 ? mover : other(mover),
      moves: Math.abs(line.mate),
    };
  }
  if (line.scoreCp !== undefined) {
    return {
      kind: "cp",
      value: mover === "w" ? line.scoreCp : -line.scoreCp,
    };
  }
  return null;
}

export function formatHintEvaluation(ev: HintEvaluation | null): string | null {
  if (!ev) return null;
  if (ev.kind === "mate") {
    return `${COLOR_NAMES[ev.winner]} mates in ${ev.moves}`;
  }
  return formatPawns(ev.value) === "0.0"
    ? "Even (0.0)"
    : `White ${formatPawns(ev.value)}`;
}

/** The next two moves of the line after the hinted move, numbered. */
function expectedFollowUp(afterFen: string, pv: readonly string[]): string {
  const adapter = adapterFor(afterFen);
  if (!adapter) return "";
  const fields = afterFen.trim().split(/\s+/);
  let moveNumber = Number.parseInt(fields[5] ?? "1", 10);
  if (!Number.isFinite(moveNumber) || moveNumber < 1) moveNumber = 1;
  let whiteToMove = fields[1] !== "b";
  const parts: string[] = [];
  for (const uci of pv.slice(0, 2)) {
    const input = uciToMoveInput(uci);
    if (!input) break;
    const result = adapter.makeMove(input);
    if (!result.success) break;
    if (whiteToMove) {
      parts.push(`${moveNumber}. ${result.data.san}`);
    } else {
      parts.push(
        parts.length === 0
          ? `${moveNumber}... ${result.data.san}`
          : result.data.san
      );
      moveNumber += 1;
    }
    whiteToMove = !whiteToMove;
  }
  return parts.length === 2 ? parts.join(" ") : "";
}

function describeEngine(
  move: Move,
  lines: readonly ExplanationLine[],
  onlyMove: boolean,
  evaluation: HintEvaluation | null
): string | null {
  const mover = move.piece.color;
  const best = lines[0];
  if (!best) return null;

  if (evaluation?.kind === "mate") {
    if (evaluation.winner === mover) {
      return `${COLOR_NAMES[mover]} mates in ${evaluation.moves}.`;
    }
    return `${COLOR_NAMES[evaluation.winner]} mates in ${evaluation.moves} at best; this move lasts longest.`;
  }

  if (onlyMove) {
    return "It is the only legal move.";
  }

  const second = lines[1];
  if (
    second &&
    best.mate === undefined &&
    second.mate === undefined &&
    best.scoreCp !== undefined &&
    second.scoreCp !== undefined &&
    best.scoreCp - second.scoreCp >= CLEAR_BEST_GAP_CP
  ) {
    const secondMove = second.pv[0];
    const secondSan = secondMove ? sanOf(move.beforeFen, secondMove) : null;
    if (secondSan) {
      const gap = ((best.scoreCp - second.scoreCp) / 100).toFixed(1);
      return `Clearly the best move: the next best, ${secondSan}, is about ${gap} pawns worse.`;
    }
  }

  const text = formatHintEvaluation(evaluation);
  if (!text) return null;
  const followUp = expectedFollowUp(move.afterFen, best.pv.slice(1));
  return followUp
    ? `After it the engine rates the position ${text}, expecting ${followUp}.`
    : `After it the engine rates the position ${text}.`;
}

function sanOf(fen: string, uci: string): string | null {
  const adapter = adapterFor(fen);
  const input = uciToMoveInput(uci);
  if (!adapter || !input) return null;
  const result = adapter.makeMove(input);
  return result.success ? result.data.san : null;
}

function spokenMove(move: Move): string {
  if (move.isCastling) {
    return move.isCastling === "kingside"
      ? "castle kingside"
      : "castle queenside";
  }
  const piece = PIECE_NAMES[move.piece.type];
  const action = move.captured ? "takes on" : "to";
  const promotion = move.promotion
    ? `, promoting to a ${PIECE_NAMES[move.promotion]}`
    : "";
  return `${piece} ${action} ${move.to}${promotion}`;
}

/**
 * Builds the hint's explanation: what the move does, what it changes, and
 * what the engine sees, at most one sentence each. Returns null when the
 * move is not legal in the position.
 */
export function explainMove({
  fen,
  moveUci,
  lines,
}: MoveExplanationInput): MoveExplanation | null {
  const adapter = adapterFor(fen);
  const input = uciToMoveInput(moveUci);
  if (!adapter || !input) return null;
  const onlyMove = adapter.getLegalMoves().length === 1;
  const result = adapter.makeMove(input);
  if (!result.success) return null;
  const move = result.data;

  const evaluation = evaluationAfter(lines[0], move.piece.color);
  const sentences = [
    describeMoveAction(move),
    describeChange(fen, move),
    describeEngine(move, lines, onlyMove, evaluation),
  ].filter((s): s is string => s !== null);

  return {
    san: move.san,
    spoken: spokenMove(move),
    evaluation,
    evaluationText: formatHintEvaluation(evaluation),
    sentences: sentences.slice(0, 3),
    onlyMove,
  };
}
