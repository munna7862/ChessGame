import {
  type ChessDomainError,
  createDomainError,
  err,
  ok,
  type Result,
} from "./errors";
import { FEN_START_POSITION } from "./fen";
import {
  formatPgnTagSection,
  parsePgnTags,
  type PgnResult,
  type PgnTags,
} from "./pgn";
import type { ChessGame } from "./ports";
import { createAdapterForFen } from "./adapters/variantAdapter";

/**
 * One move in a PGN move tree, with the alternatives to it.
 *
 * `variations` are lines that replace this move: each starts from the
 * position before this move (PGN recursive annotation variations, `( … )`).
 */
export interface PgnMoveNode {
  /** The move as written, without annotation marks (`0-0` read as `O-O`). */
  readonly san: string;
  /** Numeric annotation glyphs: `$n`, and `!`, `?`, `!!`, `??`, `!?`, `?!` as 1–6. */
  readonly nags: readonly number[];
  /** Comment written before the move (only at the start of a line). */
  readonly commentBefore?: string | undefined;
  /** Comment written after the move. */
  readonly comment?: string | undefined;
  readonly variations: readonly PgnLine[];
}

export type PgnLine = readonly PgnMoveNode[];

/** A PGN game whose move text keeps variations, comments and NAGs. */
export interface PgnGameTree {
  readonly tags: PgnTags;
  readonly result: PgnResult;
  /** Starting FEN from the `FEN` tag, when the game does not start normally. */
  readonly startingFen?: string | undefined;
  /** Comment before the first move of a game with no moves. */
  readonly gameComment?: string | undefined;
  readonly moves: PgnLine;
}

/** A move node checked against the rules, with its positions. */
export interface CheckedPgnMoveNode extends PgnMoveNode {
  /** SAN as the rules write it (check marks, disambiguation). */
  readonly san: string;
  readonly uci: string;
  readonly fenBefore: string;
  readonly fenAfter: string;
  readonly variations: readonly CheckedPgnLine[];
}

export type CheckedPgnLine = readonly CheckedPgnMoveNode[];

export interface CheckedPgnGameTree extends PgnGameTree {
  readonly moves: CheckedPgnLine;
}

/** Annotation marks and the NAG each stands for. */
export const PGN_MOVE_MARK_NAGS: Readonly<Record<string, number>> = {
  "!": 1,
  "?": 2,
  "!!": 3,
  "??": 4,
  "!?": 5,
  "?!": 6,
};

function moveMarkNag(mark: string): number | undefined {
  return Object.prototype.hasOwnProperty.call(PGN_MOVE_MARK_NAGS, mark)
    ? PGN_MOVE_MARK_NAGS[mark]
    : undefined;
}

const RESULT_TOKENS: ReadonlySet<string> = new Set([
  "1-0",
  "0-1",
  "1/2-1/2",
  "*",
]);

type Token =
  | { readonly kind: "comment"; readonly text: string }
  | { readonly kind: "open" }
  | { readonly kind: "close" }
  | { readonly kind: "nag"; readonly value: number }
  | { readonly kind: "result"; readonly value: PgnResult }
  | { readonly kind: "move"; readonly san: string; readonly nags: number[] };

function invalidPgn(message: string): Result<never, ChessDomainError> {
  return err(createDomainError("INVALID_PGN", message));
}

/**
 * Splits PGN move text into tokens. Move numbers are dropped; `%` escape
 * lines are skipped.
 */
function tokenizeMoveText(text: string): Result<Token[], ChessDomainError> {
  const tokens: Token[] = [];
  let i = 0;
  let lineStart = true;
  while (i < text.length) {
    const ch = text[i]!;
    if (ch === "\n" || ch === "\r") {
      lineStart = true;
      i++;
      continue;
    }
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (lineStart && ch === "%") {
      while (i < text.length && text[i] !== "\n") i++;
      continue;
    }
    lineStart = false;
    if (ch === "{") {
      const end = text.indexOf("}", i + 1);
      if (end < 0) {
        return invalidPgn("PGN comment '{' is never closed.");
      }
      tokens.push({
        kind: "comment",
        text: text
          .slice(i + 1, end)
          .replace(/\s+/g, " ")
          .trim(),
      });
      i = end + 1;
      continue;
    }
    if (ch === ";") {
      let end = text.indexOf("\n", i + 1);
      if (end < 0) end = text.length;
      tokens.push({ kind: "comment", text: text.slice(i + 1, end).trim() });
      i = end;
      continue;
    }
    if (ch === "(") {
      tokens.push({ kind: "open" });
      i++;
      continue;
    }
    if (ch === ")") {
      tokens.push({ kind: "close" });
      i++;
      continue;
    }
    if (ch === "}") {
      return invalidPgn("PGN comment closes with '}' but never opened.");
    }

    let end = i;
    while (end < text.length && !/[\s{}();]/.test(text[end]!)) end++;
    const word = text.slice(i, end);
    i = end;
    const wordTokens = readWord(word);
    if (!wordTokens.success) {
      return wordTokens;
    }
    tokens.push(...wordTokens.data);
  }
  return ok(tokens);
}

