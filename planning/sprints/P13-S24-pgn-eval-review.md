# Phase 13 · Sprint 24: Game Review from a PGN's Own Evaluations

## Sprint Objective

Show the game review for an imported game that already carries evaluations. Lichess and other tools write an `[%eval]` command after each move; the Game Analysis panel ignored them and needed an engine run (about 25 seconds for 40 moves) to show accuracy, `?!`/`?`/`??` counts and the advantage graph.

## Origin

BL-1103 follow-up (Sprint 20 hid PGN comment commands; this sprint reads `[%eval]`). Taken at the owner's direction on 2026-12-12 and claimed in #69 (Claim 28).

## Dependencies

Sprint 23 (Claim 27).

## Scope

1. `pgnCommentEval(comment)` in `pgnCommentCommands.ts` reads `[%eval 0.35]`, `[%eval -1.2,23]` and `[%eval #-3]` from White's side.
2. `pgnEvalReport(moveHistory, mainLine)` in `src/features/analysis/pgnEvalReport.ts` builds the report when every move of the game has an evaluation; a move that ends the game may go without one. The first move is judged against its own evaluation, as the PGN has none before it.
3. The Game Analysis panel shows that report while no engine run has been made, with the note "From the evaluations in the imported PGN."; its button reads "Analyze with engine" and runs a fresh engine review, which then replaces it.
4. Move-list quality marks still come from an engine run only, since such PGNs already carry `?!`/`?`/`??` marks of their own.

## Expected Files / Areas

- `src/domain/chess/pgnCommentCommands.ts`
- `src/features/analysis/pgnEvalReport.ts` (new), `GameAnalysisPanel.tsx`, `index.ts`
- `src/App.tsx`
- `src/features/analysis/__tests__/pgnEvalReview.test.tsx` (new), `tests/e2e/pgn-eval-review.spec.ts` (new)
- `docs/testing/test_cases_catalog_P13_S24.md`, `docs/pull_requests/pr_P13_S24_pgn_eval_review.md`, `task.md`

No engine, dependency, Tauri, CSP or workflow changes.

## Acceptance Criteria

- [ ] An imported game with an evaluation on every move shows its review without an engine run, and says where it came from.
- [ ] A game missing an evaluation behaves as before.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.
