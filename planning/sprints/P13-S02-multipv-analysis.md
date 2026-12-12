# Phase 13 · Sprint 02: Multi-Line Engine Analysis (v1.1 backlog BL-1104)

## Sprint Objective

Let the player see the engine's best 1, 3 or 5 candidate lines for the displayed position, each with its score and its first moves in numbered notation.

## Origin

Second item taken from the approved v1.1 post-release backlog (`docs/release/v1.1_post_release_backlog.md`, `BL-1104`, complexity Medium, priority High), at the owner's direction on 2026-12-12.

## Dependencies

Phase 12 Sprint 05B (evaluation bar and `usePositionEvaluation`, merged in #72).

## Scope

1. UCI: parse `multipv` from `info` lines; carry it on `SEARCH_INFO`.
2. Protocol: optional `multiPv` (1 to 5) on `SEARCH`. The worker bridge sends `setoption name MultiPV` only when a search needs a different value, so the engine opponent always searches a single line.
3. `usePositionEvaluation` accepts `multiPv` and returns `lines` (one per rank, best first, scored from White's view). Only line 1 moves the score and depth used by the evaluation bar.
4. Setting `engineLines` (0 = off, 1, 3 or 5; default 0) with a segmented control in Settings > Gameplay.
5. `EngineLinesPanel` in the sidebar above the move history, following history review; pauses while the engine opponent thinks.

## Expected Files / Areas

- `src/features/engine/` (`uciProtocol.ts`, `types.ts`, `StockfishWorkerBridge.ts`, `EngineServiceImpl.ts`, `MockEngineWorkerBridge.ts`, `usePositionEvaluation.ts`, new `principalVariation.ts`, new `EngineLinesPanel.tsx/.css`, `index.ts`, tests)
- `src/domain/persistence/` (schema, settings service and validation) and `src/features/settings/` (context and Gameplay section)
- `src/App.tsx` (wiring)
- `tests/e2e/engine-lines.spec.ts` (new)
- `docs/testing/test_cases_catalog_P13_S02.md`, `docs/pull_requests/pr_P13_S02_multipv_analysis.md`, `task.md`

No dependency, Tauri, CSP or workflow changes.

## Acceptance Criteria

- [ ] Off by default; no engine work and no panel until turned on.
- [ ] With 3 or 5 lines, the panel lists that many lines from real Stockfish with scores and numbered moves.
- [ ] The engine opponent's searches stay single-line and the panel pauses while it thinks.
- [ ] Existing settings files load unchanged (`engineLines` defaults to 0; bad values repair to 0).
- [ ] Five lines fit the sidebar at 1200×800 without overflow.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.
