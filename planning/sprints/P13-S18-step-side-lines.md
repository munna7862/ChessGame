# Phase 13 · Sprint 18: Stepping Through Side Lines

## Sprint Objective

While a side line is shown, the move list's Previous and Next buttons and the Left and Right arrow keys step through that side line instead of the main line. Previous from a line's first move goes to the move before the one it replaces (the main line, or the line it branches from). Start and Live work as before.

## Origin

BL-1103 follow-up: with side lines now added, deleted and annotated (Sprints 14 to 17), moving through them one move at a time needed the mouse on each move. Taken at the owner's direction on 2026-12-12 and claimed in #69 (Claim 22).

## Dependencies

Sprint 17 (Claim 21).

## Scope

1. `sideLineStep(tree, path, direction)` in `sideLineEditing.ts`.
2. `MoveHistoryPanel` takes `onSideLineStep` and `canStepSideLineForward`; its buttons and keys use them while a side line is shown.
3. App passes them.

## Expected Files / Areas

- `src/features/game/sideLineEditing.ts`, `MoveHistoryPanel.tsx`
- `src/App.tsx`
- `src/features/game/__tests__/stepSideLines.test.tsx` (new), `tests/e2e/step-side-lines.spec.ts` (new)
- `docs/testing/test_cases_catalog_P13_S18.md`, `docs/pull_requests/pr_P13_S18_step_side_lines.md`, `task.md`

UI only. No data, dependency, Tauri, CSP or workflow changes.

## Acceptance Criteria

- [ ] Next steps forward in the shown side line and is disabled at its end.
- [ ] Previous steps back, then to the move before the one the line replaces.
- [ ] Arrow keys do the same; Home and End go to the start and the live position.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.
