import { Chess, type Move as ChessJsMove } from "chess.js";
import { CHESS960_STANDARD_ID, chess960StartFen } from "../chess960";
import {
  type ChessDomainError,
  createDomainError,
  err,
  ok,
  type Result,
} from "../errors";
import { validateFen } from "../fen";
import {
  formatPgn,
  parsePgnMoveTokens,
  parsePgnTags,
  type PgnResult,
  type PgnTags,
} from "../pgn";
import type { ChessAdapterPort } from "../ports";
import {
  type BoardMatrix,
  type Color,
  ColorSchema,
  FILES,
  type GameStatus,
  type Move,
  type MoveInput,
  type Piece,
  type PieceType,
  type Position,
  PROMOTION_PIECE_TYPES,
  type PromotionPieceType,
  type Square,
  isValidSquare,
  oppositeColor,
} from "../types";

/** Which side of the king a castling rook stands on. */
export type CastlingSide = "kingside" | "queenside";

/** File index (0 = a … 7 = h) of each castling rook, or null when that right is gone. */
export interface Chess960SideRights {
  readonly kingside: number | null;
  readonly queenside: number | null;
}

export interface Chess960CastlingRights {
  readonly w: Chess960SideRights;
  readonly b: Chess960SideRights;
}

interface Snapshot {
  /** FEN with the castling field set to "-": the form chess.js is loaded with. */
  readonly bareFen: string;
  readonly rights: Chess960CastlingRights;
}

interface HistoryEntry {
  readonly move: Move;
  readonly before: Snapshot;
}

type Grid = (string | null)[][];

const NO_RIGHTS: Chess960CastlingRights = {
  w: { kingside: null, queenside: null },
  b: { kingside: null, queenside: null },
};

const CASTLING_FIELD = /^(?:-|[KQkqA-Ha-h]{1,4})$/;

/**
 * Chess960 (Fischer Random) rules behind the same port as the standard game.
 *
 * chess.js does not know Chess960 castling, so this adapter keeps chess.js
 * loaded with no castling rights and adds castling, history, repetition and
 * game status itself. Castling rights are rook files, read from and written as
 * X-FEN: `K`/`Q` when the castling rook is the outermost rook on that side,
 * otherwise the rook's file letter (for example `HFhf`).
 *
 * A castling move goes from the king's square to its own rook's square (the
 * UCI_Chess960 convention), so `to` and `lan` name the rook square. makeMove
 * also accepts the king's destination (g- or c-file) when no ordinary king
 * move goes there.
 */
export class Chess960Adapter implements ChessAdapterPort {
  private chess: Chess;
  private rights: Chess960CastlingRights;
  private history: HistoryEntry[] = [];
  private repetitionKeys: string[] = [];
  private startFen: string;
  private currentTags: PgnTags = {};
  private manualStatus: GameStatus | null = null;
  private legalCache: { readonly key: string; readonly moves: Move[] } | null =
    null;

  /**
   * @param start A Chess960 position number (0–959) or an X-FEN / Shredder-FEN
   * string. Defaults to position 518, the standard set-up.
   */
  constructor(start: number | string = CHESS960_STANDARD_ID) {
    const fen = typeof start === "number" ? chess960StartFen(start) : start;
    const parsed = parseChess960Fen(fen);
    if (!parsed.success) {
      throw new Error(parsed.error.message);
    }
    this.chess = new Chess(parsed.data.bareFen);
    this.rights = parsed.data.rights;
    this.startFen = fen;
    this.repetitionKeys = [this.repetitionKey()];
  }

  /** The X-FEN this game started from (what reset() returns to). */
  public getStartFen(): string {
    return this.startFen;
  }

  /** Current castling rights as rook files. */
  public getCastlingRights(): Chess960CastlingRights {
    return this.rights;
  }

