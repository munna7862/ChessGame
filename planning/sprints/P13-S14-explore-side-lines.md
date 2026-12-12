# Phase 13 · Sprint 14: Try a Move from a Reviewed Position

## Sprint Objective

While reviewing an earlier position or a side line, let the user play moves on the board. The moves go into the game's move tree as side lines (or follow an existing one), are shown in the move list, kept on PGN export and across a restart. The live game is not changed.

## Origin

BL-1103 part C (move tree), after part A (#83, variation tree) and part B (#85, imported side lines). Taken at the owner's direction on 2026-12-12 and claimed in #69 (Claim 18).

## Dependencies

Sprint 12 (#87, keeps side lines across a restart) and Sprint 13 (side line's opening name).

## Scope

1. `sideLineEditing.ts`: `treeForHistory` (a tree for any game, extending an imported one), `addSideLineMove` (new side line, continuation, nested branch, or an existing move), `nodeFromMove`.
2. `GameSessionController.addSideLineMove(anchor, move)`: checks the move from the anchor's position, updates the tree and notifies listeners. The live game, clock and engine are untouched.
3. App: a "Try a move" button on the review and side-line banners (not while the engine is thinking or to move). A second board interaction runs on a scratch game of the shown position; each move becomes the shown side line. Playing the game's own move goes back to that main-line move. Going live or "Stop trying moves" ends it.

## Expected Files / Areas

- `src/features/game/sideLineEditing.ts` (new), `GameSessionController.ts`, `index.ts`
- `src/App.tsx`
- `src/features/game/__tests__/sideLineEditing.test.ts`, `exploreSideLines.test.tsx` (new), `tests/e2e/explore-side-lines.spec.ts` (new)
- `docs/testing/test_cases_catalog_P13_S14.md`, `docs/pull_requests/pr_P13_S14_explore_side_lines.md`, `task.md`

No dependency, Tauri, CSP or workflow changes. The saved game uses the optional `pgnAnnotations` field added in Sprint 12.

## Acceptance Criteria

- [ ] From a reviewed position, a tried move becomes a side line in the move list and the board shows it.
- [ ] Further moves continue the line; moves from inside a line branch as nested side lines; repeated moves go to the existing one.
- [ ] Playing the game's own move goes back to it; the live game never changes.
- [ ] The side lines are exported in the PGN and kept after a reload.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.
