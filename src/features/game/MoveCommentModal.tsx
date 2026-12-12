import React, { useRef, useState } from "react";
import { useFocusTrap } from "../../hooks/useFocusTrap";
import { MAX_MOVE_COMMENT_LENGTH } from "./sideLineEditing";

export interface MoveCommentModalProps {
  /** The move the comment is for, as PGN writes it (`2... exf4`). */
  readonly moveLabel: string;
  readonly initialComment: string;
  readonly onSave: (comment: string) => void;
  readonly onCancel: () => void;
}

/**
 * Dialog to add, change or remove the comment after one move. Mount it only
 * while open, so each opening starts from the move's current comment.
 */
export const MoveCommentModal: React.FC<MoveCommentModalProps> = ({
  moveLabel,
  initialComment,
  onSave,
  onCancel,
}) => {
  const [text, setText] = useState(initialComment);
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
            Comment on {moveLabel}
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
          <label htmlFor="move-comment-input" className="confirm-message">
            Leave it empty to remove the comment.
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
          {tooLong && (
            <p role="alert" data-testid="move-comment-error">
              A comment can be at most {MAX_MOVE_COMMENT_LENGTH} characters.
            </p>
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
            onClick={() => onSave(text)}
          >
            Save
          </button>
        </footer>
      </div>
    </div>
  );
};
