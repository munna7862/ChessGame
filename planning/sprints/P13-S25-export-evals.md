# Phase 13 · Sprint 25: Export Engine Evaluations into the PGN

## Sprint Objective

Let the user keep a game review's evaluations in the exported PGN. After "Analyze game", the export wrote the moves without the scores, so the review had to be run again elsewhere. Lichess writes them as `[%eval]` commands; with Sprint 24 such a file imports back with its review.

## Origin

BL-1103 follow-up, the export side of Sprint 24. Taken at the owner's direction on 2026-12-12 and claimed in #69 (Claim 29).

## Dependencies

Sprint 24 (Claim 28).

## Scope

1. `formatPgnEval` and `withPgnEval` in `pgnCommentCommands.ts` write an evaluation as `[%eval 0.35]` or `[%eval #-3]` into a comment, replacing an older one and keeping its words and other commands.
2. `MoveAnalysis.scoreAfter` keeps each move's score; `reportPgnEvals(report)` turns a review into one evaluation per move (none for a mate already given).
3. `GameSessionController.exportPgn(tags, { evaluations })` writes them into the main-line moves' comments; a list that does not match the moves played changes nothing.
4. The export dialog shows "Include engine evaluations from the game review" once an engine review is done, off by default.

## Expected Files / Areas

- `src/domain/chess/pgnCommentCommands.ts`
- `src/features/analysis/moveClassification.ts`, `pgnEvalReport.ts`
- `src/features/game/GameSessionController.ts`, `types.ts`, `useGameSession.ts`, `PgnExportModal.tsx`
- `src/App.tsx`
- `src/features/game/__tests__/exportEvaluations.test.tsx` (new), `tests/e2e/export-evaluations.spec.ts` (new)
- `docs/testing/test_cases_catalog_P13_S25.md`, `docs/pull_requests/pr_P13_S25_export_evals.md`, `task.md`

No engine, dependency, Tauri, CSP or workflow changes. Export without the box ticked is unchanged.

## Acceptance Criteria

- [ ] After a review, the export can carry one `[%eval]` per move, and that file imports back with the same evaluations.
- [ ] Without a review, or with the box unticked, the export is unchanged.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.
