import React, { useRef } from "react";
import { InfoIcon, SettingsIcon } from "../../components/icons/AppIcons";
import { useFocusTrap } from "../../hooks/useFocusTrap";
import { GameActionDock, type GameActionDockProps } from "./GameActionDock";
import "./PhoneMenu.css";

export interface PhoneMenuProps {
  readonly dock: GameActionDockProps;
  readonly version: string;
  readonly onOpenSettings: () => void;
  readonly onOpenAbout: () => void;
  readonly onClose: () => void;
  /** Set only in the phone test app, whose measuring page it opens. */
  readonly onVersionTap?: (() => void) | undefined;
  /** Gets the focus back, also after a dialog opened from here closes. */
  readonly returnFocusRef: React.RefObject<HTMLElement | null>;
}

/**
 * The phone's More menu (P14-S02): the desktop's action dock without the
 * buttons that the bottom bar has, and Settings and About. An action closes
 * the menu first.
 */
export const PhoneMenu: React.FC<PhoneMenuProps> = ({
  dock,
  version,
  onOpenSettings,
  onOpenAbout,
  onClose,
  onVersionTap,
  returnFocusRef,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useFocusTrap({
    isOpen: true,
    containerRef,
    initialFocusRef: closeRef,
    onEscape: onClose,
  });

  const thenClose = (action: () => void) => () => {
    // The next dialog gives the focus back to where it was: not to this
    // menu, which is gone by then.
    returnFocusRef.current?.focus();
    onClose();
    action();
  };
  const optional = (action: (() => void) | undefined) =>
    action && thenClose(action);

  return (
    <div
      className="phone-menu-overlay"
      data-testid="phone-menu-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="phone-menu-title"
        className="phone-menu"
        data-testid="phone-menu"
      >
        <header className="phone-menu__header">
          <h2 id="phone-menu-title" className="phone-menu__title">
            ChessForge
          </h2>
          <span
            className="phone-menu__version"
            data-testid="app-version"
            onClick={onVersionTap}
          >
            {version}
          </span>
          <button
            ref={closeRef}
            type="button"
            className="phone-menu__close"
            data-testid="btn-close-phone-menu"
            aria-label="Close menu"
            onClick={onClose}
          >
            ×
          </button>
        </header>
        <div className="phone-menu__body">
          <GameActionDock
            {...dock}
            inMenu
            onNewGame={thenClose(dock.onNewGame)}
            onUndo={thenClose(dock.onUndo)}
            onOfferDraw={thenClose(dock.onOfferDraw)}
            onResign={thenClose(dock.onResign)}
            onFlipBoard={thenClose(dock.onFlipBoard)}
            onRestart={thenClose(dock.onRestart)}
            onExportPgn={thenClose(dock.onExportPgn)}
            onImportPgn={thenClose(dock.onImportPgn)}
            onOpenFen={thenClose(dock.onOpenFen)}
            onToggleMotion={thenClose(dock.onToggleMotion)}
            onViewResult={optional(dock.onViewResult)}
            onToggleBlindfold={optional(dock.onToggleBlindfold)}
            onOpenTraining={optional(dock.onOpenTraining)}
            onOpenEndgameTraining={optional(dock.onOpenEndgameTraining)}
            onOpenPuzzles={optional(dock.onOpenPuzzles)}
            onOpenLibrary={optional(dock.onOpenLibrary)}
          />
          <div className="phone-menu__app">
            <button
              type="button"
              className="btn-control game-action-dock__util-btn"
              data-testid="btn-open-settings"
              onClick={thenClose(onOpenSettings)}
            >
              <SettingsIcon size={15} />
              <span>Settings</span>
            </button>
            <button
              type="button"
              className="btn-control game-action-dock__util-btn"
              data-testid="btn-open-about"
              onClick={thenClose(onOpenAbout)}
            >
              <InfoIcon size={15} />
              <span>About</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
