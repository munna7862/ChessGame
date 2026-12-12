# Phase 13 · Sprint 27: Export a PGN Without Comment Commands

## Sprint Objective

Let the user export a clean PGN. Games imported from lichess and other sites carry `[%clk]`, `[%eval]`, `[%cal]` and `[%csl]` commands in their comments, and the export keeps them. Some readers show these as raw text, and some users want only the moves and their own words.

## Origin

BL-1103 follow-up, the export side of Sprints 20, 21 and 24. Taken at the owner's direction on 2026-12-12 and claimed in #69 (Claim 31).

## Dependencies

Sprints 20 to 26 (merged).

## Scope

1. `plainPgnLine(line)` in `pgnAnnotations.ts` leaves every `[%…]` command out of each comment and comment-before, side lines included. Each comment keeps its own words; one left with none is dropped. Marks (NAGs) stay.
2. `GameSessionController.exportPgn(tags, { plainComments: true })` applies it to the whole game, the game comment included. Engine evaluations asked for in the same export are written after, so they are kept. A PGN with no command is returned exactly as before.
3. The export dialog shows "Leave out clock times, evaluations and arrows written in comments" only when the export holds a command, off by default.

## Expected Files / Areas

- `src/features/game/pgnAnnotations.ts`, `GameSessionController.ts`, `types.ts`, `PgnExportModal.tsx`
- `src/features/game/__tests__/plainExport.test.tsx` (new), `tests/e2e/plain-export.spec.ts` (new)
- `docs/testing/test_cases_catalog_P13_S27.md`, `docs/pull_requests/pr_P13_S27_plain_export.md`, `task.md`

## Acceptance Criteria

- [ ] With the box ticked, the export holds no `[%…]` command, and the moves, side lines, marks and comment words are unchanged.
- [ ] With the box unticked, or for a game with no commands, the export is unchanged.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.