  public getPosition(): Position {
    const board: BoardMatrix = this.chess
      .board()
      .map((row) =>
        row.map((cell) =>
          cell
            ? { type: cell.type as PieceType, color: cell.color as Color }
            : null
        )
      );
    const fen = this.exportFen();
    const tokens = fen.split(" ");
    const enPassant = tokens[3] ?? "-";
    const halfmove = parseInt(tokens[4] ?? "0", 10);
    const fullmove = parseInt(tokens[5] ?? "1", 10);

    return {
      board,
      turn: this.chess.turn() as Color,
      castling: {
        w: {
          kingside: this.rights.w.kingside !== null,
          queenside: this.rights.w.queenside !== null,
        },
        b: {
          kingside: this.rights.b.kingside !== null,
          queenside: this.rights.b.queenside !== null,
        },
      },
      enPassantSquare: isValidSquare(enPassant) ? enPassant : null,
      halfmoveClock: isNaN(halfmove) ? 0 : halfmove,
      fullmoveNumber: isNaN(fullmove) ? 1 : fullmove,
      isCheck: this.chess.inCheck(),
      fen,
    };
  }

  public getPiece(square: Square): Piece | null {
    if (!isValidSquare(square)) {
      return null;
    }
    const piece = this.chess.get(square);
    if (!piece) return null;
    return { type: piece.type as PieceType, color: piece.color as Color };
  }

  public getLegalMoves(square?: Square): Move[] {
    if (square !== undefined && !isValidSquare(square)) {
      return [];
    }
    if (this.getStatus().isOver) {
      return [];
    }
    const all = this.allLegalMoves();
    return square ? all.filter((m) => m.from === square) : [...all];
  }

  public isLegalMove(move: MoveInput): boolean {
    if (!isValidSquare(move.from) || !isValidSquare(move.to)) {
      return false;
    }
    if (this.getStatus().isOver) {
      return false;
    }
    return this.findMove(move) !== null;
  }

  public makeMove(moveInput: MoveInput): Result<Move, ChessDomainError> {
    if (!isValidSquare(moveInput.from)) {
      return err(
        createDomainError(
          "INVALID_SQUARE",
          `Origin square '${moveInput.from}' is invalid.`,
          { square: moveInput.from }
        )
      );
    }
    if (!isValidSquare(moveInput.to)) {
      return err(
        createDomainError(
          "INVALID_SQUARE",
          `Destination square '${moveInput.to}' is invalid.`,
          { square: moveInput.to }
        )
      );
    }
    if (this.getStatus().isOver) {
      return err(
        createDomainError(
          "GAME_ALREADY_OVER",
          "Cannot execute move on a completed game session."
        )
      );
    }

    const piece = this.getPiece(moveInput.from);
    if (!piece) {
      return err(
        createDomainError(
          "NO_PIECE_AT_SQUARE",
          `No piece found at square ${moveInput.from}.`,
          { square: moveInput.from }
        )
      );
    }
    const turn = this.chess.turn() as Color;
    if (piece.color !== turn) {
      return err(
        createDomainError(
          "NOT_YOUR_TURN",
          `Cannot move piece belonging to opponent (${piece.color}).`,
          { expectedColor: turn, actualColor: piece.color }
        )
      );
    }

    const isPromotingMove =
      piece.type === "p" &&
      ((piece.color === "w" && moveInput.to[1] === "8") ||
        (piece.color === "b" && moveInput.to[1] === "1"));
    if (isPromotingMove) {
      if (!moveInput.promotion) {
        return err(
          createDomainError(
            "PROMOTION_REQUIRED",
            `Pawn promotion from ${moveInput.from} to ${moveInput.to} requires specifying a promotion piece ('q', 'r', 'b', 'n').`,
            { move: moveInput }
          )
        );
      }
      if (!PROMOTION_PIECE_TYPES.includes(moveInput.promotion)) {
        return err(
          createDomainError(
            "ILLEGAL_MOVE",
            `Invalid promotion piece '${moveInput.promotion}'. Eligible types are 'q', 'r', 'b', 'n'.`,
            { move: moveInput, promotion: moveInput.promotion }
          )
        );
      }
    } else if (moveInput.promotion) {
      return err(
        createDomainError(
          "ILLEGAL_MOVE",
          `Promotion piece '${moveInput.promotion}' specified for non-promotion move from ${moveInput.from} to ${moveInput.to}.`,
          { move: moveInput }
        )
      );
    }

    const move = this.findMove(moveInput);
    if (!move) {
      return err(
        createDomainError(
          "ILLEGAL_MOVE",
          `Move from ${moveInput.from} to ${moveInput.to} is illegal.`,
          { move: moveInput }
        )
      );
    }

    this.applyMove(move);
    return ok(move);
  }

