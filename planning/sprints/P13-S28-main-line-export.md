# Phase 13 · Sprint 28: Export Only the Main Line

## Sprint Objective

Let the user export a game without its side lines. A studied or imported game often carries many side lines, and some readers and sites want only the moves that were played.

## Origin

BL-1103 follow-up, next to Sprint 27's plain export. Taken at the owner's direction on 2026-12-12 and claimed in #69 (Claim 32).

## Dependencies

Sprint 27 (merged).

## Scope

1. `mainLinePgnLine(line)` and `pgnTreeHasSideLines(tree)` in `pgnAnnotations.ts`: the main line without its side lines, each move keeping its comments and marks.
2. `GameSessionController.exportPgn(tags, { mainLineOnly: true })` leaves the side lines out. It works with `plainComments` and `evaluations`. A game with no side line is returned exactly as before.
3. The export dialog shows "Leave out side lines" only for a game with side lines, off by default and off again after the dialog closes.

## Expected Files / Areas

- `src/features/game/pgnAnnotations.ts`, `GameSessionController.ts`, `types.ts`, `PgnExportModal.tsx`
- `src/features/game/__tests__/mainLineExport.test.tsx` (new), `tests/e2e/main-line-export.spec.ts` (new)
- `docs/testing/test_cases_catalog_P13_S28.md`, `docs/pull_requests/pr_P13_S28_main_line_export.md`, `task.md`

## Acceptance Criteria

- [ ] With the box ticked, the export holds no side line, and the main line's moves, comments and marks are unchanged.
- [ ] With the box unticked, or for a game with no side lines, the export is unchanged.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.
