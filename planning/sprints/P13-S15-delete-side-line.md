# Phase 13 · Sprint 15: Delete a Side Line from the Shown Move

## Sprint Objective

While a side line is shown, let the user delete that move and everything after it in its line, with any lines branching from them. The board goes to the move before. The change is kept on export and across a restart; the live game is not changed.

## Origin

BL-1103 follow-up: with Sprint 14 the user can add side lines, so they also need to remove ones they no longer want. Taken at the owner's direction on 2026-12-12 and claimed in #69 (Claim 19).

## Dependencies

Sprint 14 (Claim 18).

## Scope

1. `deleteSideLineFrom(tree, path)` in `sideLineEditing.ts`: cuts a line from a later move, or removes the whole line when its first move is deleted; returns the move before.
2. `GameSessionController.deleteSideLine(path)`.
3. App: a "Delete from here" button on the side-line banner, with a confirmation dialog.

## Expected Files / Areas

- `src/features/game/sideLineEditing.ts`, `GameSessionController.ts`
- `src/App.tsx`
- `src/features/game/__tests__/deleteSideLine.test.tsx` (new), `tests/e2e/delete-side-line.spec.ts` (new)
- `docs/testing/test_cases_catalog_P13_S15.md`, `docs/pull_requests/pr_P13_S15_delete_side_line.md`, `task.md`

No dependency, Tauri, CSP or workflow changes.

## Acceptance Criteria

- [ ] Deleting a later move cuts the line there; deleting a first move removes the line; nested lines go back into the line they branch from.
- [ ] The app asks before deleting; Cancel changes nothing.
- [ ] The deletion is kept on export and across a restart; the game's own moves never change.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.
