import React, { useState, useRef, useCallback, useMemo } from "react";
import { useFocusTrap } from "../../hooks/useFocusTrap";
import { useOnPhone } from "../../hooks/useOnPhone";
import type { PgnTags } from "../../domain/chess/pgn";
import { PgnFileService } from "../../domain/persistence/PgnFileService";
import { getPhone } from "../../platform";
import type { PgnEval } from "../../domain/chess/pgnCommentCommands";
import { parsePgnGameTree } from "../../domain/chess/pgnTree";
import { pgnTreeHasCommands, pgnTreeHasSideLines } from "./pgnAnnotations";
import type { PgnExportOptions, PlayerConfig } from "./types";
import "./PgnExportModal.css";
import { useToast } from "../../components/toastContext";

export interface PgnExportModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onExportPgn: (
    tags?: Partial<PgnTags>,
    options?: PgnExportOptions
  ) => string;
  readonly players: {
    readonly w: PlayerConfig;
    readonly b: PlayerConfig;
  };
  readonly moveCount: number;
  readonly isGameOver: boolean;
  /** Engine evaluations after each move, from a game review; offers to write them in. */
  readonly evaluations?: readonly (PgnEval | undefined)[] | undefined;
  /** Review marks as NAGs, one per move, from a game review; offers to write them in. */
  readonly reviewMarks?: readonly (number | undefined)[] | undefined;
  readonly fileService?: PgnFileService | undefined;
}

