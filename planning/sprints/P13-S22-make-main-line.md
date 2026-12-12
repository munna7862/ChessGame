# Phase 13 · Sprint 22: Make a Side Line the Main Line

## Sprint Objective

Let the user turn the shown side line into the game: a "Make main line" button on the side-line banner takes the game back to where the line starts and plays the line's moves. The old continuation becomes a side line of it, with its comments and marks (Sprint 19's move-tree logic).

## Origin

BL-1103 follow-up: with side lines added, annotated and kept (Sprints 14 to 19), the remaining common move-tree edit was promoting a line. Taken at the owner's direction on 2026-12-12 and claimed in #69 (Claim 26).

## Dependencies

Sprint 21 (Claim 25).

## Scope

1. `sideLineWholeLine(tree, path)` in `pgnAnnotations.ts`: the whole game through a side-line move.
2. `GameSessionController.promoteSideLine(path)`: checks the whole line on a separate board first, then undoes to the branch point, plays the line and lets `followHistory` rebuild the tree. A failure changes nothing.
3. App: "Make main line" (`btn-promote-side-line`) on the side-line banner; the board shows the promoted move, or the live position when it is the line's last move. Not offered against the computer (it would answer at once), once the game is over, or while trying moves.

## Expected Files / Areas

- `src/features/game/pgnAnnotations.ts`, `GameSessionController.ts`, `src/App.tsx`
- `src/features/game/__tests__/makeMainLine.test.tsx` (new), `tests/e2e/make-main-line.spec.ts` (new)
- `docs/testing/test_cases_catalog_P13_S22.md`, `docs/pull_requests/pr_P13_S22_make_main_line.md`, `task.md`

No dependency, Tauri, CSP or workflow changes.

## Acceptance Criteria

- [ ] Make main line plays the shown line as the game, also for nested lines.
- [ ] The old moves stay as a side line with their comments and marks; doing it again restores the game.
- [ ] Not offered against the computer, once the game is over, or while trying moves.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.
