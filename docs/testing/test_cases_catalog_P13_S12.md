# Test Cases Catalog — Phase 13 · Sprint 12: Keep Imported Side Lines

**Sprint:** `P13-S12` (`claude/p13-s12-keep-side-lines`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S12-keep-side-lines.md` (v1.1 backlog `BL-1103` follow-up)

---

## 1. Test Cases Matrix

| Test ID              | Tier                | Scenario & Expected Outcome                                                                                                             | Location                                                     |
| :------------------- | :------------------ | :-------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------- |
| **TC-P13S12-01**     | Tier 1 (Vitest)     | A saved annotated game passes the schema and restores with the same tree and move text on export.                                       | `src/features/game/__tests__/pgnAnnotationsRestore.test.tsx` |
| **TC-P13S12-02**     | Tier 1              | A game saved after undo or after more moves restores its annotations; replaying the imported move follows them.                         | same                                                         |
| **TC-P13S12-03**     | Tier 1              | A game that left the imported main line keeps the old continuation as a side line, saved and restored (updated in P13-S19).             | same                                                         |
| **TC-P13S12-04**     | Tier 1              | Saved annotations are dropped when the game has no moves, the PGN is invalid or unannotated, it starts elsewhere, or the moves diverge. | same                                                         |
| **TC-P13S12-05**     | Tier 1              | Annotations over 200,000 characters are not saved; the schema rejects oversized and empty values.                                       | same                                                         |
| **TC-P13S12-06**     | Tier 1              | A Chess960 game restores its annotations.                                                                                               | same                                                         |
| **TC-P13S12-07**     | Tier 4 (App)        | Reopening the app and continuing a saved annotated game shows its comments, NAGs and side lines.                                        | same                                                         |
| **TC-P13S10-02/06**  | Tier 1              | Updated: restoring a plain game carries none; export keeps annotations of the moves played when shorter or longer.                      | `src/features/game/__tests__/pgnAnnotationsSession.test.ts`  |
| **TC-P13S12-E2E-01** | Tier 5 (Playwright) | Import, reload, continue: side lines show and open; after undo the export keeps them.                                                   | `tests/e2e/pgn-side-lines-restart.spec.ts`                   |

---

## 2. Notes

- No skips, no real-time sleeps, no weakened assertions.
