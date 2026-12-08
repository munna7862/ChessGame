import React from "react";
import type { BoardOrientation } from "../board";
import "./GameActionDock.css";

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
}) => {
  return (
    <section
      className="game-action-dock"
      data-testid="game-action-dock"
      aria-label="Game Controls"
    >
      <div
        className="game-action-dock__primary"
        data-testid="game-action-dock-primary"
        role="group"
        aria-label="Primary game actions"
      >
        <button
          type="button"
          className="btn-control btn-control--accent game-action-dock__btn"
          data-testid="btn-reset-game"
          onClick={onNewGame}
        >
          New Game
        </button>
        <button
          type="button"
          className="btn-control game-action-dock__btn"
          data-testid="btn-undo-move"
          onClick={onUndo}
          disabled={!canUndo || isGameOver}
          title={
            isGameOver ? "Cannot undo: game has concluded" : "Undo last move"
          }
        >
          Undo
        </button>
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
          Offer Draw
        </button>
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
          Resign
        </button>
      </div>

      {isGameOver && onViewResult && (
        <button
          type="button"
          className="btn-control btn-control--accent game-action-dock__result-btn"
          data-testid="btn-view-result"
          onClick={onViewResult}
          title="View game result summary"
        >
          View Result
        </button>
      )}

      <div
        className="game-action-dock__utilities"
        data-testid="game-action-dock-utilities"
        role="group"
        aria-label="Board and notation utilities"
      >
        <button
          type="button"
          className="btn-control game-action-dock__util-btn"
          data-testid="btn-flip-board"
          onClick={onFlipBoard}
        >
          Flip Board ({orientation === "w" ? "White" : "Black"})
        </button>
        <button
          type="button"
          className="btn-control btn-control--warning game-action-dock__util-btn"
          data-testid="btn-restart-game"
          onClick={onRestart}
          title="Restart game to initial position"
        >
          Restart
        </button>
        <button
          type="button"
          className="btn-control game-action-dock__util-btn"
          data-testid="btn-export-pgn"
          onClick={onExportPgn}
          title="Export game moves to PGN format"
        >
          Export PGN
        </button>
        <button
          type="button"
          className="btn-control game-action-dock__util-btn"
          data-testid="btn-import-pgn"
          onClick={onImportPgn}
          title="Import and load game from PGN"
        >
          Import PGN
        </button>
        <button
          type="button"
          className="btn-control game-action-dock__util-btn"
          data-testid="btn-fen-workflow"
          onClick={onOpenFen}
          title="Inspect, copy, or load FEN position"
        >
          FEN
        </button>
        <button
          type="button"
          className="btn-control game-action-dock__util-btn"
          data-testid="btn-toggle-motion"
          onClick={onToggleMotion}
          aria-pressed={reducedMotion}
        >
          Motion: {reducedMotion ? "Reduced" : "Standard"}
        </button>
      </div>
    </section>
  );
};
