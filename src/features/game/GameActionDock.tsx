import React from "react";
import { useOnPhone } from "../../hooks/useOnPhone";
import type { BoardOrientation } from "../board";
import {
  BlindfoldIcon,
  BoltIcon,
  ChessPawnIcon,
  DrawOfferIcon,
  ExportPgnIcon,
  FenIcon,
  FlipBoardIcon,
  ImportPgnIcon,
  LibraryIcon,
  LightbulbIcon,
  MotionIcon,
  NewGameIcon,
  ResignIcon,
  RestartIcon,
  TargetIcon,
  TrophyIcon,
  UndoIcon,
} from "../../components/icons/AppIcons";
import "./GameActionDock.css";

/** The Hint button's state (P13-S38). */
export interface DockHintProps {
  readonly onHint: () => void;
  /** Why a hint is not possible now, shown as the tooltip; null when it is. */
  readonly disabledReason: string | null;
  /** The engine is searching a requested hint. */
  readonly searching: boolean;
  /** A hint is shown for the live position. */
  readonly shown: boolean;
  /** The shown hint's explanation, when Explain hints is on. */
  readonly explanation?: string | null | undefined;
}

export interface GameActionDockProps {
  readonly orientation: BoardOrientation;
  readonly isGameOver: boolean;
  readonly canUndo: boolean;
  readonly reducedMotion: boolean;
  readonly activeResigningPlayer: string;
  readonly targetPlayerName: string;
  readonly onNewGame: () => void;
  readonly onUndo: () => void;
  readonly onOfferDraw: () => void;
  readonly onResign: () => void;
  readonly onFlipBoard: () => void;
  readonly onRestart: () => void;
  readonly onExportPgn: () => void;
  readonly onImportPgn: () => void;
  readonly onOpenFen: () => void;
  readonly onToggleMotion: () => void;
  readonly onViewResult?: (() => void) | undefined;
  /** Blindfold mode state; the toggle is shown only with onToggleBlindfold. */
  readonly blindfold?: boolean | undefined;
  readonly onToggleBlindfold?: (() => void) | undefined;
  /** Opens coordinate training; the button is shown only when provided. */
  readonly onOpenTraining?: (() => void) | undefined;
  /** Opens endgame training; the button is shown only when provided. */
  readonly onOpenEndgameTraining?: (() => void) | undefined;
  /** Opens puzzles; the button is shown only when provided. */
  readonly onOpenPuzzles?: (() => void) | undefined;
  /** Opens the game library (P13-S39); shown only when provided. */
  readonly onOpenLibrary?: (() => void) | undefined;
  /**
   * Endgame drill: Offer Draw is hidden, so a drill cannot be ended by
   * agreeing a draw with yourself.
   */
  readonly hideDrawOffer?: boolean | undefined;
  /**
   * Computer vs Computer: no player sits at the board, so Undo, Offer Draw
   * and Resign are hidden.
   */
  readonly hidePlayerActions?: boolean | undefined;
  /** The Hint button, shown after Undo when provided (Hints setting on). */
  readonly hint?: DockHintProps | undefined;
  /**
   * In the phone's More menu: New Game, Undo and Hint are left out, because
   * the phone's bottom bar has them.
   */
  readonly inMenu?: boolean | undefined;
}

function hintTitle(hint: DockHintProps): string {
  if (hint.disabledReason !== null) return hint.disabledReason;
  if (hint.searching) return "Finding a hint…";
  if (hint.shown) return hint.explanation ?? "Hide the hint (H)";
  return "Show the engine's best move (H)";
}

/**
 * Right-rail command dock grouping primary gameplay controls and secondary
 * PGN/FEN/board utilities cleanly above MoveHistoryPanel.
 */