  public undo(): Result<Move, ChessDomainError> {
    this.manualStatus = null;
    const entry = this.history.pop();
    if (!entry) {
      return err(
        createDomainError(
          "NO_MOVE_TO_UNDO",
          "No previous move exists in history to undo."
        )
      );
    }
    this.chess.load(entry.before.bareFen);
    this.rights = entry.before.rights;
    this.repetitionKeys.pop();
    this.legalCache = null;
    return ok(entry.move);
  }

  public loadFen(fen: string): Result<void, ChessDomainError> {
    const parsed = parseChess960Fen(fen);
    if (!parsed.success) {
      return err(parsed.error);
    }
    this.chess = new Chess(parsed.data.bareFen);
    this.rights = parsed.data.rights;
    this.startFen = fen;
    this.history = [];
    this.currentTags = {};
    this.manualStatus = null;
    this.legalCache = null;
    this.repetitionKeys = [this.repetitionKey()];
    return ok(undefined);
  }

  /** Current position as X-FEN. */
  public exportFen(): string {
    return withCastlingField(
      this.chess.fen(),
      formatCastlingField(this.rights, this.chess.fen())
    );
  }

  public importPgn(pgn: string): Result<void, ChessDomainError> {
    if (typeof pgn !== "string" || pgn.trim() === "") {
      return err(
        createDomainError("INVALID_PGN", "PGN string cannot be empty.", {
          pgn,
        })
      );
    }

    const { tags, remainingText } = parsePgnTags(pgn);
    const { moves, result: parsedResult } = parsePgnMoveTokens(remainingText);
    const result: PgnResult =
      tags.Result === "1-0" ||
      tags.Result === "0-1" ||
      tags.Result === "1/2-1/2" ||
      tags.Result === "*"
        ? tags.Result
        : parsedResult;

    if ((tags.SetUp === "1" || tags.SetUp === "true") && !tags.FEN) {
      return err(
        createDomainError(
          "INVALID_PGN",
          "PGN specifies SetUp '1' but is missing the FEN tag.",
          { tags }
        )
      );
    }

    const startFen = tags.FEN ?? chess960StartFen(CHESS960_STANDARD_ID);
    const parsedStart = parseChess960Fen(startFen);
    if (!parsedStart.success) {
      return err(parsedStart.error);
    }

    const replay = new Chess960Adapter(startFen);
    for (let i = 0; i < moves.length; i++) {
      const token = moves[i]!;
      const wanted = normalizeSan(token);
      const match = replay
        .allLegalMoves()
        .find((m) => normalizeSan(m.san) === wanted);
      if (!match) {
        return err(
          createDomainError(
            "ILLEGAL_MOVE",
            `Illegal move '${token}' encountered at ply ${i + 1} during PGN replay.`,
            { ply: i + 1, moveToken: token, fenBeforeMove: replay.exportFen() }
          )
        );
      }
      replay.applyMove(match);
    }

    let manualStatus: GameStatus | null = null;
    const naturalStatus = replay.getStatus();
    if (!naturalStatus.isOver) {
      const isCheck = replay.chess.inCheck();
      if (result === "1-0" || result === "0-1") {
        const winner: Color = result === "1-0" ? "w" : "b";
        manualStatus = {
          state: "resigned",
          isOver: true,
          winner,
          isCheck,
          inDraw: false,
          drawReason: null,
          description: `${winner === "w" ? "White" : "Black"} won by resignation or adjudication.`,
        };
      } else if (result === "1/2-1/2") {
        manualStatus = {
          state: "draw_agreement",
          isOver: true,
          winner: null,
          isCheck,
          inDraw: true,
          drawReason: "agreement",
          description: "Draw agreed by mutual consent.",
        };
      }
    }

    // Commit only after the whole game replayed cleanly.
    this.chess = replay.chess;
    this.rights = replay.rights;
    this.history = replay.history;
    this.repetitionKeys = replay.repetitionKeys;
    this.startFen = startFen;
    this.currentTags = { ...tags };
    this.manualStatus = manualStatus;
    this.legalCache = null;
    return ok(undefined);
  }

