import { createChessAdapter } from "../../domain/chess/adapters/chessJsAdapter";
import {
  Chess960Adapter,
  requiresChess960Castling,
} from "../../domain/chess/adapters/chess960Adapter";
import { createVariantAdapter } from "../../domain/chess/adapters/variantAdapter";
import {
  type ChessDomainError,
  createDomainError,
  err,
  ok,
  type Result,
} from "../../domain/chess/errors";
import { parsePgn, parsePgnTags, type PgnTags } from "../../domain/chess/pgn";
import { FEN_START_POSITION } from "../../domain/chess/fen";
import { pgnCommentText } from "../../domain/chess/pgnCommentCommands";
import {
  checkPgnTree,
  formatPgnGameTree,
  parsePgnGameTree,
  type CheckedPgnGameTree,
  type CheckedPgnMoveNode,
  type PgnGameTree,
  type PgnLine,
} from "../../domain/chess/pgnTree";
import type { ChessGame } from "../../domain/chess/ports";
import { createAdapterForFen } from "../../domain/chess/adapters/variantAdapter";
import {
  addSideLineMove,
  deleteSideLineFrom,
  followHistory,
  MAX_MOVE_COMMENT_LENGTH,
  normalizeMoveComment,
  setMoveComment,
  setMoveMarkNag,
  type MoveMarkNag,
  nodeFromMove,
  treeForHistory,
  type SideLineAnchor,
  type SideLineTarget,
} from "./sideLineEditing";
import {
  mainLinePgnLine,
  pgnTreeHasCommands,
  pgnTreeHasSideLines,
  plainPgnLine,
  promoteSideLinePath,
  sideLinePathNodes,
} from "./pgnAnnotations";
import type {
  Color,
  GameStatus,
  Move,
  MoveInput,
  Piece,
  PieceType,
  Position,
  Square,
} from "../../domain/chess/types";
import { MoveInputSchema } from "../../domain/chess/types";
import { withPgnEval } from "../../domain/chess/pgnCommentCommands";
import type {
  CapturedPieces,
  GameMode,
  GameSessionConfig,
  GameSessionState,
  GameVariant,
  HintsUsed,
  IGameSessionController,
  PlayerConfig,
  PgnPreview,
  PgnExportOptions,
} from "./types";
import { NO_HINTS_USED } from "./types";
import type { TimeControl } from "../../domain/clock/types";
import {
  MAX_SAVED_PGN_ANNOTATIONS_LENGTH,
  type PersistedActiveGame,
  type PersistedClockState,
} from "../../domain/persistence/schema";

export const DEFAULT_WHITE_PLAYER: PlayerConfig = Object.freeze({
  id: "player-white",
  name: "White",
  color: "w",
  type: "human",
});

export const DEFAULT_BLACK_PLAYER: PlayerConfig = Object.freeze({
  id: "player-black",
  name: "Black",
  color: "b",
  type: "human",
});

/**
 * Derives captured pieces accurately from the complete authoritative move history.
 */
export function deriveCapturedPieces(history: readonly Move[]): CapturedPieces {
  const white: PieceType[] = [];
  const black: PieceType[] = [];

  for (const move of history) {
    if (move.captured) {
      if (move.piece.color === "w") {
        white.push(move.captured.type);
      } else {
        black.push(move.captured.type);
      }
    }
  }

  return {
    white: Object.freeze(white),
    black: Object.freeze(black),
  };
}

/**
 * Reads the rule set a PGN names in its Variant tag. Chess960 is also known
 * as Fischer Random (Fischerandom); anything else is played as standard chess.
 */
export function pgnVariant(pgn: string): GameVariant {
  const variantTag = parsePgnTags(pgn).tags.Variant ?? "";
  return /chess\s*960|fischer\s*-?\s*random|fischerandom/i.test(variantTag)
    ? "chess960"
    : "standard";
}

function lineHasAnnotations(line: PgnLine): boolean {
  return line.some(
    (node) =>
      node.variations.length > 0 ||
      node.nags.length > 0 ||
      node.comment !== undefined ||
      node.commentBefore !== undefined
  );
}

/**
 * The checked move tree of an imported PGN when it has side lines, comments
 * or NAGs and its main line is the game that was imported; otherwise null.
 */
export function annotatedPgnTree(
  pgn: string,
  history: readonly Move[]
): CheckedPgnGameTree | null {
  const parsed = parsePgnGameTree(pgn);
  if (!parsed.success) return null;
  if (
    parsed.data.gameComment === undefined &&
    !lineHasAnnotations(parsed.data.moves)
  ) {
    return null;
  }
  const checked = checkPgnTree(parsed.data);
  if (!checked.success) return null;
  const main = checked.data.moves;
  if (
    main.length !== history.length ||
    main.some((node, i) => node.san !== history[i]!.san)
  ) {
    return null;
  }
  return checked.data;
}

