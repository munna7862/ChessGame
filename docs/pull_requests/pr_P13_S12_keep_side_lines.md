# Pull Request: Phase 13 · Sprint 12 — Keep Imported Side Lines (BL-1103 follow-up)

**Branch:** `claude/p13-s12-keep-side-lines` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 12, v1.1 backlog `BL-1103` follow-up  
**Catalog Reference:** [test_cases_catalog_P13_S12.md](docs/testing/test_cases_catalog_P13_S12.md)  
**Coordination:** claimed in #69 (Claim 16), from Kira's review comment 7646158647

---

## Summary

Before: an imported PGN's side lines, comments and NAGs showed on screen after undo or after more moves, but export left them out, and they were gone after closing and reopening the app.

After: export writes the moves played as the main line and keeps the imported side lines, comments and NAGs on the moves it shares with the imported game. The saved game keeps them too, so they come back when the user continues the game after a restart. A game that leaves the imported main line drops them, as before.

How: `exportPgn` merges the imported tree's shared moves with the played moves. The saved active game has a new optional `pgnAnnotations` field (annotated PGN, at most 200,000 characters); `restoredPgnTree` re-checks it against the restored moves and start position. Old saves load unchanged.

No dependency, Tauri, CSP or workflow changes.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS, 172 files, 1,278 tests, 0 skips
- `npm run build`: PASS
- `npm run test:e2e`: runs in CI (`tests/e2e/pgn-side-lines-restart.spec.ts`)
