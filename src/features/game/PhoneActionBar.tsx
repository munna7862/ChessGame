import React from "react";
import {
  FlipBoardIcon,
  LightbulbIcon,
  NewGameIcon,
  UndoIcon,
} from "../../components/icons/AppIcons";
import type { DockHintProps } from "./GameActionDock";
import "./PhoneActionBar.css";

export interface PhoneActionBarProps {
  readonly canUndo: boolean;
  readonly isGameOver: boolean;
  /** No player sits at the board: Undo and Hint are left out. */
  readonly hidePlayerActions?: boolean | undefined;
  readonly hint?: DockHintProps | undefined;
  readonly onNewGame: () => void;
  readonly onUndo: () => void;
  readonly onFlipBoard: () => void;
  readonly onOpenMenu: () => void;
  readonly menuButtonRef: React.RefObject<HTMLButtonElement | null>;
}

/** The phone's bottom bar (P14-S02). Everything else is in its menu. */
export const PhoneActionBar: React.FC<PhoneActionBarProps> = ({
  canUndo,
  isGameOver,
  hidePlayerActions = false,
  hint,
  onNewGame,
  onUndo,
  onFlipBoard,
  onOpenMenu,
  menuButtonRef,
}) => {
  const showHint = hint !== undefined && !hidePlayerActions;
  return (
    <div
      role="group"
      className="phone-action-bar"
      data-testid="phone-action-bar"
      aria-label="Game controls"
    >
      <button
        type="button"
        className="phone-action-bar__btn"
        data-testid="btn-reset-game"
        onClick={onNewGame}
      >
        <NewGameIcon size={20} />
        <span>New Game</span>
      </button>
      {!hidePlayerActions && (
        <button
          type="button"
          className="phone-action-bar__btn"
          data-testid="btn-undo-move"
          onClick={onUndo}
          disabled={!canUndo || isGameOver}
        >
          <UndoIcon size={20} />
          <span>Undo</span>
        </button>
      )}
      {showHint ? (
        <button
          type="button"
          className={`phone-action-bar__btn${
            hint.shown ? " phone-action-bar__btn--on" : ""
          }`}
          data-testid="btn-hint"
          onClick={hint.onHint}
          disabled={hint.disabledReason !== null}
          title={hint.disabledReason ?? undefined}
          aria-pressed={hint.shown}
          aria-busy={hint.searching}
        >
          {hint.searching ? (
            <span
              className="game-action-dock__spinner"
              data-testid="hint-spinner"
              aria-hidden="true"
            />
          ) : (
            <LightbulbIcon size={20} />
          )}
          <span>Hint</span>
        </button>
      ) : (
        <button
          type="button"
          className="phone-action-bar__btn"
          data-testid="btn-phone-flip-board"
          onClick={onFlipBoard}
        >
          <FlipBoardIcon size={20} />
          <span>Flip</span>
        </button>
      )}
      <button
        ref={menuButtonRef}
        type="button"
        className="phone-action-bar__btn"
        data-testid="btn-open-phone-menu"
        aria-haspopup="dialog"
        onClick={onOpenMenu}
      >
        <span className="phone-action-bar__menu-icon" aria-hidden="true">
          ⋯
        </span>
        <span>More</span>
      </button>
    </div>
  );
};
