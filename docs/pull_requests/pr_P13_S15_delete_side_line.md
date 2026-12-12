# Pull Request: Phase 13 · Sprint 15 — Delete a Side Line from the Shown Move

**Branch:** `claude/p13-s15-delete-side-line` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 15  
**Catalog Reference:** [test_cases_catalog_P13_S15.md](docs/testing/test_cases_catalog_P13_S15.md)  
**Coordination:** claimed in #69 (Claim 19)

---

## Summary

Before: side lines could be added (imported or tried on the board) but not removed.

After: a "Delete from here" button on the side-line banner, after a confirmation, removes the shown move, the moves after it in its line and any lines branching from them. The board shows the move before. The change is kept on export and across a restart; the game's own moves are not changed.

How: `deleteSideLineFrom` in `sideLineEditing.ts` edits the move tree; `GameSessionController.deleteSideLine` applies it; App adds the button and a `ConfirmationModal`.

No dependency, Tauri, CSP or workflow changes.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS, 176 files, 1,298 tests, 0 skips
- `npm run build`: PASS
- `npm run test:e2e`: runs in CI (`tests/e2e/delete-side-line.spec.ts`)