function positionPart(fen: string): string {
  return fen.trim().split(/\s+/).slice(0, 2).join(" ");
}

/**
 * The annotations saved with a game, when they still describe it: the game
 * has moves, starts where the saved main line starts, and its moves follow
 * that main line for as long as both last. Otherwise null.
 */
export function restoredPgnTree(
  pgn: string,
  history: readonly Move[]
): CheckedPgnGameTree | null {
  const first = history[0];
  if (!first) return null;
  const parsed = parsePgnGameTree(pgn);
  if (!parsed.success) return null;
  const checked = checkPgnTree(parsed.data);
  if (!checked.success) return null;
  const main = checked.data.moves;
  const start = main[0];
  if (
    !start ||
    positionPart(start.fenBefore) !== positionPart(first.beforeFen)
  ) {
    return null;
  }
  const follows = history.every(
    (move, i) => i >= main.length || main[i]!.san === move.san
  );
  if (!follows) return null;
  if (checked.data.gameComment === undefined && !lineHasAnnotations(main)) {
    return null;
  }
  return checked.data;
}

let sessionCounter = 0;
function generateSessionId(): string {
  sessionCounter += 1;
  return `game-session-${Date.now()}-${sessionCounter}`;
}

/** Whether a NAG is one of the move marks `!` `?` `!!` `??` `!?` `?!` ($1 to $6). */
function isMoveMarkNag(nag: number): boolean {
  return nag >= 1 && nag <= 6;
}

/**
 * Authoritative controller managing the lifecycle, moves, status, and state distribution
 * of an active chess game session.
 */
/**
 * How long a comment's own words are. PGN commands such as `[%clk]`, `[%eval]`
 * or `[%cal]` that an imported comment carries are not counted, because the
 * player cannot see or edit them.
 */
function visibleCommentLength(comment: string): number {
  return (pgnCommentText(normalizeMoveComment(comment)) ?? "").length;
}

export class GameSessionController implements IGameSessionController {
  private chessGame: ChessGame;
  private variant: GameVariant;
  private readonly facadeGame: ChessGame;
  private id: string;
  /**
   * Side lines, comments and NAGs of the last imported PGN, kept while the
   * played moves still follow its main line. Not persisted.
   */
  private pgnTree: CheckedPgnGameTree | null = null;
  private mode: GameMode;
  private players: {
    w: PlayerConfig;
    b: PlayerConfig;
  };
  private timeControl?: TimeControl | undefined;
  private startedAt: number;
  /** Hints shown in this game, per side (P13-S38). */
  private hintsUsed: HintsUsed = NO_HINTS_USED;
  /**
   * The game came from an imported PGN (or was reopened from the library):
   * it is not added to the game library when it ends (P13-S39).
   */
  private imported = false;
  private cachedState: GameSessionState | null = null;
  private readonly listeners: Set<(state: GameSessionState) => void> =
    new Set();

  constructor(config?: GameSessionConfig, chessGame?: ChessGame) {
    this.variant = config?.variant ?? "standard";
    this.chessGame =
      chessGame ?? createVariantAdapter(this.variant, config?.initialFen);
    this.id = config?.id ?? generateSessionId();
    this.mode = config?.mode ?? "human_vs_human";
    this.players = {
      w: config?.players?.w ?? { ...DEFAULT_WHITE_PLAYER },
      b: config?.players?.b ?? { ...DEFAULT_BLACK_PLAYER },
    };
    this.timeControl = config?.timeControl;
    this.startedAt = Date.now();
    this.hintsUsed = NO_HINTS_USED;

    this.facadeGame = {
      getPosition: () => this.chessGame.getPosition(),
      getPiece: (sq) => this.chessGame.getPiece(sq),
      getLegalMoves: (sq) => this.chessGame.getLegalMoves(sq),
      isLegalMove: (m) => this.chessGame.isLegalMove(m),
      makeMove: (m) => this.makeMove(m),
      undo: () => this.undo(),
      loadFen: (fen) => this.loadFen(fen),
      exportFen: () => this.exportFen(),
      importPgn: (pgn) => {
        const res = this.chessGame.importPgn(pgn);
        if (res.success) {
          this.notifyListeners();
        }
        return res;
      },
      exportPgn: (tags) => this.exportPgn(tags),
      getStatus: () => this.getStatus(),
      resign: (player) => this.resign(player),
      timeout: (player) => this.timeout(player),
      agreeDraw: () => this.agreeDraw(),
      getHistory: () => this.getHistory(),
      reset: () => this.reset(),
    };
  }

