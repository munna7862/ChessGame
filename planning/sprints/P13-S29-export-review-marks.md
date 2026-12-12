# Phase 13 · Sprint 29: Export the Game Review's Marks

## Sprint Objective

Let the user keep a game review's marks in the exported PGN. Since Sprint 25 the export can carry the review's evaluations, but the `?!`, `?` and `??` marks shown in the move list were lost, so another reader showed no marks.

## Origin

BL-1106 and BL-1103 follow-up, next to Sprint 25. Taken at the owner's direction on 2026-12-12 and claimed in #69 (Claim 33).

## Dependencies

Sprints 25 and 28 (merged).

## Scope

1. `reportPgnMarks(report)` in `pgnEvalReport.ts` turns a review into one NAG per move: inaccuracy `$6` (?!), mistake `$2` (?), blunder `$4` (??), none for a good move.
2. `GameSessionController.exportPgn(tags, { reviewMarks })` writes them on the main-line moves. A move that already has a mark (`$1` to `$6`) keeps its own; a list that does not match the moves played changes nothing.
3. The export dialog shows "Include the review's marks (?!, ?, ??)" once an engine review with marks is done, off by default and off again after the dialog closes.

## Expected Files / Areas

- `src/features/analysis/pgnEvalReport.ts`
- `src/features/game/GameSessionController.ts`, `types.ts`, `PgnExportModal.tsx`
- `src/App.tsx`
- `src/features/game/__tests__/exportReviewMarks.test.tsx` (new), `tests/e2e/export-review-marks.spec.ts` (new)
- `docs/testing/test_cases_catalog_P13_S29.md`, `docs/pull_requests/pr_P13_S29_export_review_marks.md`, `task.md`

## Acceptance Criteria

- [ ] After a review, the export can carry one mark per marked move, and that file imports back with the same marks.
- [ ] A move's own mark is never replaced; without a review, or with the box unticked, the export is unchanged.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.
