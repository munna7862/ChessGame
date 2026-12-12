# Phase 13 · Sprint 17: Move Marks

## Sprint Objective

Let the user mark a game move or a side-line move as ! ? !! ?? !? or ?! (or clear the mark), together with its comment in one "Annotate" dialog. Marks are shown in the move list, exported as PGN NAGs `$1`–`$6` and kept across a restart. Other NAGs on the move, such as a position judgement, are kept.

## Origin

BL-1103 follow-up to Sprint 16 (comments). Taken at the owner's direction on 2026-12-12 and claimed in #69 (Claim 21).

## Dependencies

Sprint 16 (Claim 20).

## Scope

1. `setMoveMarkNag`, `moveMarkNagOf`, `MOVE_MARK_NAGS` in `sideLineEditing.ts` (sharing one move-update helper with `setMoveComment`).
2. `GameSessionController.annotateMove(at, {comment, mark})`: one change for both.
3. `MoveCommentModal` gains a Mark choice and the button and title read "Annotate".

## Expected Files / Areas

- `src/features/game/sideLineEditing.ts`, `GameSessionController.ts`, `MoveCommentModal.tsx`, `MoveHistoryPanel.css`
- `src/App.tsx`
- `src/features/game/__tests__/moveMarks.test.tsx` (new), `moveComments.test.tsx` (title), `tests/e2e/move-marks.spec.ts` (new)
- `docs/testing/test_cases_catalog_P13_S17.md`, `docs/pull_requests/pr_P13_S17_move_marks.md`, `task.md`

No dependency, Tauri, CSP or workflow changes.

## Acceptance Criteria

- [ ] A mark can be set, changed and cleared on game and side-line moves; other NAGs stay.
- [ ] Marks are shown in the move list, exported as `$1`–`$6` and kept across a restart.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.
