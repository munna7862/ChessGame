# Phase 13 · Sprint 21: Clock Times from an Imported PGN

## Sprint Objective

Games exported from Lichess and other servers record each player's time left after every move as a `[%clk H:MM:SS]` comment command. Since Sprint 20 the command is hidden; show the time left beside each move in the move list instead, as a chess clock shows it (`10:00`, `0:09.5`, `1:02:30`), and read it out in the move's screen-reader label.

## Origin

BL-1103 follow-up to Sprint 20. Taken at the owner's direction on 2026-12-12 and claimed in #69 (Claim 25).

## Dependencies

Sprint 20 (Claim 24).

## Scope

1. `pgnCommentClock` in `src/domain/chess/pgnCommentCommands.ts`.
2. `MoveHistoryPanel` shows the clock (`move-clock-{ply}`) in each move cell and adds ", {time} left" to its label.

## Expected Files / Areas

- `src/domain/chess/pgnCommentCommands.ts`
- `src/features/game/MoveHistoryPanel.tsx`, `MoveHistoryPanel.css`
- `src/features/game/__tests__/pgnClockTimes.test.tsx` (new), `tests/e2e/pgn-clock-times.spec.ts` (new)
- `docs/testing/test_cases_catalog_P13_S21.md`, `docs/pull_requests/pr_P13_S21_pgn_clock_times.md`, `task.md`

No dependency, Tauri, CSP or workflow changes. Export keeps the commands unchanged.

## Acceptance Criteria

- [ ] Each imported move with a `[%clk]` shows its time left; moves without one show none.
- [ ] The time is part of the move's screen-reader label.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.