  public exportPgn(tags?: Partial<PgnTags>): string {
    const status = this.getStatus();
    let result: PgnResult = "*";
    if (status.isOver) {
      if (status.winner === "w") result = "1-0";
      else if (status.winner === "b") result = "0-1";
      else if (status.inDraw) result = "1/2-1/2";
    }

    return formatPgn({
      historySan: this.history.map((h) => h.move.san),
      tags: {
        ...this.currentTags,
        ...tags,
        Variant: "Chess960",
        SetUp: "1",
        FEN: this.startFen,
      },
      result,
      startingFen: this.startFen,
    });
  }

  public getStatus(): GameStatus {
    if (this.manualStatus) {
      return this.manualStatus;
    }

    const isCheck = this.chess.inCheck();
    const turn = this.chess.turn() as Color;
    const hasMoves = this.allLegalMoves().length > 0;

    if (!hasMoves && isCheck) {
      const winner = oppositeColor(turn);
      return {
        state: "checkmate",
        isOver: true,
        winner,
        isCheck: true,
        inDraw: false,
        drawReason: null,
        description: `Checkmate! ${winner === "w" ? "White" : "Black"} wins.`,
      };
    }
    if (!hasMoves) {
      return {
        state: "stalemate",
        isOver: true,
        winner: null,
        isCheck: false,
        inDraw: true,
        drawReason: "stalemate",
        description: "Draw by stalemate.",
      };
    }

    const key = this.repetitionKeys[this.repetitionKeys.length - 1];
    const occurrences = this.repetitionKeys.filter((k) => k === key).length;
    if (occurrences >= 3) {
      return {
        state: "draw_threefold_repetition",
        isOver: true,
        winner: null,
        isCheck,
        inDraw: true,
        drawReason: "threefold_repetition",
        description: "Draw by threefold repetition.",
      };
    }

    if (this.chess.isInsufficientMaterial()) {
      return {
        state: "draw_insufficient_material",
        isOver: true,
        winner: null,
        isCheck: false,
        inDraw: true,
        drawReason: "insufficient_material",
        description: "Draw by insufficient material.",
      };
    }

    const halfmove = parseInt(this.chess.fen().split(" ")[4] ?? "0", 10);
    if (halfmove >= 100) {
      return {
        state: "draw_fifty_moves",
        isOver: true,
        winner: null,
        isCheck,
        inDraw: true,
        drawReason: "fifty_moves",
        description: "Draw by 50-move rule.",
      };
    }

    return {
      state: "active",
      isOver: false,
      winner: null,
      isCheck,
      inDraw: false,
      drawReason: null,
      description: isCheck
        ? `${turn === "w" ? "White" : "Black"} is in check.`
        : "Game in progress.",
    };
  }

  public resign(player: Color): Result<GameStatus, ChessDomainError> {
    return this.concludeFor(player, "resigned");
  }

  public timeout(player: Color): Result<GameStatus, ChessDomainError> {
    return this.concludeFor(player, "timeout");
  }

  public agreeDraw(): Result<GameStatus, ChessDomainError> {
    if (this.getStatus().isOver) {
      return err(
        createDomainError(
          "GAME_ALREADY_OVER",
          "Cannot agree to draw on a completed game session."
        )
      );
    }
    const status: GameStatus = {
      state: "draw_agreement",
      isOver: true,
      winner: null,
      isCheck: this.chess.inCheck(),
      inDraw: true,
      drawReason: "agreement",
      description: "Draw agreed by mutual consent.",
    };
    this.manualStatus = status;
    return ok(status);
  }

  public getHistory(): Move[] {
    return this.history.map((h) => h.move);
  }

  /** Returns to this adapter's own starting position (not the standard one). */
  public reset(): void {
    const parsed = parseChess960Fen(this.startFen);
    if (!parsed.success) {
      return;
    }
    this.chess = new Chess(parsed.data.bareFen);
    this.rights = parsed.data.rights;
    this.history = [];
    this.currentTags = {};
    this.manualStatus = null;
    this.legalCache = null;
    this.repetitionKeys = [this.repetitionKey()];
  }

