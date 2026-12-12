# Phase 13 · Sprint 19: Keep the Move Tree When the Game Takes Another Move

## Sprint Objective

When the game takes a different move from the move tree's main line (after an Undo, or by playing on past an imported game), keep the tree: the old continuation becomes a side line of the move played, and a side line that starts with the move played becomes the main line. Before, every side line, comment and mark was dropped.

## Origin

Kira's review of #85 (comment 7646158647) noted that annotations were lost once the game left the imported line. With the user's own side lines, comments and marks (Sprints 14 to 17), that loss became more costly. Taken at the owner's direction on 2026-12-12 and claimed in #69 (Claim 23).

## Dependencies

Sprint 18 (Claim 22).

## Scope

1. `followHistory(tree, history)` in `sideLineEditing.ts`.
2. `GameSessionController.activePgnTree` uses it instead of dropping the tree.
3. TC-P13S10-04 and TC-P13S12-03 are updated: they tested the old drop.

## Expected Files / Areas

- `src/features/game/sideLineEditing.ts`, `GameSessionController.ts`
- `src/features/game/__tests__/keepLinesOnNewMove.test.tsx` (new), `pgnAnnotationsSession.test.ts`, `pgnAnnotationsRestore.test.tsx`, `tests/e2e/keep-lines-on-new-move.spec.ts` (new)
- `docs/testing/test_cases_catalog_P13_S19.md`, the S10 and S12 catalogs, `docs/pull_requests/pr_P13_S19_keep_lines_on_new_move.md`, `task.md`

No dependency, Tauri, CSP or workflow changes. A restored save still has to follow its main line (TC-P13S12-04 unchanged).

## Acceptance Criteria

- [ ] After Undo and a different move, the old moves stay as a side line of the new move, with their comments and marks.
- [ ] Playing the first move of an existing side line makes it the main line.
- [ ] The kept tree is exported and restored.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.
