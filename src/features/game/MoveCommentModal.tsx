import React, { useRef, useState } from "react";
import { useFocusTrap } from "../../hooks/useFocusTrap";
import { nagSymbol } from "./pgnAnnotations";
import {
  MAX_MOVE_COMMENT_LENGTH,
  MOVE_MARK_NAGS,
  type MoveMarkNag,
} from "./sideLineEditing";

const MARK_NAMES: Readonly<Record<MoveMarkNag, string>> = {
  1: "Good move",
  2: "Mistake",
  3: "Brilliant move",
  4: "Blunder",
  5: "Interesting move",
  6: "Dubious move",
};

export interface MoveCommentModalProps {
  /** The move the comment is for, as PGN writes it (`2... exf4`). */
  readonly moveLabel: string;
  readonly initialComment: string;
  readonly initialMark: MoveMarkNag | null;
  /** Why the last save was refused; the dialog stays open with the draft. */
  readonly saveError?: string | null;
  readonly onSave: (comment: string, mark: MoveMarkNag | null) => void;
  readonly onCancel: () => void;
}

/**
 * Dialog to set one move's comment and mark (! ? !! ?? !? ?!). Mount it only
 * while open, so each opening starts from the move's current annotation.
 */
export const MoveCommentModal: React.FC<MoveCommentModalProps> = ({
  moveLabel,
  initialComment,
  initialMark,
  saveError = null,
  onSave,
  onCancel,
}) => {
  const [text, setText] = useState(initialComment);
  const [mark, setMark] = useState<MoveMarkNag | null>(initialMark);
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  useFocusTrap({
    isOpen: true,
    containerRef: dialogRef,
    initialFocusRef: inputRef,
    onEscape: onCancel,
  });
  const tooLong = text.trim().length > MAX_MOVE_COMMENT_LENGTH;

  return (
    <div
      className="modal-overlay"
      data-testid="move-comment-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        className="modal-dialog confirm-dialog confirm-dialog--info"
        role="dialog"
        aria-modal="true"
        aria-labelledby="move-comment-title"
        ref={dialogRef}
        data-testid="move-comment-modal"
      >
        <header className="modal-header confirm-header">
          <h2 id="move-comment-title" className="modal-title">
            Annotate {moveLabel}
          </h2>
          <button
            type="button"
            className="btn-close"
            onClick={onCancel}
            aria-label="Close dialog"
          >
            ×
          </button>
        </header>
        <div className="modal-body confirm-body">
          <fieldset
            className="move-mark-options"
            data-testid="move-mark-options"
          >
            <legend className="confirm-message">Mark</legend>
            <label>
              <input
                type="radio"
                name="move-mark"
                data-testid="move-mark-option-none"
                checked={mark === null}
                onChange={() => setMark(null)}
              />
              None
            </label>
            {MOVE_MARK_NAGS.map((nag) => (
              <label key={nag} title={MARK_NAMES[nag]}>
                <input
                  type="radio"
                  name="move-mark"
                  data-testid={`move-mark-option-${nag}`}
                  aria-label={`${nagSymbol(nag)} ${MARK_NAMES[nag]}`}
                  checked={mark === nag}
                  onChange={() => setMark(nag)}
                />
                {nagSymbol(nag)}
              </label>
            ))}
          </fieldset>
          <label htmlFor="move-comment-input" className="confirm-message">
            Comment. Leave it empty to remove the comment.
          </label>
          <textarea
            id="move-comment-input"
            ref={inputRef}
            className="move-comment-input"
            data-testid="move-comment-input"
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          {tooLong ? (
            <p role="alert" data-testid="move-comment-error">
              A comment can be at most {MAX_MOVE_COMMENT_LENGTH} characters.
            </p>
          ) : (
            saveError !== null && (
              <p role="alert" data-testid="move-comment-error">
                {saveError}
              </p>
            )
          )}
        </div>
        <footer className="modal-footer confirm-footer">
          <button
            type="button"
            className="btn-secondary"
            data-testid="btn-cancel-comment"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            data-testid="btn-save-comment"
            disabled={tooLong}
            onClick={() => onSave(text, mark)}
          >
            Save
          </button>
        </footer>
      </div>
    </div>
  );
};