  private concludeFor(
    player: Color,
    state: "resigned" | "timeout"
  ): Result<GameStatus, ChessDomainError> {
    const parsedColor = ColorSchema.safeParse(player);
    if (!parsedColor.success) {
      return err(
        createDomainError(
          "INVALID_COLOR",
          `Invalid player color '${String(player)}'.`,
          { color: player }
        )
      );
    }
    if (this.getStatus().isOver) {
      return err(
        createDomainError(
          "GAME_ALREADY_OVER",
          state === "resigned"
            ? "Cannot resign a completed game session."
            : "Cannot record timeout on a completed game session."
        )
      );
    }
    const loser = parsedColor.data === "w" ? "White" : "Black";
    const winner = oppositeColor(parsedColor.data);
    const winnerName = winner === "w" ? "White" : "Black";
    const status: GameStatus = {
      state,
      isOver: true,
      winner,
      isCheck: this.chess.inCheck(),
      inDraw: false,
      drawReason: null,
      description:
        state === "resigned"
          ? `${loser} resigned. ${winnerName} wins.`
          : `${loser} ran out of time. ${winnerName} wins.`,
    };
    this.manualStatus = status;
    return ok(status);
  }

  private findMove(input: MoveInput): Move | null {
    const fromHere = this.allLegalMoves().filter((m) => m.from === input.from);
    const exact = fromHere.find(
      (m) => m.to === input.to && m.promotion === input.promotion
    );
    if (exact) {
      return exact;
    }
    // Castling by the king's destination (g- or c-file), when that square is
    // not also an ordinary king move.
    if (input.promotion) {
      return null;
    }
    const piece = this.getPiece(input.from);
    if (!piece || piece.type !== "k") {
      return null;
    }
    const backRank = piece.color === "w" ? "1" : "8";
    if (input.to[1] !== backRank) {
      return null;
    }
    const side: CastlingSide | null =
      input.to[0] === "g"
        ? "kingside"
        : input.to[0] === "c"
          ? "queenside"
          : null;
    if (!side) {
      return null;
    }
    return fromHere.find((m) => m.isCastling === side) ?? null;
  }

  private applyMove(move: Move): void {
    this.history.push({
      move,
      before: { bareFen: this.chess.fen(), rights: this.rights },
    });
    const parsed = parseChess960Fen(move.afterFen);
    if (!parsed.success) {
      // afterFen is produced by this adapter, so this cannot happen.
      throw new Error(parsed.error.message);
    }
    this.chess.load(parsed.data.bareFen);
    this.rights = parsed.data.rights;
    this.legalCache = null;
    this.repetitionKeys.push(this.repetitionKey());
  }

  private allLegalMoves(): Move[] {
    const key = `${this.chess.fen()}|${formatCastlingField(this.rights, this.chess.fen())}`;
    if (this.legalCache && this.legalCache.key === key) {
      return this.legalCache.moves;
    }
    const beforeFen = this.exportFen();
    const ordinary = (this.chess.moves({ verbose: true }) as ChessJsMove[]).map(
      (raw) => this.mapOrdinaryMove(raw, beforeFen)
    );
    const moves = [...ordinary, ...this.castlingMoves(beforeFen)];
    this.legalCache = { key, moves };
    return moves;
  }

