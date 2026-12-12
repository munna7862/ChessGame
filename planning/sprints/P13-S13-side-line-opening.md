# Phase 13 · Sprint 13: Opening Name Follows the Side Line

## Sprint Objective

While a side line from an imported PGN is shown on the board, name that position's opening instead of the main line's.

## Origin

Found while building #85 (BL-1103 part B): the opening label kept naming the main-line position during the side-line view. Taken at the owner's direction on 2026-12-12 and claimed in #69 (Claim 17).

## Dependencies

Sprint 12 (Claim 16).

## Scope

1. `sideLinePathNodes(tree, path)`: the moves from the start of the game to a side-line move, from the move's id.
2. `useOpeningClassification` takes optional `positionFens` to classify in place of the game's moves.
3. App passes the side line's positions while a side line is shown; Back to game returns to the game's opening.

## Expected Files / Areas

- `src/features/game/pgnAnnotations.ts`, `useOpeningClassification.ts`
- `src/App.tsx`
- `src/features/game/__tests__/sideLineOpening.test.tsx` (new), `tests/e2e/side-line-opening.spec.ts` (new)
- `docs/testing/test_cases_catalog_P13_S13.md`, `docs/pull_requests/pr_P13_S13_side_line_opening.md`, `task.md`

No data, dependency, Tauri, CSP or workflow changes.

## Acceptance Criteria

- [ ] Showing `2. f4 exf4` names C33 King's Gambit Accepted; a nested side line names its own opening.
- [ ] Back to game restores the game's opening.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.
