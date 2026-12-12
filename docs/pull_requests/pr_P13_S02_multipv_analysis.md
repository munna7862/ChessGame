# Pull Request: Phase 13 · Sprint 02 — Multi-Line Engine Analysis (BL-1104)

**Branch:** `claude/p13-s02-multipv-analysis` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 02, v1.1 backlog `BL-1104`  
**Catalog Reference:** [test_cases_catalog_P13_S02.md](docs/testing/test_cases_catalog_P13_S02.md)  
**Coordination:** claimed in #69

---

## Summary

Before: the engine could only show one score (the evaluation bar); players could not see which moves it was considering.

After: Settings > Gameplay has an **Engine Lines** choice (Off, 1, 3, 5). When on, a panel above the move history lists the engine's best lines for the displayed position, each with its score and its first moves, for example `+0.3  1. e4 e5 2. Nf3 Nc6`. It follows history review and pauses while the engine opponent thinks.

How:

- UCI `multipv` is parsed and carried on `SEARCH_INFO`; `SEARCH` takes an optional `multiPv` (1 to 5).
- `StockfishWorkerBridge` sends `setoption name MultiPV` only when a search needs a different value, so the opponent's searches stay single-line.
- `usePositionEvaluation` returns `lines` (one per rank, from White's side); only line 1 drives the evaluation bar.
- `engineLines` setting (default 0, validated and repaired like the other settings), `EngineLinesPanel`, App wiring.

Test hygiene: four engine test files now unmount before disposing the engine, which removes the React `act()` warning Kira noted in #69 (the hook was reacting to the disposal after the test).

No dependency, Tauri, CSP or workflow changes.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS, 146 files / 1,141 tests (base `main` after #75: 143 / 1,125), 0 skips
- `npm run build`: PASS
- `npm run test:e2e`: runs in CI (`tests/e2e/engine-lines.spec.ts`)
