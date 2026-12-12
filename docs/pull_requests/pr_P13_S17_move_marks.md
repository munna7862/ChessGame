# Pull Request: Phase 13 · Sprint 17 — Move Marks

**Branch:** `claude/p13-s17-move-marks` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 17  
**Catalog Reference:** [test_cases_catalog_P13_S17.md](docs/testing/test_cases_catalog_P13_S17.md)  
**Coordination:** claimed in #69 (Claim 21)

---

## Summary

Before: move marks (! ? !! ?? !? ?!) from an imported PGN were shown but could not be set or changed.

After: the "Annotate" dialog (formerly "Comment") sets a move's mark together with its comment, for game moves and side-line moves. Marks show in the move list, are exported as `$1`–`$6` and are kept across a restart. Other NAGs on the move are kept.

How: `setMoveMarkNag` in `sideLineEditing.ts`; `GameSessionController.annotateMove` sets comment and mark in one change; `MoveCommentModal` gains a Mark choice.

No dependency, Tauri, CSP or workflow changes.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS, 178 files, 1,310 tests, 0 skips
- `npm run build`: PASS
- `npm run test:e2e`: runs in CI (`tests/e2e/move-marks.spec.ts`)
