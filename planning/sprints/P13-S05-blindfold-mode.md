# Phase 13 · Sprint 05: Blindfold Mode (v1.1 backlog BL-1109, part B)

## Sprint Objective

Let players practise visualisation by hiding the pieces on the main board while still playing normally.

## Origin

v1.1 post-release backlog `BL-1109` (training modes), taken at the owner's direction on 2026-12-12. Part A (coordinate training) is in #78.

## Dependencies

None beyond `main` after #75.

## Scope

1. `useBlindfold`: on/off and hold-to-peek, session only (not saved).
2. `BlindfoldBar` above the board while the mode is on: status, **Hold to peek** (pointer or Space/Enter held), **Show pieces**.
3. A **Blindfold** toggle in the action dock's utilities.
4. Pieces are hidden with CSS (`visibility: hidden`) on the main board only, the drag ghost included. Squares, highlights, move history and screen-reader labels are unchanged, so clicking, dragging and keyboard play still work.

## Expected Files / Areas

- `src/features/blindfold/` (new)
- `src/features/game/GameActionDock.tsx` / `.css` (optional toggle)
- `src/components/icons/AppIcons.tsx` (`BlindfoldIcon`)
- `src/App.tsx` (wiring)
- `tests/e2e/blindfold-mode.spec.ts` (new)
- `docs/testing/test_cases_catalog_P13_S05.md`, `docs/pull_requests/pr_P13_S05_blindfold_mode.md`, `task.md`

No dependency, Tauri, CSP or workflow changes. Nothing is persisted.

## Acceptance Criteria

- [ ] The dock toggle hides every piece on the main board and shows the blindfold bar.
- [ ] Moves can still be played with pieces hidden.
- [ ] Holding Peek shows the pieces; releasing hides them again.
- [ ] Screen-reader square labels still name the pieces.
- [ ] The mode is off on every new launch.
- [ ] No overflow at 1200×800.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.