  /**
   * Counts one hint shown to `color` in this game (P13-S38). Undo does not
   * take it back.
   */
  public recordHint(color: Color): void {
    this.hintsUsed = {
      ...this.hintsUsed,
      [color]: this.hintsUsed[color] + 1,
    };
    this.notifyListeners();
  }

  /**
   * Returns a complete, immutable snapshot of the current session state.
   */
  public getState(): GameSessionState {
    if (!this.cachedState) {
      const position = this.chessGame.getPosition();
      const status = this.chessGame.getStatus();
      const moveHistory = Object.freeze(this.chessGame.getHistory());
      const capturedPieces = deriveCapturedPieces(moveHistory);
      const annotations = this.activePgnTree(moveHistory);

      this.cachedState = Object.freeze({
        id: this.id,
        mode: this.mode,
        players: {
          w: { ...this.players.w },
          b: { ...this.players.b },
        },
        position,
        turn: position.turn,
        status,
        moveHistory,
        capturedPieces,
        startedAt: this.startedAt,
        hintsUsed: this.hintsUsed,
        imported: this.imported,
        isGameOver: status.isOver,
        isCheck: status.isCheck,
        isCheckmate: status.state === "checkmate",
        timeControl: this.timeControl,
        variant: this.variant,
        ...(annotations ? { pgnAnnotations: annotations } : {}),
      });
    }

    return this.cachedState;
  }

  /**
   * The game's move tree, with its main line made to follow the moves
   * played; null when the game has none.
   */
  private activePgnTree(
    moveHistory: readonly Move[]
  ): CheckedPgnGameTree | null {
    const tree = this.pgnTree;
    if (!tree) return null;
    // Where the game took another move, the old continuation becomes a side
    // line of the move played.
    const followed = followHistory(tree, moveHistory);
    this.pgnTree = followed;
    return followed;
  }

