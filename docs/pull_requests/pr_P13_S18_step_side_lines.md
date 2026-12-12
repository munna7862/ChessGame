# Pull Request: Phase 13 · Sprint 18 — Stepping Through Side Lines

**Branch:** `claude/p13-s18-step-side-lines` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 18  
**Catalog Reference:** [test_cases_catalog_P13_S18.md](docs/testing/test_cases_catalog_P13_S18.md)  
**Coordination:** claimed in #69 (Claim 22)

---

## Summary

Before: while a side line was shown, Previous and Next (and the arrow keys) moved through the main line, so each side-line move had to be clicked.

After: they step through the shown side line. Next is disabled at the line's end; Previous from its first move goes to the move before the one it replaces. Start and Live (Home and End) work as before.

How: `sideLineStep` in `sideLineEditing.ts`; `MoveHistoryPanel` takes `onSideLineStep` and `canStepSideLineForward`; App passes them.

UI only. No data, dependency, Tauri, CSP or workflow changes.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS, 179 files, 1,314 tests, 0 skips
- `npm run build`: PASS
- `npm run test:e2e`: runs in CI (`tests/e2e/step-side-lines.spec.ts`)
