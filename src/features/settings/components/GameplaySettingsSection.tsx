import React from "react";
import { useSettings } from "../useSettings";

const ENGINE_LINE_OPTIONS = [0, 1, 3, 5] as const;

export const GameplaySettingsSection: React.FC = () => {
  const {
    settings,
    setShowCoordinates,
    setCoordinateStyle,
    setShowLegalMoves,
    setShowLastMove,
    setShowEvalBar,
    setEngineLines,
    setHints,
    setExplainHints,
    setSaveToLibrary,
    setLibraryIncludeCvC,
    setAutoQueen,
  } = useSettings();

  return (
    <div className="settings-section" data-testid="settings-section-gameplay">
      <div className="settings-toggle-list">
        <div className="settings-toggle-item">
          <div className="settings-toggle-text">
            <label
              htmlFor="switch-coordinates"
              className="settings-toggle-label"
            >
              Board Coordinate Labels
            </label>
            <span className="settings-toggle-desc">
              Display rank (1–8) and file (a–h) algebraic coordinates along the
              board boundaries
            </span>
          </div>
          <button
            id="switch-coordinates"
            type="button"
            role="switch"
            aria-checked={settings.showCoordinates}
            className={`toggle-switch ${settings.showCoordinates ? "toggle-switch--on" : ""}`}
            data-testid="switch-coordinates"
            onClick={() => setShowCoordinates(!settings.showCoordinates)}
          >
            <span className="toggle-handle" />
          </button>
        </div>

        <div className="settings-toggle-item">
          <div className="settings-toggle-text">
            <label className="settings-toggle-label">Coordinate Layout</label>
            <span className="settings-toggle-desc">
              Place coordinates inside corner squares or in an outer studio
              bezel frame
            </span>
          </div>
          <div
            className="settings-segmented"
            role="radiogroup"
            aria-label="Coordinate Layout"
            data-testid="coordinate-style-group"
          >
            <button
              type="button"
              role="radio"
              aria-checked={settings.coordinateStyle === "inside"}
              disabled={!settings.showCoordinates}
              className={`settings-segmented__btn ${
                settings.coordinateStyle === "inside"
                  ? "settings-segmented__btn--active"
                  : ""
              }`}
              data-testid="coordinate-style-inside"
              onClick={() => setCoordinateStyle("inside")}
            >
              Inside
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={settings.coordinateStyle === "framed"}
              disabled={!settings.showCoordinates}
              className={`settings-segmented__btn ${
                settings.coordinateStyle === "framed"
                  ? "settings-segmented__btn--active"
                  : ""
              }`}
              data-testid="coordinate-style-framed"
              onClick={() => setCoordinateStyle("framed")}
            >
              Framed
            </button>
          </div>
        </div>

        <div className="settings-toggle-item">
          <div className="settings-toggle-text">
            <label
              htmlFor="switch-legal-moves"
              className="settings-toggle-label"
            >
              Legal Move Target Markers
            </label>
            <span className="settings-toggle-desc">
              Show destination target dots and capture rings when selecting or
              focusing a piece
            </span>
          </div>
          <button
            id="switch-legal-moves"
            type="button"
            role="switch"
            aria-checked={settings.showLegalMoves}
            className={`toggle-switch ${settings.showLegalMoves ? "toggle-switch--on" : ""}`}
            data-testid="switch-legal-moves"
            onClick={() => setShowLegalMoves(!settings.showLegalMoves)}
          >
            <span className="toggle-handle" />
          </button>
        </div>

        <div className="settings-toggle-item">
          <div className="settings-toggle-text">
            <label htmlFor="switch-last-move" className="settings-toggle-label">
              Last Move Highlighting
            </label>
            <span className="settings-toggle-desc">
              Highlight the origin and destination squares of the most recently
              played move
            </span>
          </div>
          <button
            id="switch-last-move"
            type="button"
            role="switch"
            aria-checked={settings.showLastMove}
            className={`toggle-switch ${settings.showLastMove ? "toggle-switch--on" : ""}`}
            data-testid="switch-last-move"
            onClick={() => setShowLastMove(!settings.showLastMove)}
          >
            <span className="toggle-handle" />
          </button>
        </div>

        <div className="settings-toggle-item">
          <div className="settings-toggle-text">
            <label htmlFor="switch-eval-bar" className="settings-toggle-label">
              Evaluation Bar
            </label>
            <span className="settings-toggle-desc">
              Show a vertical bar beside the board with the local engine's
              assessment of the displayed position (paused while the engine
              plays its move)
            </span>
          </div>
          <button
            id="switch-eval-bar"
            type="button"
            role="switch"
            aria-checked={settings.showEvalBar}
            className={`toggle-switch ${settings.showEvalBar ? "toggle-switch--on" : ""}`}
            data-testid="switch-eval-bar"
            onClick={() => setShowEvalBar(!settings.showEvalBar)}
          >
            <span className="toggle-handle" />
          </button>
        </div>

        <div className="settings-toggle-item">
          <div className="settings-toggle-text">
            <label htmlFor="switch-hints" className="settings-toggle-label">
              Hints
            </label>
            <span className="settings-toggle-desc">
              A Hint button (H) that shows the engine&apos;s best move in your
              own games
            </span>
          </div>
          <button
            id="switch-hints"
            type="button"
            role="switch"
            aria-checked={settings.hints}
            className={`toggle-switch ${settings.hints ? "toggle-switch--on" : ""}`}
            data-testid="switch-hints"
            onClick={() => setHints(!settings.hints)}
          >
            <span className="toggle-handle" />
          </button>
        </div>

        <div className="settings-toggle-item">
          <div className="settings-toggle-text">
            <label
              htmlFor="switch-explain-hints"
              className="settings-toggle-label"
            >
              Explain Hints
            </label>
            <span className="settings-toggle-desc">
              Hover over or focus a hint to read what the move does and what the
              engine sees
            </span>
          </div>
          <button
            id="switch-explain-hints"
            type="button"
            role="switch"
            aria-checked={settings.explainHints}
            disabled={!settings.hints}
            className={`toggle-switch ${settings.explainHints ? "toggle-switch--on" : ""}`}
            data-testid="switch-explain-hints"
            onClick={() => setExplainHints(!settings.explainHints)}
          >
            <span className="toggle-handle" />
          </button>
        </div>

        <div className="settings-toggle-item">
          <div className="settings-toggle-text">
            <label
              htmlFor="switch-save-to-library"
              className="settings-toggle-label"
            >
              Save Finished Games to the Library
            </label>
            <span className="settings-toggle-desc">
              Keep each game you finish on this computer, to reopen, review and
              export later
            </span>
          </div>
          <button
            id="switch-save-to-library"
            type="button"
            role="switch"
            aria-checked={settings.saveToLibrary}
            className={`toggle-switch ${settings.saveToLibrary ? "toggle-switch--on" : ""}`}
            data-testid="switch-save-to-library"
            onClick={() => setSaveToLibrary(!settings.saveToLibrary)}
          >
            <span className="toggle-handle" />
          </button>
        </div>

        <div className="settings-toggle-item">
          <div className="settings-toggle-text">
            <label
              htmlFor="switch-library-cvc"
              className="settings-toggle-label"
            >
              Include Computer vs Computer Games
            </label>
            <span className="settings-toggle-desc">
              Also save games the computer plays against itself
            </span>
          </div>
          <button
            id="switch-library-cvc"
            type="button"
            role="switch"
            aria-checked={settings.libraryIncludeCvC}
            disabled={!settings.saveToLibrary}
            className={`toggle-switch ${settings.libraryIncludeCvC ? "toggle-switch--on" : ""}`}
            data-testid="switch-library-cvc"
            onClick={() => setLibraryIncludeCvC(!settings.libraryIncludeCvC)}
          >
            <span className="toggle-handle" />
          </button>
        </div>

        <div className="settings-toggle-item">
          <div className="settings-toggle-text">
            <span className="settings-toggle-label" id="engine-lines-label">
              Engine Lines
            </span>
            <span className="settings-toggle-desc">
              List the local engine's best continuations for the displayed
              position, with their evaluations
            </span>
          </div>
          <div
            className="settings-segmented"
            role="radiogroup"
            aria-labelledby="engine-lines-label"
            data-testid="engine-lines-group"
          >
            {ENGINE_LINE_OPTIONS.map((count) => (
              <button
                key={count}
                type="button"
                role="radio"
                aria-checked={settings.engineLines === count}
                className={`settings-segmented__btn ${
                  settings.engineLines === count
                    ? "settings-segmented__btn--active"
                    : ""
                }`}
                data-testid={`engine-lines-${count}`}
                onClick={() => setEngineLines(count)}
              >
                {count === 0 ? "Off" : count}
              </button>
            ))}
          </div>
        </div>

        <div className="settings-toggle-item">
          <div className="settings-toggle-text">
            <label
              htmlFor="switch-auto-queen"
              className="settings-toggle-label"
            >
              Auto-Queen Pawn Promotion
            </label>
            <span className="settings-toggle-desc">
              Automatically promote 8th rank pawns to Queen without showing the
              promotion dialog
            </span>
          </div>
          <button
            id="switch-auto-queen"
            type="button"
            role="switch"
            aria-checked={settings.autoQueen}
            className={`toggle-switch ${settings.autoQueen ? "toggle-switch--on" : ""}`}
            data-testid="switch-auto-queen"
            onClick={() => setAutoQueen(!settings.autoQueen)}
          >
            <span className="toggle-handle" />
          </button>
        </div>
      </div>
    </div>
  );
};
