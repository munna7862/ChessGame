# Phase 13 · Sprint 04: Coordinate Training (v1.1 backlog BL-1109, part A)

## Sprint Objective

Add a timed "find the square" drill so players can learn board coordinates from either side, with or without labels.

## Origin

v1.1 post-release backlog `BL-1109` (training modes), taken at the owner's direction on 2026-12-12. Part A is coordinate training; blindfold play (part B) is a follow-up.

## Dependencies

None beyond `main` after #73.

## Scope

1. Pure helpers in `src/features/training/coordinateTrainer.ts`: the 64 squares, a random target that never repeats the last one, board order for either side, square colour, accuracy.
2. `useCoordinateTrainer`: ready, running and finished phases; a 30-second round clocked from `Date.now()`; correct and missed counts; best score this session; stop.
3. `CoordinateTrainerModal`: a focus-trapped dialog with side choice, an optional coordinate overlay, the target, clock and score, a clickable board with hit and miss feedback, and a result line.
4. A **Coordinate Training** button in the action dock's utilities, and App wiring (it counts as an open modal, so game shortcuts pause).

## Expected Files / Areas

- `src/features/training/` (new)
- `src/features/game/GameActionDock.tsx` / `.css` (optional `onOpenTraining` button)
- `src/components/icons/AppIcons.tsx` (`TargetIcon`)
- `src/App.tsx` (wiring)
- `tests/e2e/coordinate-trainer.spec.ts` (new)
- `docs/testing/test_cases_catalog_P13_S04.md`, `docs/pull_requests/pr_P13_S04_coordinate_trainer.md`, `task.md`

No dependency, Tauri, CSP or workflow changes. Nothing is persisted.

## Acceptance Criteria

- [ ] A round names squares one at a time, counts correct clicks and misses, and ends after 30 seconds with a result and best score.
- [ ] The board can be drilled from Black's side, with or without coordinates.
- [ ] The dialog traps focus, closes on Escape, and pauses game shortcuts.
- [ ] The dialog fits a 1200×800 window.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.
