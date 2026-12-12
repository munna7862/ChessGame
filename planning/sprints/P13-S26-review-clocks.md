# Phase 13 · Sprint 26: Clock Times While Stepping Through an Imported Game

## Sprint Objective

Show the time each side had while the user steps back through an imported game. Sprint 21 shows each move's `[%clk]` time in the move list, but the two player clocks kept showing the live clocks during review.

## Origin

BL-1103 follow-up of Sprint 21. Taken at the owner's direction on 2026-12-12 and claimed in #69 (Claim 30).

## Dependencies

Sprint 25 (Claim 29).

## Scope

1. `pgnCommentClockMs(comment)` in `pgnCommentCommands.ts` reads a `[%clk]` time in milliseconds.
2. `pgnClocksAt(mainLine, moveHistory, plyIndex)` in `src/features/game/reviewClocks.ts`: each side's last clock time at or before the move, or its first one before it has moved; null when a side has none or the tree does not follow the game.
3. While a main-line move is reviewed, both player clocks show those times and neither shows as running. Live play, side lines and games without clock times are unchanged.

## Expected Files / Areas

- `src/domain/chess/pgnCommentCommands.ts`
- `src/features/game/reviewClocks.ts` (new), `index.ts`
- `src/App.tsx`
- `src/features/game/__tests__/reviewClocks.test.tsx` (new), `tests/e2e/review-clocks.spec.ts` (new)
- `docs/testing/test_cases_catalog_P13_S26.md`, `docs/pull_requests/pr_P13_S26_review_clocks.md`, `task.md`

No engine, dependency, Tauri, CSP or workflow changes.

## Acceptance Criteria

- [ ] Reviewing a move of an imported game with clock times shows each side's time at that move.
- [ ] Live play and games without clock times keep the live clocks.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.
