import React, { useRef } from "react";
import { useOnPhone } from "../hooks/useOnPhone";
import { useFocusTrap } from "../hooks/useFocusTrap";
import { EngineLicence } from "./EngineLicence";
import "./AboutModal.css";

export interface AboutModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly version?: string | undefined;
}

/**
 * Accessible modal presenting ChessForge's local-first architecture,
 * performance guardrails, and stack metadata previously shown in .hero-card.
 */
export const AboutModal: React.FC<AboutModalProps> = ({
  isOpen,
  onClose,
  version = "v1.5.0",
}) => {
  const isOnPhone = useOnPhone();
  const containerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useFocusTrap({
    isOpen,
    containerRef,
    initialFocusRef: closeButtonRef,
    onEscape: onClose,
  });

  if (!isOpen) return null;

  return (
    <div
      className="modal-overlay"
      data-testid="about-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="modal-dialog about-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-modal-title"
        ref={containerRef}
        data-testid="about-modal"
      >
        <header className="modal-header about-modal__header">
          <div className="about-modal__heading">
            <h2
              id="about-modal-title"
              className="modal-title about-modal__title"
              data-testid="app-title"
            >
              ChessForge
            </h2>
            <span
              className="about-modal__version"
              data-testid="about-modal-version"
            >
              {version}
            </span>
          </div>
          <button
            type="button"
            ref={closeButtonRef}
            className="btn-close"
            data-testid="btn-close-about"
            onClick={onClose}
            aria-label="Close about dialog"
          >
            ×
          </button>
        </header>

        <div className="about-modal__body">
          <p className="about-modal__subtitle" data-testid="hero-subtitle">
            {isOnPhone
              ? "A local-first chess app, built with Capacitor, React 19, and Stockfish 19 Lite (WebAssembly)."
              : "A high-performance, local-first chess desktop application engineered with Tauri v2, React 19, and Stockfish 19 Lite (WebAssembly)."}
          </p>

          <div className="metrics-grid" data-testid="metrics-grid">
            {isOnPhone ? (
              <div className="metric-item" data-testid="metric-permissions">
                <span className="metric-value">0</span>
                <span className="metric-label">Permissions</span>
              </div>
            ) : (
              <div className="metric-item" data-testid="metric-memory">
                <span className="metric-value">&lt; 150 MB</span>
                <span className="metric-label">Memory Footprint</span>
              </div>
            )}
            <div className="metric-item" data-testid="metric-fps">
              <span className="metric-value">60 FPS</span>
              <span className="metric-label">Render Budget</span>
            </div>
            <div className="metric-item" data-testid="metric-local">
              <span className="metric-value">100% Local</span>
              <span className="metric-label">Zero Telemetry</span>
            </div>
          </div>

          <div className="feature-list" data-testid="feature-list">
            <span className="feature-badge" data-testid="feature-tauri">
              {isOnPhone ? "Capacitor Android Shell" : "Tauri v2 Desktop Shell"}
            </span>
            <span className="feature-badge" data-testid="feature-react">
              React 19 Frontend
            </span>
            <span className="feature-badge" data-testid="feature-domain">
              Decoupled Domain
            </span>
            <span className="feature-badge" data-testid="feature-stockfish">
              Stockfish Engine Bridge
            </span>
          </div>

          <p className="about-modal__credit" data-testid="about-puzzle-credit">
            Puzzles come from the Lichess puzzle database
            (database.lichess.org), released under CC0.
          </p>

          <EngineLicence />
        </div>

        <footer className="about-modal__footer">
          <button
            type="button"
            className="btn-control btn-control--accent"
            data-testid="btn-done-about"
            onClick={onClose}
          >
            Done
          </button>
        </footer>
      </div>
    </div>
  );
};
