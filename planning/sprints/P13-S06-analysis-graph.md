# Phase 13 · Sprint 06: Advantage Graph and Move Marks (v1.1 backlog BL-1106, part B)

## Sprint Objective

Finish the post-game review: show how the advantage moved through the game, and mark inaccuracies, mistakes and blunders right in the move list.

## Origin

v1.1 post-release backlog `BL-1106` ("accuracy metrics, blunders, mistakes, and advantage graphs"), taken at the owner's direction on 2026-12-12. Part A (#77) added the engine review, accuracy and the list of marked moves.

## Dependencies

#77 (post-game analysis).

## Scope

1. `advantageSeries` and `moveQualityMarks` in `src/features/analysis/advantageSeries.ts`: White's winning chances before the first move and after every move; marked moves by ply.
2. `AdvantageGraph` in the Game Analysis panel: White's chances as a filled line around a 50% midline, a cursor on the reviewed move, a labelled button on every marked move, and a click anywhere opening the nearest move.
3. `MoveHistoryPanel` takes optional `moveMarks` and shows `?!`, `?` or `??` after a marked move, with the quality in its accessible name.
4. App passes the marks while a finished report matches the game; any new move clears them.

## Expected Files / Areas

- `src/features/analysis/` (`advantageSeries.ts`, `AdvantageGraph.tsx/.css`, panel)
- `src/features/game/MoveHistoryPanel.tsx/.css`
- `src/App.tsx`
- `tests/e2e/analysis-graph.spec.ts` (new)
- `docs/testing/test_cases_catalog_P13_S06.md`, `docs/pull_requests/pr_P13_S06_analysis_graph.md`, `task.md`

No dependency, Tauri, CSP or workflow changes. Nothing is persisted.

## Acceptance Criteria

- [ ] After Fool's mate analysis with real Stockfish, `g4??` shows in the move list and as a blunder marker on the graph.
- [ ] A graph marker or a click on the graph opens that move for review; the cursor follows review.
- [ ] Marks and graph disappear when the game changes.
- [ ] The graph fits the sidebar at 1200×800.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.
