import React from "react";
import { StatusBadge } from "./StatusBadge";
import { InfoIcon, SettingsIcon, ShortcutsIcon } from "./icons/AppIcons";
import "./Header.css";

export interface HeaderProps {
  readonly onOpenSettings?: (() => void) | undefined;
  readonly onOpenShortcuts?: (() => void) | undefined;
  readonly onOpenAbout?: (() => void) | undefined;
  /** Set only in the phone test app, whose measuring page it opens. */
  readonly onVersionTap?: (() => void) | undefined;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenSettings,
  onOpenShortcuts,
  onOpenAbout,
  onVersionTap,
}) => {
  return (
    <header className="app-header" data-testid="app-header">
      <div className="app-header__brand-group">
        <span className="app-header__brand" data-testid="app-brand">
          Chess<span className="app-header__brand-accent">Forge</span>
        </span>
        <span
          className="app-header__version"
          data-testid="app-version"
          onClick={onVersionTap}
        >
          v1.5.0
        </span>
      </div>

      <div className="app-header__actions">
        <StatusBadge
          data-testid="engine-status-badge"
          label="Local Engine Ready"
          status="ready"
        />
        {onOpenShortcuts && (
          <button
            type="button"
            className="btn-control app-header__btn"
            data-testid="btn-open-shortcuts"
            onClick={onOpenShortcuts}
            aria-label="Keyboard Shortcuts (Press ? or F1)"
            title="Keyboard Shortcuts (? or F1)"
          >
            <ShortcutsIcon size={15} />
            <span>Shortcuts</span>
          </button>
        )}
        {onOpenSettings && (
          <button
            type="button"
            className="btn-control app-header__btn"
            data-testid="btn-open-settings"
            onClick={onOpenSettings}
            aria-label="Open Settings"
          >
            <SettingsIcon size={15} />
            <span>Settings</span>
          </button>
        )}
        {onOpenAbout && (
          <button
            type="button"
            className="btn-control app-header__btn"
            data-testid="btn-open-about"
            onClick={onOpenAbout}
            aria-label="About ChessForge"
            title="About ChessForge"
          >
            <InfoIcon size={15} />
            <span>About</span>
          </button>
        )}
      </div>
    </header>
  );
};
