# Phase 13 · Sprint 16: Comments on Moves

## Sprint Objective

While reviewing a game move or showing a side-line move, let the user add, change or remove the comment after that move. The comment is shown in the move list, kept on PGN export and across a restart. The live game is not changed.

## Origin

BL-1103 follow-up: imported comments were read-only, and the user's own analysis (Sprints 14 and 15) had no way to carry notes. Taken at the owner's direction on 2026-12-12 and claimed in #69 (Claim 20).

## Dependencies

Sprint 15 (Claim 19).

## Scope

1. `setMoveComment(tree, at, text)` in `sideLineEditing.ts`, with `normalizeMoveComment` (one line, trimmed; empty removes) and `MAX_MOVE_COMMENT_LENGTH` (2,000).
2. `GameSessionController.setMoveComment(at, text)`: builds a move tree for a plain game when needed.
3. `MoveCommentModal` and a "Comment" button on the review and side-line banners (not on the start position).

## Expected Files / Areas

- `src/features/game/sideLineEditing.ts`, `GameSessionController.ts`, `MoveCommentModal.tsx` (new), `SideLineView.tsx`, `MoveHistoryPanel.css`, `index.ts`
- `src/App.tsx`
- `src/features/game/__tests__/moveComments.test.tsx` (new), `tests/e2e/move-comments.spec.ts` (new)
- `docs/testing/test_cases_catalog_P13_S16.md`, `docs/pull_requests/pr_P13_S16_move_comments.md`, `task.md`

No dependency, Tauri, CSP or workflow changes. Comments are written with the existing `}` escaping, so they cannot break the PGN.

## Acceptance Criteria

- [ ] A comment can be added, changed and removed on a game move and on a side-line move.
- [ ] Comments over 2,000 characters cannot be saved.
- [ ] Comments are kept on export and across a restart; the game's moves never change.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.
