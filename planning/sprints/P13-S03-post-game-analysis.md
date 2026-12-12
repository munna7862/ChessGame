# Phase 13 · Sprint 03: Post-Game Analysis (v1.1 backlog BL-1106, part A)

## Sprint Objective

After a game, let the player run an engine review that marks inaccuracies, mistakes and blunders, gives each player an accuracy score, suggests the engine's move for every marked move, and jumps to any marked move for review.

## Origin

v1.1 post-release backlog `BL-1106` (complexity High, priority Medium), taken at the owner's direction on 2026-12-12. `BL-1105` (engine hash and threads) was skipped: the bundled `stockfish.js` is the single-threaded asm.js build with a fixed 32 MB heap, so larger Hash values or more Threads would crash it; that item needs a different engine build plus COOP/COEP headers.

Part B (advantage graph and marks in the move list) is a follow-up.

## Dependencies

Phase 12 Sprint 05B (shared engine evaluation, merged in #72).

## Scope

1. Pure scoring in `src/features/analysis/moveClassification.ts`: winning chances from centipawns (lichess curve), mover's win-chance loss, thresholds 5 / 10 / 15 points (lichess 0.1 / 0.2 / 0.3), lichess move accuracy, per-side summary. The engine's own move is never marked.
2. `useGameAnalysis`: searches every position once, in order, with the shared engine (skill 20, 300 ms, depth 14); game-over positions scored locally; progress; cancel; a watchdog for a silent engine; any change to the game or the engine opponent needing the engine stops it at once.
3. `GameAnalysisPanel` under the move history: start, progress and cancel, summary table, marked moves with the engine's move; selecting a move opens it for review.
4. Availability: when the game is over, or in a two-player game. The evaluation bar pauses while analysis runs.

## Expected Files / Areas

- `src/features/analysis/` (new)
- `src/features/engine/usePositionEvaluation.ts` (export `getTerminalScore`)
- `src/App.tsx` (wiring)
- `tests/e2e/game-analysis.spec.ts` (new)
- `docs/testing/test_cases_catalog_P13_S03.md`, `docs/pull_requests/pr_P13_S03_post_game_analysis.md`, `task.md`

No dependency, Tauri, CSP or workflow changes.

## Acceptance Criteria

- [ ] Fool's mate marks 2. g4 as White's blunder with real Stockfish.
- [ ] Accuracy per player and counts of inaccuracies, mistakes and blunders are shown.
- [ ] A marked move opens its position for review.
- [ ] Analysis never competes with the engine opponent; a new move or cancel stops it at once.
- [ ] The panel fits the sidebar at 1200×800.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.