  private mapOrdinaryMove(raw: ChessJsMove, beforeFen: string): Move {
    const color = raw.color as Color;
    const opponent = oppositeColor(color);
    const fromFile = FILES.indexOf(raw.from[0] as (typeof FILES)[number]);
    const toFile = FILES.indexOf(raw.to[0] as (typeof FILES)[number]);
    const ownBack = color === "w" ? "1" : "8";
    const theirBack = color === "w" ? "8" : "1";

    let own = this.rights[color];
    if (raw.piece === "k") {
      own = { kingside: null, queenside: null };
    } else if (raw.from[1] === ownBack) {
      own = {
        kingside: own.kingside === fromFile ? null : own.kingside,
        queenside: own.queenside === fromFile ? null : own.queenside,
      };
    }
    let theirs = this.rights[opponent];
    if (raw.captured && raw.to[1] === theirBack) {
      theirs = {
        kingside: theirs.kingside === toFile ? null : theirs.kingside,
        queenside: theirs.queenside === toFile ? null : theirs.queenside,
      };
    }
    const nextRights: Chess960CastlingRights =
      color === "w" ? { w: own, b: theirs } : { w: theirs, b: own };

    return {
      from: raw.from as Square,
      to: raw.to as Square,
      piece: { type: raw.piece as PieceType, color },
      promotion: raw.promotion
        ? (raw.promotion as PromotionPieceType)
        : undefined,
      captured: raw.captured
        ? { type: raw.captured as PieceType, color: opponent }
        : undefined,
      san: raw.san,
      lan: raw.lan,
      isEnPassant: raw.flags.includes("e") || undefined,
      isCastling: undefined,
      isCheck: /[+#]/.test(raw.san) || undefined,
      isCheckmate: raw.san.includes("#") || undefined,
      beforeFen,
      afterFen: withCastlingField(
        raw.after,
        formatCastlingField(nextRights, raw.after)
      ),
    };
  }

  private castlingMoves(beforeFen: string): Move[] {
    if (this.chess.inCheck()) {
      return [];
    }
    const color = this.chess.turn() as Color;
    const opponent = oppositeColor(color);
    const bareFen = this.chess.fen();
    const grid = fenToGrid(bareFen);
    const row = color === "w" ? 7 : 0;
    const rankChar = color === "w" ? "1" : "8";
    const kingChar = color === "w" ? "K" : "k";
    const rookChar = color === "w" ? "R" : "r";
    const kingFile = grid[row]!.indexOf(kingChar);
    if (kingFile < 0) {
      return [];
    }

    const result: Move[] = [];
    for (const side of ["kingside", "queenside"] as const) {
      const rookFile = this.rights[color][side];
      if (rookFile === null || grid[row]![rookFile] !== rookChar) {
        continue;
      }
      const kingTo = side === "kingside" ? 6 : 2;
      const rookTo = side === "kingside" ? 5 : 3;

      // Every square either piece crosses or lands on must be empty, apart
      // from the castling king and rook themselves.
      const lo = Math.min(kingFile, rookFile, kingTo, rookTo);
      const hi = Math.max(kingFile, rookFile, kingTo, rookTo);
      let blocked = false;
      for (let f = lo; f <= hi; f++) {
        if (f !== kingFile && f !== rookFile && grid[row]![f] !== null) {
          blocked = true;
          break;
        }
      }
      if (blocked) {
        continue;
      }

      // The king may not pass through or land on an attacked square.
      const step = kingTo > kingFile ? 1 : -1;
      let attacked = false;
      for (let f = kingFile + step; f !== kingTo + step; f += step) {
        if (this.chess.isAttacked(squareOf(f, rankChar), opponent)) {
          attacked = true;
          break;
        }
      }
      if (attacked) {
        continue;
      }

      const afterGrid = grid.map((r) => [...r]);
      afterGrid[row]![kingFile] = null;
      afterGrid[row]![rookFile] = null;
      afterGrid[row]![kingTo] = kingChar;
      afterGrid[row]![rookTo] = rookChar;

      const tokens = bareFen.split(" ");
      const halfmove = parseInt(tokens[4] ?? "0", 10) + 1;
      const fullmove = parseInt(tokens[5] ?? "1", 10) + (color === "b" ? 1 : 0);
      const afterBare = `${gridToPlacement(afterGrid)} ${opponent} - - ${halfmove} ${fullmove}`;

      const afterChess = new Chess(afterBare);
      // With the rook moved away, a slider may now see the king's square.
      if (afterChess.isAttacked(squareOf(kingTo, rankChar), opponent)) {
        continue;
      }

      const nextRights: Chess960CastlingRights =
        color === "w"
          ? { w: { kingside: null, queenside: null }, b: this.rights.b }
          : { w: this.rights.w, b: { kingside: null, queenside: null } };
      const givesCheck = afterChess.inCheck();
      const mates = givesCheck && afterChess.moves().length === 0;
      const base = side === "kingside" ? "O-O" : "O-O-O";
      const from = squareOf(kingFile, rankChar);
      const to = squareOf(rookFile, rankChar);

      result.push({
        from,
        to,
        piece: { type: "k", color },
        san: `${base}${mates ? "#" : givesCheck ? "+" : ""}`,
        lan: `${from}${to}`,
        isCastling: side,
        isCheck: givesCheck || undefined,
        isCheckmate: mates || undefined,
        beforeFen,
        afterFen: withCastlingField(
          afterBare,
          formatCastlingField(nextRights, afterBare)
        ),
      });
    }
    return result;
  }

  private repetitionKey(): string {
    return this.exportFen().split(" ").slice(0, 4).join(" ");
  }
}

/**
 * Factory for a Chess960 game from a position number (0–959) or an X-FEN.
 */
export function createChess960Adapter(
  start?: number | string
): ChessAdapterPort {
  return new Chess960Adapter(start);
}

/**
 * Parses an X-FEN or Shredder-FEN into a chess.js-loadable FEN (no castling)
 * and rook-file castling rights.
 */
export function parseChess960Fen(
  fen: string
): Result<
  { readonly bareFen: string; readonly rights: Chess960CastlingRights },
  ChessDomainError
> {
  const invalid = (message: string): Result<never, ChessDomainError> =>
    err(createDomainError("INVALID_FEN", message, { fen }));

  if (typeof fen !== "string" || fen.trim() === "") {
    return invalid("FEN string cannot be empty.");
  }
  const tokens = fen.trim().split(/\s+/);
  if (tokens.length !== 6) {
    return invalid(
      `Invalid FEN: must contain exactly 6 space-delimited fields, received ${tokens.length}.`
    );
  }
  const castling = tokens[2]!;
  if (!CASTLING_FIELD.test(castling)) {
    return invalid(`Invalid FEN: castling field '${castling}' is malformed.`);
  }
  const bareFen = withCastlingField(tokens.join(" "), "-");
  const validation = validateFen(bareFen);
  if (!validation.isValid) {
    return invalid(validation.error ?? "Invalid FEN.");
  }
  try {
    new Chess(bareFen);
  } catch (e: unknown) {
    return invalid(e instanceof Error ? e.message : "Invalid FEN structure.");
  }
  if (castling === "-") {
    return ok({ bareFen, rights: NO_RIGHTS });
  }

  const grid = fenToGrid(bareFen);
  const rights: Record<
    Color,
    { kingside: number | null; queenside: number | null }
  > = {
    w: { kingside: null, queenside: null },
    b: { kingside: null, queenside: null },
  };

  for (const ch of castling) {
    const color: Color = ch === ch.toUpperCase() ? "w" : "b";
    const row = grid[color === "w" ? 7 : 0]!;
    const kingChar = color === "w" ? "K" : "k";
    const rookChar = color === "w" ? "R" : "r";
    const kingFile = row.indexOf(kingChar);
    if (kingFile < 0) {
      return invalid(
        `Invalid FEN: castling right '${ch}' needs the king on its back rank.`
      );
    }

    let side: CastlingSide;
    let rookFile = -1;
    const upper = ch.toUpperCase();
    if (upper === "K") {
      side = "kingside";
      for (let f = 7; f > kingFile; f--) {
        if (row[f] === rookChar) {
          rookFile = f;
          break;
        }
      }
    } else if (upper === "Q") {
      side = "queenside";
      for (let f = 0; f < kingFile; f++) {
        if (row[f] === rookChar) {
          rookFile = f;
          break;
        }
      }
    } else {
      rookFile = upper.charCodeAt(0) - "A".charCodeAt(0);
      if (rookFile === kingFile || row[rookFile] !== rookChar) {
        return invalid(
          `Invalid FEN: castling right '${ch}' has no rook on its file.`
        );
      }
      side = rookFile > kingFile ? "kingside" : "queenside";
    }
    if (rookFile < 0) {
      return invalid(
        `Invalid FEN: castling right '${ch}' has no rook on that side of the king.`
      );
    }
    if (rights[color][side] !== null) {
      return invalid(
        `Invalid FEN: castling field '${castling}' repeats a side.`
      );
    }
    rights[color][side] = rookFile;
  }

  return ok({ bareFen, rights });
}

/**
 * True when a position's castling rights can only be played under Chess960
 * rules: a king with a castling right that is off the e-file, or a castling
 * rook that is off the a- or h-file. Any other position castles the same way
 * under both rule sets. A FEN that does not parse returns false.
 */
export function requiresChess960Castling(fen: string): boolean {
  const parsed = parseChess960Fen(fen);
  if (!parsed.success) {
    return false;
  }
  const grid = fenToGrid(parsed.data.bareFen);
  for (const color of ["w", "b"] as const) {
    const { kingside, queenside } = parsed.data.rights[color];
    if (kingside === null && queenside === null) {
      continue;
    }
    const row = grid[color === "w" ? 7 : 0]!;
    if (row.indexOf(color === "w" ? "K" : "k") !== 4) {
      return true;
    }
    if (
      (kingside !== null && kingside !== 7) ||
      (queenside !== null && queenside !== 0)
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Rewrites a FEN whose castling rights also hold under standard rules with a
 * plain `KQkq`-style castling field, so a Shredder-FEN such as `HAha` loads in
 * the standard adapter. Returns null when the FEN needs Chess960 rules or does
 * not parse.
 */
export function toStandardCastlingFen(fen: string): string | null {
  if (requiresChess960Castling(fen)) {
    return null;
  }
  const parsed = parseChess960Fen(fen);
  if (!parsed.success) {
    return null;
  }
  return withCastlingField(
    fen,
    formatCastlingField(parsed.data.rights, parsed.data.bareFen)
  );
}

/**
 * Writes castling rights as X-FEN: K/Q for the outermost rook on that side,
 * otherwise the rook's file letter.
 */
export function formatCastlingField(
  rights: Chess960CastlingRights,
  fen: string
): string {
  const grid = fenToGrid(fen);
  let out = "";
  for (const color of ["w", "b"] as const) {
    const row = grid[color === "w" ? 7 : 0]!;
    const rookChar = color === "w" ? "R" : "r";
    const k = rights[color].kingside;
    const q = rights[color].queenside;
    if (k !== null) {
      const outermost = !row.some((p, f) => f > k && p === rookChar);
      const letter = outermost ? "K" : FILES[k]!.toUpperCase();
      out += color === "w" ? letter : letter.toLowerCase();
    }
    if (q !== null) {
      const outermost = !row.some((p, f) => f < q && p === rookChar);
      const letter = outermost ? "Q" : FILES[q]!.toUpperCase();
      out += color === "w" ? letter : letter.toLowerCase();
    }
  }
  return out === "" ? "-" : out;
}

/** Strips check, mate and annotation marks so SAN tokens compare reliably. */
function normalizeSan(san: string): string {
  return san
    .replace(/[+#!?]+$/g, "")
    .replace(/^0-0-0$/, "O-O-O")
    .replace(/^0-0$/, "O-O");
}

function withCastlingField(fen: string, castling: string): string {
  const tokens = fen.trim().split(/\s+/);
  tokens[2] = castling;
  return tokens.join(" ");
}

function squareOf(file: number, rank: string): Square {
  return `${FILES[file]!}${rank}` as Square;
}

function fenToGrid(fen: string): Grid {
  const placement = fen.trim().split(/\s+/)[0] ?? "";
  return placement.split("/").map((rank) => {
    const row: (string | null)[] = [];
    for (const ch of rank) {
      if (/\d/.test(ch)) {
        for (let i = 0; i < Number(ch); i++) row.push(null);
      } else {
        row.push(ch);
      }
    }
    return row;
  });
}

function gridToPlacement(grid: Grid): string {
  return grid
    .map((row) => {
      let out = "";
      let empty = 0;
      for (const cell of row) {
        if (cell === null) {
          empty++;
        } else {
          if (empty > 0) out += String(empty);
          empty = 0;
          out += cell;
        }
      }
      if (empty > 0) out += String(empty);
      return out;
    })
    .join("/");
}