function readWord(word: string): Result<Token[], ChessDomainError> {
  if (RESULT_TOKENS.has(word)) {
    return ok([{ kind: "result", value: word as PgnResult }]);
  }
  const nag = /^\$(\d{1,3})$/.exec(word);
  if (nag) {
    return ok([{ kind: "nag", value: Number(nag[1]) }]);
  }
  const markNag = moveMarkNag(word);
  if (markNag !== undefined) {
    return ok([{ kind: "nag", value: markNag }]);
  }
  // Drop a move number ("12.", "12...", or attached as in "12.e4").
  const rest = word.replace(/^\d+\.+/, "");
  if (rest === "") {
    return ok([]);
  }
  if (RESULT_TOKENS.has(rest)) {
    return ok([{ kind: "result", value: rest as PgnResult }]);
  }
  const marks = /([!?]{1,2})$/.exec(rest);
  let san = marks ? rest.slice(0, -marks[1]!.length) : rest;
  const nags: number[] = [];
  if (marks) {
    const value = moveMarkNag(marks[1]!);
    if (value === undefined) {
      return invalidPgn(`Unknown annotation '${marks[1]!}' on move '${rest}'.`);
    }
    nags.push(value);
  }
  if (san === "0-0") san = "O-O";
  if (san === "0-0-0") san = "O-O-O";
  if (!/^[A-Za-z][A-Za-z0-9=+#-]*$/.test(san)) {
    return invalidPgn(`'${word}' is not a move.`);
  }
  return ok([{ kind: "move", san, nags }]);
}

interface MutableNode {
  san: string;
  nags: number[];
  commentBefore?: string;
  comment?: string;
  variations: MutableNode[][];
}

function joinComment(existing: string | undefined, text: string): string {
  if (text === "") return existing ?? "";
  return existing ? `${existing} ${text}` : text;
}

function freezeLine(line: MutableNode[]): PgnLine {
  return Object.freeze(
    line.map((node) =>
      Object.freeze({
        san: node.san,
        nags: Object.freeze([...node.nags]),
        ...(node.commentBefore ? { commentBefore: node.commentBefore } : {}),
        ...(node.comment ? { comment: node.comment } : {}),
        variations: Object.freeze(node.variations.map(freezeLine)),
      })
    )
  );
}

/**
 * Parses PGN move text (everything after the tag pairs) into a move tree.
 * Checks the structure only; use {@link checkPgnTree} to check the moves.
 */
export function parsePgnMoveTree(moveText: string): Result<
  {
    readonly moves: PgnLine;
    readonly result: PgnResult;
    readonly gameComment?: string | undefined;
  },
  ChessDomainError
> {
  const tokenized = tokenizeMoveText(moveText);
  if (!tokenized.success) {
    return tokenized;
  }
  const root: MutableNode[] = [];
  const stack: MutableNode[][] = [root];
  let pendingBefore: string | undefined;
  let gameComment: string | undefined;
  let result: PgnResult = "*";
  let ended = false;

  for (const token of tokenized.data) {
    const line = stack[stack.length - 1]!;
    if (ended) {
      if (token.kind === "comment") continue;
      return invalidPgn("PGN has moves after the game result.");
    }
    switch (token.kind) {
      case "comment": {
        const last = line[line.length - 1];
        if (last && pendingBefore === undefined) {
          last.comment = joinComment(last.comment, token.text);
        } else {
          pendingBefore = joinComment(pendingBefore, token.text);
        }
        break;
      }
      case "nag": {
        const last = line[line.length - 1];
        if (!last) {
          return invalidPgn("PGN has an annotation before any move.");
        }
        last.nags.push(token.value);
        break;
      }
      case "move": {
        const node: MutableNode = {
          san: token.san,
          nags: token.nags,
          variations: [],
        };
        if (pendingBefore) node.commentBefore = pendingBefore;
        pendingBefore = undefined;
        line.push(node);
        break;
      }
      case "open": {
        const last = line[line.length - 1];
        if (!last) {
          return invalidPgn("PGN has a variation before any move.");
        }
        if (pendingBefore !== undefined) {
          last.comment = joinComment(last.comment, pendingBefore);
          pendingBefore = undefined;
        }
        const variation: MutableNode[] = [];
        last.variations.push(variation);
        stack.push(variation);
        break;
      }
      case "close": {
        if (stack.length === 1) {
          return invalidPgn("PGN closes a variation with ')' it never opened.");
        }
        if (line.length === 0) {
          return invalidPgn("PGN has an empty variation '()'.");
        }
        if (pendingBefore !== undefined) {
          const last = line[line.length - 1]!;
          last.comment = joinComment(last.comment, pendingBefore);
          pendingBefore = undefined;
        }
        stack.pop();
        break;
      }
      case "result": {
        if (stack.length > 1) {
          return invalidPgn("PGN has a game result inside a variation.");
        }
        result = token.value;
        ended = true;
        break;
      }
    }
  }

  if (stack.length > 1) {
    return invalidPgn("PGN opens a variation with '(' it never closes.");
  }
  if (pendingBefore !== undefined) {
    const last = root[root.length - 1];
    if (last) {
      last.comment = joinComment(last.comment, pendingBefore);
    } else {
      gameComment = pendingBefore;
    }
  }

  return ok({
    moves: freezeLine(root),
    result,
    ...(gameComment ? { gameComment } : {}),
  });
}

/**
 * Parses a whole PGN (tag pairs and move text) into a game tree. The result
 * tag wins over the result at the end of the move text, as in `parsePgn`.
 */
export function parsePgnGameTree(
  pgn: string
): Result<PgnGameTree, ChessDomainError> {
  if (typeof pgn !== "string" || pgn.trim() === "") {
    return invalidPgn("PGN string cannot be empty.");
  }
  const { tags, remainingText } = parsePgnTags(pgn);
  const parsed = parsePgnMoveTree(remainingText);
  if (!parsed.success) {
    return parsed;
  }
  const tagResult = tags.Result;
  const result =
    tagResult !== undefined && RESULT_TOKENS.has(tagResult)
      ? (tagResult as PgnResult)
      : parsed.data.result;
  const startingFen =
    tags.SetUp === "1" || tags.SetUp === "true" || tags.FEN
      ? tags.FEN
      : undefined;
  if ((tags.SetUp === "1" || tags.SetUp === "true") && !tags.FEN) {
    return invalidPgn("PGN specifies SetUp '1' but is missing the FEN tag.");
  }
  return ok({
    tags,
    result,
    ...(startingFen ? { startingFen } : {}),
    ...(parsed.data.gameComment
      ? { gameComment: parsed.data.gameComment }
      : {}),
    moves: parsed.data.moves,
  });
}

function stripCheckMarks(san: string): string {
  return san.replace(/[+#]+$/, "");
}

/**
 * Plays every line of a game tree, main line and variations, and returns the
 * tree with each move's SAN as the rules write it, its UCI form and the
 * positions before and after it. Fails on the first illegal move, naming
 * where it is.
 *
 * @param createGame builds a game from a FEN; defaults to the adapter that
 * plays that position correctly, so Chess960 games (castling rights that
 * need Chess960 rules, as in an X-FEN or Shredder-FEN start) check too.
 */
export function checkPgnTree(
  tree: PgnGameTree,
  createGame: (fen: string) => ChessGame = createAdapterForFen
): Result<CheckedPgnGameTree, ChessDomainError> {
  const checkLine = (
    line: PgnLine,
    startFen: string,
    where: string
  ): Result<CheckedPgnLine, ChessDomainError> => {
    const checked: CheckedPgnMoveNode[] = [];
    let fenBefore = startFen;
    for (let i = 0; i < line.length; i++) {
      const node = line[i]!;
      let game: ChessGame;
      try {
        game = createGame(fenBefore);
      } catch (e: unknown) {
        return err(
          createDomainError(
            "INVALID_FEN",
            e instanceof Error ? e.message : "Invalid position in PGN.",
            { fen: fenBefore }
          )
        );
      }
      const wanted = stripCheckMarks(node.san);
      const match = game
        .getLegalMoves()
        .find((m) => stripCheckMarks(m.san) === wanted || m.lan === node.san);
      if (!match) {
        return err(
          createDomainError(
            "INVALID_PGN",
            `Illegal move '${node.san}' at ${where}, move ${i + 1}.`,
            { fen: fenBefore, san: node.san }
          )
        );
      }
      const played = game.makeMove({
        from: match.from,
        to: match.to,
        ...(match.promotion ? { promotion: match.promotion } : {}),
      });
      if (!played.success) {
        return played;
      }
      const variations: CheckedPgnLine[] = [];
      for (let v = 0; v < node.variations.length; v++) {
        const variation = checkLine(
          node.variations[v]!,
          fenBefore,
          `${where}, move ${i + 1}, variation ${v + 1}`
        );
        if (!variation.success) {
          return variation;
        }
        variations.push(variation.data);
      }
      const fenAfter = game.exportFen();
      checked.push(
        Object.freeze({
          ...node,
          san: played.data.san,
          uci: played.data.lan,
          fenBefore,
          fenAfter,
          variations: Object.freeze(variations),
        })
      );
      fenBefore = fenAfter;
    }
    return ok(Object.freeze(checked));
  };

  const start = tree.startingFen ?? FEN_START_POSITION;
  const moves = checkLine(tree.moves, start, "the main line");
  if (!moves.success) {
    return moves;
  }
  return ok({ ...tree, moves: moves.data });
}

/** The main line's SAN moves, ignoring variations. */
export function pgnTreeMainLine(line: PgnLine): string[] {
  return line.map((node) => node.san);
}

function escapeComment(text: string): string {
  // A '}' would end the comment early; PGN has no escape for it.
  return text.replace(/}/g, ")");
}

/**
 * Writes a move tree as PGN move text: move numbers, `$n` NAGs, `{ … }`
 * comments and `( … )` variations. Black moves after a comment or a
 * variation repeat their number (`3...`), as PGN expects.
 */
export function formatPgnMoveTree(
  line: PgnLine,
  startingFen: string = FEN_START_POSITION
): string {
  const fields = startingFen.trim().split(/\s+/);
  const startWhite = fields[1] !== "b";
  const startNumber = Math.max(1, Number.parseInt(fields[5] ?? "1", 10) || 1);
  // Plies counted from a white move numbered 1.
  const startPly = (startNumber - 1) * 2 + (startWhite ? 0 : 1);

  const writeLine = (moves: PgnLine, firstPly: number): string[] => {
    const out: string[] = [];
    let needNumber = true;
    moves.forEach((node, index) => {
      const ply = firstPly + index;
      const isWhite = ply % 2 === 0;
      const number = Math.floor(ply / 2) + 1;
      if (node.commentBefore) {
        out.push(`{${escapeComment(node.commentBefore)}}`);
        needNumber = true;
      }
      if (isWhite) {
        out.push(`${number}. ${node.san}`);
      } else if (needNumber) {
        out.push(`${number}... ${node.san}`);
      } else {
        out.push(node.san);
      }
      needNumber = false;
      for (const nag of node.nags) {
        out.push(`$${nag}`);
      }
      if (node.comment) {
        out.push(`{${escapeComment(node.comment)}}`);
        needNumber = true;
      }
      for (const variation of node.variations) {
        out.push(`(${writeLine(variation, ply).join(" ")})`);
        needNumber = true;
      }
    });
    return out;
  };

  return writeLine(line, startPly).join(" ");
}

/** Writes a game tree as a complete PGN: tags, move text and result. */
export function formatPgnGameTree(tree: PgnGameTree): string {
  const { tagSection, result } = formatPgnTagSection({
    tags: tree.tags,
    result: tree.result,
    startingFen: tree.startingFen,
  });
  const parts: string[] = [];
  if (tree.gameComment) {
    parts.push(`{${escapeComment(tree.gameComment)}}`);
  }
  const moveText = formatPgnMoveTree(
    tree.moves,
    tree.startingFen ?? FEN_START_POSITION
  );
  if (moveText) parts.push(moveText);
  parts.push(result);
  return `${tagSection}\n\n${parts.join(" ")}\n`;
}
