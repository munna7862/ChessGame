# Pull Request: Phase 13 · Sprint 19 — Keep the Move Tree When the Game Takes Another Move

**Branch:** `claude/p13-s19-keep-lines-on-new-move` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 19  
**Catalog Reference:** [test_cases_catalog_P13_S19.md](docs/testing/test_cases_catalog_P13_S19.md)  
**Coordination:** claimed in #69 (Claim 23)

---

## Summary

Before: once the game took a move other than the move tree's main line (for example after Undo), every side line, comment and mark of the game was dropped.

After: the tree is kept. The old continuation becomes a side line of the move played, with its comments and marks, and a side line that starts with the move played becomes the main line. The kept tree is exported and restored.

How: `followHistory` in `sideLineEditing.ts`; `GameSessionController.activePgnTree` uses it instead of dropping the tree. TC-P13S10-04 and TC-P13S12-03 tested the old drop and are updated to the new behaviour (catalogs noted).

No dependency, Tauri, CSP or workflow changes.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS (180 files, 1,320 tests)
- `npm run build`: PASS
- `npm run test:e2e`: runs in CI (`tests/e2e/keep-lines-on-new-move.spec.ts`)