  /**
   * Subscribes a listener callback to state updates.
   * Returns an unsubscribe function.
   */
  public subscribe(listener: (state: GameSessionState) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners(): void {
    this.cachedState = null;
    const currentState = this.getState();
    for (const listener of this.listeners) {
      try {
        listener(currentState);
      } catch (err) {
        console.error("Error in GameSessionController listener:", err);
      }
    }
  }

  /**
   * Dispatches a move to the domain.
   */
  public makeMove(move: MoveInput): Result<Move, ChessDomainError> {
    const status = this.chessGame.getStatus();
    if (status.isOver) {
      return {
        success: false,
        error: {
          code: "GAME_ALREADY_OVER",
          message: `Cannot execute move: Game has concluded with status '${status.state}'.`,
        },
      };
    }

    const result = this.chessGame.makeMove(move);
    if (result.success) {
      this.notifyListeners();
    }
    return result;
  }

  /**
   * Undoes the last move played.
   */
  public undo(): Result<Move, ChessDomainError> {
    const result = this.chessGame.undo();
    if (result.success) {
      this.notifyListeners();
    }
    return result;
  }

  /**
   * Resets the game session cleanly.
   */
  public reset(config?: Partial<GameSessionConfig>): void {
    const nextVariant = config?.variant ?? this.variant;
    if (nextVariant !== this.variant || nextVariant === "chess960") {
      if (nextVariant !== this.variant || config?.initialFen) {
        // A new rule set, or a new Chess960 start: build a fresh adapter.
        this.chessGame = createVariantAdapter(nextVariant, config?.initialFen);
        this.variant = nextVariant;
      } else {
        this.chessGame.reset();
      }
    } else if (config?.initialFen) {
      this.chessGame.loadFen(config.initialFen);
    } else {
      this.chessGame.reset();
    }

    this.id = config?.id ?? generateSessionId();
    this.mode = config?.mode ?? this.mode;
    if (config?.players?.w) {
      this.players.w = { ...config.players.w };
    }
    if (config?.players?.b) {
      this.players.b = { ...config.players.b };
    }
    if (config?.timeControl !== undefined) {
      this.timeControl = config.timeControl;
    }
    this.pgnTree = null;
    this.startedAt = Date.now();
    this.hintsUsed = NO_HINTS_USED;
    this.imported = false;
    this.notifyListeners();
  }

  /**
   * Restores a complete active game session snapshot.
   */
  public restoreSession(
    snapshot: PersistedActiveGame
  ): Result<void, ChessDomainError> {
    const snapshotVariant: GameVariant = snapshot.variant ?? "standard";
    if (snapshotVariant === "chess960") {
      const restored = restoreChess960Game(snapshot);
      if (!restored.success) {
        return restored;
      }
      this.chessGame = restored.data;
      this.variant = "chess960";
      return this.applyRestoredMetadata(snapshot);
    }
    if (this.variant !== "standard") {
      this.chessGame = createVariantAdapter("standard");
      this.variant = "standard";
    }

    let replaySuccess = false;
    if (snapshot.moveHistorySan && snapshot.moveHistorySan.length > 0) {
      try {
        const tempAdapter = createChessAdapter();
        // A game from a custom position replays from its saved start; a save
        // without one replays from the initial position, as before.
        const moveText = snapshot.moveHistorySan.join(" ");
        const pgnStr = snapshot.startFen
          ? `[SetUp "1"]\n[FEN "${snapshot.startFen}"]\n\n${moveText} *`
          : moveText;
        const importRes = tempAdapter.importPgn(pgnStr);
        if (importRes.success && tempAdapter.exportFen() === snapshot.fen) {
          this.chessGame.reset();
          this.chessGame.importPgn(pgnStr);
          replaySuccess = true;
        }
      } catch {
        replaySuccess = false;
      }
    }

    if (!replaySuccess) {
      const loadRes = this.chessGame.loadFen(snapshot.fen);
      if (!loadRes.success) {
        return loadRes;
      }
    }

    return this.applyRestoredMetadata(snapshot);
  }

  private applyRestoredMetadata(
    snapshot: PersistedActiveGame
  ): Result<void, ChessDomainError> {
    this.pgnTree = null;
    this.id = snapshot.id;
    this.mode = snapshot.mode;
    this.players = {
      w: {
        id: snapshot.players.w.id,
        name: snapshot.players.w.name,
        color: "w",
        type: snapshot.players.w.type,
        rating: snapshot.players.w.rating,
        difficulty: snapshot.players.w.difficulty,
        ...(snapshot.players.w.elo !== undefined
          ? { elo: snapshot.players.w.elo }
          : {}),
      },
      b: {
        id: snapshot.players.b.id,
        name: snapshot.players.b.name,
        color: "b",
        type: snapshot.players.b.type,
        rating: snapshot.players.b.rating,
        difficulty: snapshot.players.b.difficulty,
        ...(snapshot.players.b.elo !== undefined
          ? { elo: snapshot.players.b.elo }
          : {}),
      },
    };
    if (snapshot.clock?.timeControl) {
      const tc = snapshot.clock.timeControl;
      this.timeControl = {
        type: tc.type,
        initialMs: tc.initialMs,
        incrementMs: tc.incrementMs,
        ...(tc.label !== undefined ? { label: tc.label } : {}),
      };
    }
    this.startedAt = snapshot.startedAt;
    this.hintsUsed = snapshot.hintsUsed
      ? { w: snapshot.hintsUsed.w, b: snapshot.hintsUsed.b }
      : NO_HINTS_USED;
    this.imported = snapshot.imported === true;
    this.pgnTree =
      snapshot.pgnAnnotations !== undefined
        ? restoredPgnTree(snapshot.pgnAnnotations, this.chessGame.getHistory())
        : null;
    this.notifyListeners();
    return { success: true, data: undefined };
  }

  /**
   * Generates a persistent snapshot of the current active session.
   */
  public toSnapshot(
    userOrientation: "w" | "b",
    clockState?: PersistedClockState
  ): PersistedActiveGame {
    const state = this.getState();
    return {
      id: this.id,
      mode: this.mode,
      fen: state.position.fen,
      moveHistorySan: state.moveHistory.map((m) => m.san),
      players: {
        w: { ...this.players.w },
        b: { ...this.players.b },
      },
      clock: clockState,
      userOrientation,
      startedAt: this.startedAt,
      updatedAt: Date.now(),
      ...(this.hintsUsed.w > 0 || this.hintsUsed.b > 0
        ? { hintsUsed: { ...this.hintsUsed } }
        : {}),
      ...(this.imported ? { imported: true } : {}),
      ...this.savedPgnAnnotations(state.moveHistory),
      ...(this.variant === "chess960"
        ? {
            variant: "chess960" as const,
            ...(this.chessGame instanceof Chess960Adapter
              ? { startFen: this.chessGame.getStartFen() }
              : {}),
          }
        : standardStartFen(state.moveHistory)),
    };
  }

  /** The imported annotations to save with the game, when they fit. */
  private savedPgnAnnotations(moveHistory: readonly Move[]): {
    pgnAnnotations?: string;
  } {
    const tree = this.activePgnTree(moveHistory);
    if (!tree) return {};
    const pgn = formatPgnGameTree(tree);
    return pgn.length <= MAX_SAVED_PGN_ANNOTATIONS_LENGTH
      ? { pgnAnnotations: pgn }
      : {};
  }

  /**
   * Updates game mode and player types in-place without resetting board position or history.
   */
  public updateGameMode(
    mode: GameMode,
    players?: { w?: PlayerConfig; b?: PlayerConfig }
  ): void {
    this.mode = mode;
    if (players?.w) {
      this.players.w = { ...players.w };
    }
    if (players?.b) {
      this.players.b = { ...players.b };
    }
    this.notifyListeners();
  }

  /**
   * Player resignation.
   */
  public resign(player: Color): Result<GameStatus, ChessDomainError> {
    const result = this.chessGame.resign(player);
    if (result.success) {
      this.notifyListeners();
    }
    return result;
  }

  /**
   * Clock timeout / flag fall.
   */
  public timeout(player: Color): Result<GameStatus, ChessDomainError> {
    const result = this.chessGame.timeout(player);
    if (result.success) {
      this.notifyListeners();
    }
    return result;
  }

  /**
   * Mutual draw agreement.
   */
  public agreeDraw(): Result<GameStatus, ChessDomainError> {
    const result = this.chessGame.agreeDraw();
    if (result.success) {
      this.notifyListeners();
    }
    return result;
  }

  /**
   * Load custom FEN position.
   */
  public loadFen(fen: string): Result<void, ChessDomainError> {
    let result: Result<void, ChessDomainError>;
    if (requiresChess960Castling(fen.trim())) {
      // A position whose castling needs Chess960 rules is played as Chess960.
      try {
        this.chessGame = new Chess960Adapter(fen.trim());
        this.variant = "chess960";
        result = ok(undefined);
      } catch (e: unknown) {
        result = err(
          createDomainError(
            "INVALID_FEN",
            e instanceof Error ? e.message : "Invalid Chess960 FEN."
          )
        );
      }
    } else {
      result = this.chessGame.loadFen(fen);
    }
    if (result.success) {
      // The previous game's move tree does not belong to the new position.
      this.pgnTree = null;
      // A game from a loaded position is a new game: its own id, so the
      // library never mistakes it for the game before (P13-S39).
      this.id = generateSessionId();
      this.startedAt = Date.now();
      this.hintsUsed = NO_HINTS_USED;
      this.imported = false;
      this.notifyListeners();
    }
    return result;
  }

  /**
   * Export current FEN position.
   */
  public exportFen(): string {
    return this.chessGame.exportFen();
  }

  /**
   * Exports the game as PGN. With `evaluations`, one per move played, each
   * main-line move's comment gets that evaluation as an `[%eval]` command.
   * With `plainComments`, every `[%…]` command already in the comments is
   * left out first, in side lines too; the comments keep their own words.
   * With `mainLineOnly`, the side lines are left out and the main line keeps
   * its own comments and marks. With `reviewMarks`, one per move played, each
   * main-line move without a mark of its own gets the review's mark as a NAG.
   */
  public exportPgn(
    tags?: Partial<PgnTags>,
    options?: PgnExportOptions
  ): string {
    const pgn = this.exportPgnText(tags);
    const evaluations = options?.evaluations;
    const writeEvals =
      evaluations !== undefined &&
      evaluations.length === this.chessGame.getHistory().length &&
      evaluations.some((value) => value !== undefined);
    const plainComments = options?.plainComments === true;
    const mainLineOnly = options?.mainLineOnly === true;
    const reviewMarks = options?.reviewMarks;
    const writeMarks =
      reviewMarks !== undefined &&
      reviewMarks.length === this.chessGame.getHistory().length &&
      reviewMarks.some((nag) => nag !== undefined);
    if (!writeEvals && !plainComments && !mainLineOnly && !writeMarks) {
      return pgn;
    }
    const parsed = parsePgnGameTree(pgn);
    if (!parsed.success) {
      return pgn;
    }
    // Only a game whose comments hold a command has anything to leave out;
    // without one the export stays exactly as it was.
    const stripCommands = plainComments && pgnTreeHasCommands(parsed.data);
    const dropSideLines = mainLineOnly && pgnTreeHasSideLines(parsed.data);
    // The main line has one node per move played, so marks that fit the
    // history fit it; a parsed tree that differs leaves the export as it is.
    const addMarks =
      writeMarks && parsed.data.moves.length === reviewMarks.length;
    if (!writeEvals && !stripCommands && !dropSideLines && !addMarks) {
      return pgn;
    }
    let tree: PgnGameTree = parsed.data;
    if (dropSideLines) {
      tree = { ...tree, moves: mainLinePgnLine(tree.moves) };
    }
    if (stripCommands) {
      tree = {
        ...tree,
        gameComment: pgnCommentText(tree.gameComment),
        moves: plainPgnLine(tree.moves),
      };
    }
    if (writeEvals && tree.moves.length === evaluations.length) {
      tree = {
        ...tree,
        moves: tree.moves.map((node, i) => {
          const value = evaluations[i];
          return value === undefined
            ? node
            : { ...node, comment: withPgnEval(node.comment, value) };
        }),
      };
    }
    if (addMarks && tree.moves.length === reviewMarks.length) {
      tree = {
        ...tree,
        moves: tree.moves.map((node, i) => {
          const nag = reviewMarks[i];
          return nag === undefined || node.nags.some(isMoveMarkNag)
            ? node
            : { ...node, nags: [nag, ...node.nags] };
        }),
      };
    }
    return formatPgnGameTree(tree);
  }

  private exportPgnText(tags?: Partial<PgnTags>): string {
    const defaultTags: Partial<PgnTags> = {
      White: this.players.w.name,
      Black: this.players.b.name,
      ...tags,
    };
    const pgn = this.chessGame.exportPgn(defaultTags);
    const history = this.chessGame.getHistory();
    const tree = this.activePgnTree(history);
    if (!tree) {
      return pgn;
    }
    // The game follows the imported main line: write the moves played, with
    // the imported side lines, comments and NAGs on the moves they share.
    const base = parsePgnGameTree(pgn);
    if (!base.success || base.data.moves.length !== history.length) {
      return pgn;
    }
    const shared = Math.min(history.length, tree.moves.length);
    const moves: PgnLine = [
      ...tree.moves.slice(0, shared),
      ...base.data.moves.slice(shared),
    ];
    return formatPgnGameTree({
      ...base.data,
      moves,
      ...(tree.gameComment !== undefined
        ? { gameComment: tree.gameComment }
        : {}),
    });
  }

  /**
   * Validates a PGN string on an isolated temporary adapter and produces structured preview metadata.
   */
  public validatePgn(pgn: string): Result<PgnPreview, ChessDomainError> {
    const variant = pgnVariant(pgn);
    const tempAdapter = createVariantAdapter(variant);
    const importRes = tempAdapter.importPgn(pgn);
    if (!importRes.success) {
      return importRes;
    }

    const parseRes = parsePgn(pgn);
    const tags = parseRes.success ? parseRes.data.tags : {};
    const moves = parseRes.success ? parseRes.data.moves : [];
    const result = parseRes.success ? parseRes.data.result : "*";
    const startingFen = parseRes.success
      ? parseRes.data.startingFen
      : undefined;

    const status = tempAdapter.getStatus();
    const preview: PgnPreview = {
      tags,
      moves,
      result,
      startingFen,
      finalFen: tempAdapter.exportFen(),
      moveCount: moves.length,
      whiteName: tags.White?.trim() || "White",
      blackName: tags.Black?.trim() || "Black",
      event: tags.Event?.trim() || "Casual Game",
      date: tags.Date?.trim() || "????.??.??",
      isGameOver: status.isOver,
      statusDescription: status.description,
      variant,
    };

    return ok(preview);
  }

  /**
   * Atomically validates and replaces the active game session with an imported PGN.
   */
  public importPgnGame(
    pgn: string,
    options?: { updatePlayerNames?: boolean }
  ): Result<PgnPreview, ChessDomainError> {
    const validation = this.validatePgn(pgn);
    if (!validation.success) {
      return validation;
    }

    const preview = validation.data;

    // Apply import to authoritative domain instance. A game under another
    // rule set gets a fresh adapter, swapped in only once the import worked.
    const target =
      preview.variant === this.variant
        ? this.chessGame
        : createVariantAdapter(preview.variant);
    const importRes = target.importPgn(pgn);
    if (!importRes.success) {
      return importRes;
    }
    this.chessGame = target;
    this.variant = preview.variant;

    if (options?.updatePlayerNames !== false) {
      if (preview.tags.White && preview.tags.White.trim()) {
        this.players.w.name = preview.tags.White.trim();
      }
      if (preview.tags.Black && preview.tags.Black.trim()) {
        this.players.b.name = preview.tags.Black.trim();
      }
    }

    this.pgnTree = annotatedPgnTree(pgn, this.chessGame.getHistory());
    this.id = `session_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    this.startedAt = Date.now();
    this.hintsUsed = NO_HINTS_USED;
    this.imported = true;
    this.notifyListeners();

    return ok(preview);
  }

  /**
   * Adds the user's move, played from a reviewed main-line position or a
   * side-line move, to the game's move tree as a side line. Returns where
   * the move is: a new or existing side-line move, or the main-line move
   * when it is the one the game played.
   */
  public addSideLineMove(
    anchor: SideLineAnchor,
    input: MoveInput
  ): Result<SideLineTarget, ChessDomainError> {
    const history = this.chessGame.getHistory();
    if (anchor.kind === "main" && anchor.ply >= history.length - 1) {
      return err(
        createDomainError(
          "ILLEGAL_MOVE",
          "Side lines start from an earlier position of the game."
        )
      );
    }
    const tree = treeForHistory(
      history,
      this.activePgnTree(history),
      this.variant
    );
    let fen: string | undefined;
    if (anchor.kind === "main") {
      fen =
        anchor.ply < 0 ? history[0]?.beforeFen : history[anchor.ply]?.afterFen;
    } else {
      const nodes = sideLinePathNodes(tree, anchor.path);
      fen = nodes?.[nodes.length - 1]?.fenAfter;
    }
    if (fen === undefined) {
      return err(
        createDomainError("ILLEGAL_MOVE", "That position is not in the game.")
      );
    }
    let played: Result<Move, ChessDomainError>;
    try {
      played = createAdapterForFen(fen).makeMove(input);
    } catch (e: unknown) {
      return err(
        createDomainError(
          "INVALID_FEN",
          e instanceof Error ? e.message : "That position is invalid."
        )
      );
    }
    if (!played.success) return played;
    const edit = addSideLineMove(tree, anchor, nodeFromMove(played.data));
    if (!edit) {
      return err(
        createDomainError("ILLEGAL_MOVE", "The move could not be added.")
      );
    }
    if (edit.tree !== tree || this.pgnTree !== tree) {
      this.pgnTree = edit.tree;
      this.notifyListeners();
    }
    return ok(edit.target);
  }

  /**
   * Plays a side line as the game: the game goes back to where the line
   * starts and plays the line's moves, and the old continuation becomes a
   * side line of it, with its comments and marks. Returns the ply of the
   * side-line move that was shown, now a game move.
   */
  public promoteSideLine(path: string): Result<number, ChessDomainError> {
    const history = this.chessGame.getHistory();
    const tree = this.activePgnTree(history);
    const shown = tree ? sideLinePathNodes(tree, path) : null;
    // Promote by the exact branch at every level, so comments, marks and the
    // other side lines stay where they were, even when two lines start with
    // the same move.
    const promotedTree = tree ? promoteSideLinePath(tree, path) : null;
    const line = promotedTree?.moves;
    const startFen = history[0]?.beforeFen;
    if (!tree || !shown || !promotedTree || !line || startFen === undefined) {
      return err(
        createDomainError(
          "ILLEGAL_MOVE",
          "That side-line move is not in the game."
        )
      );
    }
    const inputs: MoveInput[] = [];
    for (const node of line) {
      const input = MoveInputSchema.safeParse({
        from: node.uci.slice(0, 2),
        to: node.uci.slice(2, 4),
        promotion: node.uci.length > 4 ? node.uci.slice(4, 5) : undefined,
      });
      if (!input.success) {
        return err(
          createDomainError(
            "ILLEGAL_MOVE",
            "The side line could not be played."
          )
        );
      }
      inputs.push(input.data);
    }
    // Check the whole line on a separate board first, so a failure changes nothing.
    try {
      const check = createAdapterForFen(startFen);
      for (const [i, input] of inputs.entries()) {
        const played = check.makeMove(input);
        if (!played.success || played.data.san !== line[i]!.san) {
          return err(
            createDomainError(
              "ILLEGAL_MOVE",
              "The side line could not be played."
            )
          );
        }
      }
    } catch (e: unknown) {
      return err(
        createDomainError(
          "INVALID_FEN",
          e instanceof Error
            ? e.message
            : "The game's start position is invalid."
        )
      );
    }
    let shared = 0;
    const common = Math.min(history.length, line.length);
    while (shared < common && history[shared]!.san === line[shared]!.san) {
      shared += 1;
    }
    for (let i = history.length; i > shared; i -= 1) {
      this.chessGame.undo();
    }
    for (const input of inputs.slice(shared)) {
      this.chessGame.makeMove(input);
    }
    this.pgnTree = promotedTree;
    this.notifyListeners();
    return ok(shown.length - 1);
  }

  /**
   * Removes a side-line move, the moves after it in its line and the lines
   * branching from them. Returns the move to show next: the one before it.
   */
  public deleteSideLine(
    path: string
  ): Result<SideLineTarget, ChessDomainError> {
    const history = this.chessGame.getHistory();
    const tree = this.activePgnTree(history);
    const edit = tree ? deleteSideLineFrom(tree, path) : null;
    if (!edit) {
      return err(
        createDomainError(
          "ILLEGAL_MOVE",
          "That side-line move is not in the game."
        )
      );
    }
    this.pgnTree = edit.tree;
    this.notifyListeners();
    return ok(edit.target);
  }

  /**
   * Sets the comment after a game move or a side-line move; an empty comment
   * removes it. Returns the changed move.
   */
  public setMoveComment(
    at: SideLineAnchor,
    text: string
  ): Result<CheckedPgnMoveNode, ChessDomainError> {
    if (visibleCommentLength(text) > MAX_MOVE_COMMENT_LENGTH) {
      return err(
        createDomainError(
          "INVALID_PGN",
          `A comment can be at most ${MAX_MOVE_COMMENT_LENGTH} characters.`
        )
      );
    }
    const history = this.chessGame.getHistory();
    const tree = treeForHistory(
      history,
      this.activePgnTree(history),
      this.variant
    );
    const edit = setMoveComment(tree, at, text);
    if (!edit) {
      return err(
        createDomainError("ILLEGAL_MOVE", "That move is not in the game.")
      );
    }
    this.pgnTree = edit.tree;
    this.notifyListeners();
    return ok(edit.node);
  }

  /**
   * Sets a move's comment and its mark (! ? !! ?? !? ?!, or none) together.
   * Returns the changed move.
   */
  public annotateMove(
    at: SideLineAnchor,
    annotation: { readonly comment: string; readonly mark: MoveMarkNag | null }
  ): Result<CheckedPgnMoveNode, ChessDomainError> {
    if (visibleCommentLength(annotation.comment) > MAX_MOVE_COMMENT_LENGTH) {
      return err(
        createDomainError(
          "INVALID_PGN",
          `A comment can be at most ${MAX_MOVE_COMMENT_LENGTH} characters.`
        )
      );
    }
    const history = this.chessGame.getHistory();
    const tree = treeForHistory(
      history,
      this.activePgnTree(history),
      this.variant
    );
    const commented = setMoveComment(tree, at, annotation.comment);
    const marked = commented
      ? setMoveMarkNag(commented.tree, at, annotation.mark)
      : null;
    if (!marked) {
      return err(
        createDomainError("ILLEGAL_MOVE", "That move is not in the game.")
      );
    }
    this.pgnTree = marked.tree;
    this.notifyListeners();
    return ok(marked.node);
  }

  public getLegalMoves(square?: Square): Move[] {
    return this.chessGame.getLegalMoves(square);
  }

  public isLegalMove(move: MoveInput): boolean {
    return this.chessGame.isLegalMove(move);
  }

  public getPiece(square: Square): Piece | null {
    return this.chessGame.getPiece(square);
  }

  public getPosition(): Position {
    return this.chessGame.getPosition();
  }

  public getStatus(): GameStatus {
    return this.chessGame.getStatus();
  }

  public getHistory(): Move[] {
    return this.chessGame.getHistory();
  }

  public getCapturedPieces(): CapturedPieces {
    return deriveCapturedPieces(this.chessGame.getHistory());
  }

  public getChessGame(): ChessGame {
    return this.facadeGame;
  }
}

/**
 * Factory helper to create a GameSessionController instance.
 */
export function createGameSession(
  config?: GameSessionConfig,
  chessGame?: ChessGame
): GameSessionController {
  return new GameSessionController(config, chessGame);
}

/**
 * The custom start of a standard game with moves, so recovery can replay them;
 * nothing for a game from the initial position or with no moves.
 */
function standardStartFen(
  history: readonly Move[]
): { startFen: string } | Record<string, never> {
  const startFen = history[0]?.beforeFen;
  return startFen !== undefined && startFen !== FEN_START_POSITION
    ? { startFen }
    : {};
}

/**
 * Rebuilds a saved Chess960 game: replays its moves from the saved start
 * position, or, when that is missing or the replay does not reach the saved
 * position, loads the saved position with no history.
 */
function restoreChess960Game(
  snapshot: PersistedActiveGame
): Result<Chess960Adapter, ChessDomainError> {
  if (snapshot.startFen && snapshot.moveHistorySan.length > 0) {
    try {
      const replay = new Chess960Adapter(snapshot.startFen);
      const pgn = [
        '[Variant "Chess960"]',
        '[SetUp "1"]',
        `[FEN "${snapshot.startFen}"]`,
        "",
        `${snapshot.moveHistorySan.join(" ")} *`,
      ].join("\n");
      const imported = replay.importPgn(pgn);
      if (imported.success && replay.exportFen() === snapshot.fen) {
        return ok(replay);
      }
    } catch {
      // Fall through to loading the saved position.
    }
  }
  try {
    return ok(new Chess960Adapter(snapshot.fen));
  } catch (e: unknown) {
    return err(
      createDomainError(
        "INVALID_FEN",
        e instanceof Error ? e.message : "Saved Chess960 position is invalid."
      )
    );
  }
}