export const PgnExportModal: React.FC<PgnExportModalProps> = ({
  isOpen,
  onClose,
  onExportPgn,
  players,
  moveCount,
  isGameOver,
  evaluations,
  reviewMarks,
  fileService: injectedFileService,
}) => {
  const [defaultFileService] = useState(() => new PgnFileService());
  const fileService = injectedFileService ?? defaultFileService;
  const { showToast } = useToast();

  const [eventName, setEventName] = useState<string>("ChessForge Match");
  // Where the game was played, by the app's own name on each device.
  const defaultSite = useOnPhone() ? "ChessForge" : "ChessForge Desktop";
  const [siteName, setSiteName] = useState<string>(defaultSite);
  const [roundNumber, setRoundNumber] = useState<string>("1");
  const [copiedFeedback, setCopiedFeedback] = useState<boolean>(false);
  const [downloadFeedback, setDownloadFeedback] = useState<boolean>(false);
  const [showTagCustomizer, setShowTagCustomizer] = useState<boolean>(false);
  const [includeEvals, setIncludeEvals] = useState<boolean>(false);
  const [plainComments, setPlainComments] = useState<boolean>(false);
  const [mainLineOnly, setMainLineOnly] = useState<boolean>(false);
  const [includeMarks, setIncludeMarks] = useState<boolean>(false);
  const canIncludeMarks =
    reviewMarks !== undefined && reviewMarks.some((nag) => nag !== undefined);
  // The export options are for one opening of the dialog: closing it sets
  // them back off, so the next game starts from the full export.
  const [wasOpen, setWasOpen] = useState<boolean>(isOpen);
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (!isOpen) {
      setIncludeEvals(false);
      setPlainComments(false);
      setMainLineOnly(false);
      setIncludeMarks(false);
    }
  }
  const canIncludeEvals =
    evaluations !== undefined &&
    evaluations.some((value) => value !== undefined);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  const { formattedPgn, hasCommands, hasSideLines } = useMemo(() => {
    if (!isOpen) {
      return { formattedPgn: "", hasCommands: false, hasSideLines: false };
    }
    const today = new Date();
    const pad = (n: number) => n.toString().padStart(2, "0");
    const dateStr = `${today.getFullYear()}.${pad(today.getMonth() + 1)}.${pad(today.getDate())}`;

    const tags: Partial<PgnTags> = {
      Event: eventName.trim() || "ChessForge Match",
      Site: siteName.trim() || defaultSite,
      Date: dateStr,
      Round: roundNumber.trim() || "1",
      White: players.w.name,
      Black: players.b.name,
    };

    const raw = onExportPgn(tags);
    // Only a game whose comments hold commands offers to leave them out.
    const parsed = parsePgnGameTree(raw);
    const withCommands = parsed.success && pgnTreeHasCommands(parsed.data);
    const withSideLines = parsed.success && pgnTreeHasSideLines(parsed.data);
    const options: PgnExportOptions = {
      ...(includeEvals && canIncludeEvals ? { evaluations } : {}),
      ...(plainComments && withCommands ? { plainComments: true } : {}),
      ...(mainLineOnly && withSideLines ? { mainLineOnly: true } : {}),
      ...(includeMarks && canIncludeMarks ? { reviewMarks } : {}),
    };
    return {
      formattedPgn:
        Object.keys(options).length > 0 ? onExportPgn(tags, options) : raw,
      hasCommands: withCommands,
      hasSideLines: withSideLines,
    };
  }, [
    defaultSite,
    isOpen,
    eventName,
    siteName,
    roundNumber,
    players,
    onExportPgn,
    includeEvals,
    canIncludeEvals,
    evaluations,
    plainComments,
    mainLineOnly,
    includeMarks,
    canIncludeMarks,
    reviewMarks,
  ]);

  // Focus trap & Escape to close
  useFocusTrap({
    isOpen,
    containerRef: modalRef,
    initialFocusRef: textareaRef,
    onEscape: onClose,
  });

  const handleCopyClipboard = useCallback(async () => {
    const success = await fileService.copyToClipboard(formattedPgn);
    if (success) {
      setCopiedFeedback(true);
      setTimeout(() => setCopiedFeedback(false), 2000);
      showToast("PGN copied to clipboard");
    }
  }, [fileService, formattedPgn, showToast]);

  const handleDownloadFile = useCallback(async () => {
    const filename = fileService.generateDefaultFilename(
      players.w.name,
      players.b.name
    );
    const outcome = await fileService.exportPgnFile(filename, formattedPgn);
    if (outcome === "failed") {
      showToast("The PGN could not be exported", { variant: "warning" });
    } else if (outcome === "started") {
      setDownloadFeedback(true);
      setTimeout(() => setDownloadFeedback(false), 2000);
      showToast("PGN exported");
    }
  }, [fileService, players, formattedPgn, showToast]);

  const handleSelectAll = useCallback(() => {
    textareaRef.current?.select();
  }, []);

  if (!isOpen) return null;

  return (
    <div
      className="pgn-modal-overlay"
      data-testid="pgn-export-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="pgn-modal pgn-modal--export"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pgn-export-modal-title"
        aria-describedby="pgn-export-modal-desc"
        data-testid="pgn-export-modal"
        ref={modalRef}
      >
        <div className="pgn-modal-header">
          <div className="pgn-modal-title-group">
            <h2 id="pgn-export-modal-title" className="pgn-modal-title">
              Export PGN
            </h2>
            <p id="pgn-export-modal-desc" className="pgn-modal-subtitle">
              Export active match to Portable Game Notation with standard Seven
              Tag Roster.
            </p>
          </div>
          <button
            type="button"
            className="pgn-modal-close-btn"
            data-testid="btn-close-pgn-export-modal"
            onClick={onClose}
            aria-label="Close dialog"
          >
            ×
          </button>
        </div>

        <div className="pgn-modal-body">
          {/* Match summary header */}
          <div className="pgn-export-summary">
            <div className="pgn-summary-match">
              <span className="pgn-player-tag pgn-player-tag--white">
                ♔ {players.w.name}
              </span>
              <span className="pgn-vs-divider">vs</span>
              <span className="pgn-player-tag pgn-player-tag--black">
                ♚ {players.b.name}
              </span>
            </div>
            <div className="pgn-summary-meta">
              <span>
                {moveCount} plies ({Math.ceil(moveCount / 2)} moves)
              </span>
              <span>·</span>
              <span>{isGameOver ? "Concluded" : "In Progress"}</span>
            </div>
          </div>

          {/* Tag Customizer Accordion */}
          <div className="pgn-customizer-toggle-row">
            <button
              type="button"
              className="pgn-customizer-toggle-btn"
              data-testid="btn-toggle-tag-customizer"
              onClick={() => setShowTagCustomizer((prev) => !prev)}
              aria-expanded={showTagCustomizer}
            >
              ⚙️{" "}
              {showTagCustomizer ? "Hide Header Tags" : "Customize Header Tags"}
            </button>
          </div>

          {showTagCustomizer && (
            <div
              className="pgn-customizer-fields"
              data-testid="pgn-customizer-fields"
            >
              <div className="pgn-customizer-row">
                <div className="pgn-customizer-field">
                  <label htmlFor="pgn-event-input" className="pgn-label">
                    Event
                  </label>
                  <input
                    id="pgn-event-input"
                    type="text"
                    className="pgn-input"
                    data-testid="input-pgn-event"
                    value={eventName}
                    onChange={(e) => setEventName(e.target.value)}
                  />
                </div>
                <div className="pgn-customizer-field">
                  <label htmlFor="pgn-round-input" className="pgn-label">
                    Round
                  </label>
                  <input
                    id="pgn-round-input"
                    type="text"
                    className="pgn-input"
                    data-testid="input-pgn-round"
                    value={roundNumber}
                    onChange={(e) => setRoundNumber(e.target.value)}
                  />
                </div>
              </div>
              <div className="pgn-customizer-field">
                <label htmlFor="pgn-site-input" className="pgn-label">
                  Site
                </label>
                <input
                  id="pgn-site-input"
                  type="text"
                  className="pgn-input"
                  data-testid="input-pgn-site"
                  value={siteName}
                  onChange={(e) => setSiteName(e.target.value)}
                />
              </div>
            </div>
          )}

          {canIncludeEvals && (
            <div className="pgn-options-group">
              <label className="pgn-checkbox-label">
                <input
                  type="checkbox"
                  data-testid="checkbox-export-evals"
                  checked={includeEvals}
                  onChange={(e) => setIncludeEvals(e.target.checked)}
                />
                <span>Include engine evaluations from the game review</span>
              </label>
            </div>
          )}

          {canIncludeMarks && (
            <div className="pgn-options-group">
              <label className="pgn-checkbox-label">
                <input
                  type="checkbox"
                  data-testid="checkbox-export-review-marks"
                  checked={includeMarks}
                  onChange={(e) => setIncludeMarks(e.target.checked)}
                />
                <span>Include the review&apos;s marks (?!, ?, ??)</span>
              </label>
            </div>
          )}

          {hasCommands && (
            <div className="pgn-options-group">
              <label className="pgn-checkbox-label">
                <input
                  type="checkbox"
                  data-testid="checkbox-export-plain-comments"
                  checked={plainComments}
                  onChange={(e) => setPlainComments(e.target.checked)}
                />
                <span>
                  Leave out clock times, evaluations and arrows written in
                  comments
                </span>
              </label>
            </div>
          )}

          {hasSideLines && (
            <div className="pgn-options-group">
              <label className="pgn-checkbox-label">
                <input
                  type="checkbox"
                  data-testid="checkbox-export-main-line"
                  checked={mainLineOnly}
                  onChange={(e) => setMainLineOnly(e.target.checked)}
                />
                <span>Leave out side lines</span>
              </label>
            </div>
          )}

          {/* PGN Text Viewer */}
          <div className="pgn-input-group">
            <div className="pgn-viewer-header">
              <label htmlFor="pgn-export-textarea" className="pgn-label">
                PGN Output:
              </label>
              <button
                type="button"
                className="pgn-text-action-btn"
                data-testid="btn-select-all-pgn"
                onClick={handleSelectAll}
              >
                Select All
              </button>
            </div>
            <textarea
              id="pgn-export-textarea"
              ref={textareaRef}
              className="pgn-textarea pgn-textarea--readonly"
              data-testid="pgn-export-textarea"
              rows={9}
              readOnly
              value={formattedPgn}
              spellCheck={false}
            />
          </div>
        </div>

        <div className="pgn-modal-footer pgn-modal-footer--export">
          <div className="pgn-export-actions-left">
            <button
              type="button"
              className="pgn-btn pgn-btn--secondary"
              data-testid="btn-copy-pgn"
              onClick={handleCopyClipboard}
            >
              {copiedFeedback ? "✓ Copied!" : "📋 Copy to Clipboard"}
            </button>
            <button
              type="button"
              className="pgn-btn pgn-btn--primary"
              data-testid="btn-download-pgn"
              onClick={() => void handleDownloadFile()}
            >
              {downloadFeedback
                ? "✓ Downloaded!"
                : getPhone()
                  ? "Share .pgn File"
                  : "💾 Download .pgn File"}
            </button>
          </div>
          <button
            type="button"
            className="pgn-btn pgn-btn--secondary"
            data-testid="btn-close-export-modal"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