export const GameActionDock: React.FC<GameActionDockProps> = ({
  orientation,
  isGameOver,
  canUndo,
  reducedMotion,
  activeResigningPlayer,
  targetPlayerName,
  onNewGame,
  onUndo,
  onOfferDraw,
  onResign,
  onFlipBoard,
  onRestart,
  onExportPgn,
  onImportPgn,
  onOpenFen,
  onToggleMotion,
  onViewResult,
  blindfold = false,
  onToggleBlindfold,
  onOpenTraining,
  onOpenEndgameTraining,
  onOpenPuzzles,
  onOpenLibrary,
  hidePlayerActions = false,
  hideDrawOffer = false,
  hint,
  inMenu = false,
}) => {
  const isOnPhone = useOnPhone();
  // The phone's bottom bar has Flip in the place of a missing Hint.
  const isFlipOnBottomBar = inMenu && (hint === undefined || hidePlayerActions);
  const showHint = hint !== undefined && !hidePlayerActions && !inMenu;
  const primaryCount = hidePlayerActions
    ? 1
    : 3 + (hideDrawOffer ? 0 : 1) + (showHint ? 1 : 0);
  const primaryModifier =
    primaryCount === 1
      ? "game-action-dock__primary--single"
      : primaryCount === 3
        ? "game-action-dock__primary--three"
        : primaryCount === 5
          ? "game-action-dock__primary--five"
          : "";
  return (
    <section
      className="game-action-dock"
      data-testid="game-action-dock"
      aria-label="Game Controls"
    >
      {!(inMenu && hidePlayerActions) && (
        <div
          className={`game-action-dock__primary ${primaryModifier}`}
          data-testid="game-action-dock-primary"
          role="group"
          aria-label="Primary game actions"
        >
          {!inMenu && (
            <button
              type="button"
              className="btn-control btn-control--accent game-action-dock__btn"
              data-testid="btn-reset-game"
              onClick={onNewGame}
            >
              <NewGameIcon size={14} />
              <span>New Game</span>
            </button>
          )}
          {!hidePlayerActions && (
            <>
              {!inMenu && (
                <button
                  type="button"
                  className="btn-control game-action-dock__btn"
                  data-testid="btn-undo-move"
                  onClick={onUndo}
                  disabled={!canUndo || isGameOver}
                  title={
                    isGameOver
                      ? "Cannot undo: game has concluded"
                      : "Undo last move"
                  }
                >
                  <UndoIcon size={14} />
                  <span>Undo</span>
                </button>
              )}
              {showHint && (
                <button
                  type="button"
                  className={`btn-control game-action-dock__btn game-action-dock__hint-btn${
                    hint.shown ? " game-action-dock__hint-btn--shown" : ""
                  }`}
                  data-testid="btn-hint"
                  onClick={hint.onHint}
                  disabled={hint.disabledReason !== null}
                  aria-pressed={hint.shown}
                  aria-busy={hint.searching}
                  aria-keyshortcuts="H"
                  title={hintTitle(hint)}
                >
                  {hint.searching ? (
                    <span
                      className="game-action-dock__spinner"
                      data-testid="hint-spinner"
                      aria-hidden="true"
                    />
                  ) : (
                    <LightbulbIcon size={14} />
                  )}
                  <span>Hint</span>
                </button>
              )}
              {!hideDrawOffer && (
                <button
                  type="button"
                  className="btn-control game-action-dock__btn"
                  data-testid="btn-offer-draw"
                  onClick={onOfferDraw}
                  disabled={isGameOver}
                  title={
                    isGameOver
                      ? "Game already concluded"
                      : `Offer draw to ${targetPlayerName}`
                  }
                >
                  <DrawOfferIcon size={14} />
                  <span>Offer Draw</span>
                </button>
              )}
              <button
                type="button"
                className="btn-control btn-control--danger game-action-dock__btn"
                data-testid="btn-resign-game"
                onClick={onResign}
                disabled={isGameOver}
                title={
                  isGameOver
                    ? "Game already concluded"
                    : `Resign as ${activeResigningPlayer}`
                }
              >
                <ResignIcon size={14} />
                <span>Resign</span>
              </button>
            </>
          )}
        </div>
      )}

      {isGameOver && onViewResult && (
        <button
          type="button"
          className="btn-control btn-control--accent game-action-dock__result-btn"
          data-testid="btn-view-result"
          onClick={onViewResult}
          title="View game result summary"
        >
          <TrophyIcon size={15} />
          <span>View Result</span>
        </button>
      )}

      <div
        className="game-action-dock__utilities"
        data-testid="game-action-dock-utilities"
        role="group"
        aria-label="Board and notation utilities"
      >
        {!isFlipOnBottomBar && (
          <button
            type="button"
            className="btn-control game-action-dock__util-btn"
            data-testid="btn-flip-board"
            onClick={onFlipBoard}
          >
            <FlipBoardIcon size={13} />
            <span>Flip Board ({orientation === "w" ? "White" : "Black"})</span>
          </button>
        )}
        <button
          type="button"
          className="btn-control btn-control--warning game-action-dock__util-btn"
          data-testid="btn-restart-game"
          onClick={onRestart}
          title="Restart game to initial position"
        >
          <RestartIcon size={13} />
          <span>Restart</span>
        </button>
        <button
          type="button"
          className="btn-control game-action-dock__util-btn"
          data-testid="btn-export-pgn"
          onClick={onExportPgn}
          title="Export game moves to PGN format"
        >
          <ExportPgnIcon size={13} />
          <span>Export PGN</span>
        </button>
        <button
          type="button"
          className="btn-control game-action-dock__util-btn"
          data-testid="btn-import-pgn"
          onClick={onImportPgn}
          title="Import and load game from PGN"
        >
          <ImportPgnIcon size={13} />
          <span>Import PGN</span>
        </button>
        <button
          type="button"
          className="btn-control game-action-dock__util-btn"
          data-testid="btn-fen-workflow"
          onClick={onOpenFen}
          title="Inspect, copy, or load FEN position"
        >
          <FenIcon size={13} />
          <span>FEN</span>
        </button>
        <button
          type="button"
          className="btn-control game-action-dock__util-btn"
          data-testid="btn-toggle-motion"
          onClick={onToggleMotion}
          aria-pressed={reducedMotion}
        >
          <MotionIcon size={13} />
          <span>Motion: {reducedMotion ? "Reduced" : "Standard"}</span>
        </button>
        {(onToggleBlindfold ||
          onOpenTraining ||
          onOpenEndgameTraining ||
          onOpenPuzzles ||
          onOpenLibrary) && (
          <div
            className={`game-action-dock__util-pair${
              onOpenLibrary ? " game-action-dock__util-pair--three" : ""
            }`}
          >
            {onToggleBlindfold && (
              <button
                type="button"
                className="btn-control game-action-dock__util-btn"
                data-testid="btn-toggle-blindfold"
                aria-pressed={blindfold}
                onClick={onToggleBlindfold}
                title="Hide the pieces and play from memory"
              >
                <BlindfoldIcon size={13} />
                <span>Blindfold: {blindfold ? "On" : "Off"}</span>
              </button>
            )}
            {onOpenPuzzles && (
              <button
                type="button"
                className="btn-control game-action-dock__util-btn"
                data-testid="btn-open-puzzles"
                onClick={onOpenPuzzles}
                title="Solve tactics puzzles"
              >
                <BoltIcon size={13} />
                <span>Puzzles</span>
              </button>
            )}
            {onOpenLibrary && (
              <button
                type="button"
                className="btn-control game-action-dock__util-btn"
                data-testid="btn-open-library"
                onClick={onOpenLibrary}
                aria-keyshortcuts="Control+L"
                title={
                  isOnPhone
                    ? "Your finished games"
                    : "Your finished games (Ctrl+L)"
                }
              >
                <LibraryIcon size={13} />
                <span>Library</span>
              </button>
            )}
            {onOpenTraining && (
              <button
                type="button"
                className="btn-control game-action-dock__util-btn"
                data-testid="btn-open-training"
                data-wide="true"
                onClick={onOpenTraining}
                title="Practise finding squares by their coordinates"
              >
                <TargetIcon size={13} />
                <span>Coordinate Training</span>
              </button>
            )}
            {onOpenEndgameTraining && (
              <button
                type="button"
                className="btn-control game-action-dock__util-btn"
                data-testid="btn-open-endgame-training"
                data-wide="true"
                onClick={onOpenEndgameTraining}
                title="Practise classic endgames against the engine"
              >
                <ChessPawnIcon size={13} />
                <span>Endgame Training</span>
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
