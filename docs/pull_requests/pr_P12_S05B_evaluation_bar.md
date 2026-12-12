# Pull Request: Phase 12 · Sprint 05 (Part B) — Optional Evaluation Bar

**Branch:** `claude/p12-s05b-evaluation-bar` → `main`  
**Phase / Sprint:** Phase 12 · Sprint 05, tasks 2–4 (`BL-1109`–`BL-1111`). Part A (annotations) merged in #71.  
**Catalog Reference:** [test_cases_catalog_P12_S05B.md](docs/testing/test_cases_catalog_P12_S05B.md)  
**Coordination:** claimed in #69

---

## Summary

Before: there was no way to see the engine's assessment of a position.

After: Settings › Gameplay has an **Evaluation Bar** switch (off by default). When on, a vertical bar beside the board shows the local Stockfish evaluation of the displayed position (`+0.3`, `-1.2`, `M3`), including positions reviewed in the move history. It follows the board flip, respects reduced motion and forced colors, and pauses while the engine opponent is thinking.

How:

- `evaluationScore.ts`: side-to-move → White normalization, logistic cp → percent (3–97, mates fill), labels and accessible descriptions.
- `EvaluationBar.tsx/.css`: `role="meter"` bar with value text.
- `usePositionEvaluation.ts`: debounced (300 ms), short (700 ms / depth 14) searches on the shared engine service; cancels its own search in effect cleanup, never searches while paused, scores checkmate/stalemate locally, watchdog for silent searches.
- `showEvalBar` added to `PersistedSettingsSchema` (default `false`) plus the settings service, validation, context and Gameplay section.
- `App.tsx`: a wrapper that is `display: contents` while the bar is off, so the default layout is unchanged.

**Engine race fixed (`StockfishWorkerBridge.ts`):** after `STOP`, the bridge credited the stopped search's remaining `info` lines and its `bestmove` to the next search. With the bar on this would hand the engine opponent a move for the previous position on most turns. The bridge now tracks stopped searches until their `bestmove` arrives (TC-P12S05B-23/24).

No dependency, Tauri or workflow changes.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS (0 errors, 0 warnings)
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS — 139 files / 1,106 tests (base `main` after #71: 134 / 1,082), 0 skips, fake timers only
- `npm run build`: PASS
- `npm run test:e2e`: not run locally (Playwright browser download is blocked in this environment); `tests/e2e/evaluation-bar.spec.ts` runs in CI against the real Stockfish worker.

Known pre-existing failure: `Windows Desktop Tauri Compilation` fails on `main` at packaging (`tauri` 2.13 vs `@tauri-apps/api` 2.11). Tracked in #69; untouched here.
