# Pull Request: Phase 13 · Sprint 21 — Clock Times from an Imported PGN

**Branch:** `claude/p13-s21-pgn-clock-times` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 21  
**Catalog Reference:** [test_cases_catalog_P13_S21.md](docs/testing/test_cases_catalog_P13_S21.md)  
**Coordination:** claimed in #69 (Claim 25)

---

## Summary

Before: the time each player had left, recorded in Lichess PGNs as `[%clk 0:09:58]`, was not shown anywhere once Sprint 20 hid the raw command.

After: the move list shows the time left beside each move (`10:00`, `0:09.5`, `1:02:30`), and the move's screen-reader label ends with ", 10:00 left". Moves without a clock time show none.

How: `pgnCommentClock` in `pgnCommentCommands.ts`; `MoveHistoryPanel` renders it as `move-clock-{ply}`.

No dependency, Tauri, CSP or workflow changes.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS (182 files, 1,329 tests)
- `npm run build`: PASS
- `npm run test:e2e`: runs in CI (`tests/e2e/pgn-clock-times.spec.ts`)
