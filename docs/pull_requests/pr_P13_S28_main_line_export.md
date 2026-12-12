# Pull Request: Phase 13 · Sprint 28 — Export Only the Main Line

**Branch:** `claude/p13-s28-main-line-export` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 28  
**Catalog Reference:** [test_cases_catalog_P13_S28.md](docs/testing/test_cases_catalog_P13_S28.md)  
**Coordination:** claimed in #69 (Claim 32)

---

## Summary

Before: exporting a game with side lines always wrote every side line.

After: for a game with side lines, the export dialog offers "Leave out side lines", off by default and off again after the dialog closes. Ticked, the export holds only the main line, with each move's own comments and marks. It works together with "Leave out clock times, evaluations and arrows" and with engine evaluations.

How: `mainLinePgnLine` and `pgnTreeHasSideLines` in `pgnAnnotations.ts`; `GameSessionController.exportPgn` applies them when `mainLineOnly` is set and the game has a side line, before any command stripping or evaluations.

No engine, dependency, Tauri, CSP or workflow changes.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS (189 files, 1,384 tests)
- `npm run build`: PASS
- `npm run test:e2e`: runs in CI (`tests/e2e/main-line-export.spec.ts`)

No engine, dependency, Tauri, CSP or workflow changes. Export without the box ticked is unchanged.
