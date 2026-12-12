# Test Cases Catalog — Phase 13 · Sprint 15: Delete a Side Line from the Shown Move

**Sprint:** `P13-S15` (`claude/p13-s15-delete-side-line`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S15-delete-side-line.md`

---

## 1. Test Cases Matrix

| Test ID              | Tier                | Scenario & Expected Outcome                                                                              | Location                                              |
| :------------------- | :------------------ | :------------------------------------------------------------------------------------------------------- | :---------------------------------------------------- |
| **TC-P13S15-01**     | Tier 1 (Vitest)     | Deleting a later move cuts its line there and returns the move before.                                   | `src/features/game/__tests__/deleteSideLine.test.tsx` |
| **TC-P13S15-02**     | Tier 1              | Deleting a line's first move removes the line; the next side line moves up; returns the main-line move.  | same                                                  |
| **TC-P13S15-03**     | Tier 1              | Deleting a nested line returns the move it branches from.                                                | same                                                  |
| **TC-P13S15-04**     | Tier 1              | Ids that name no side-line move, and a game with no move tree, are refused and change nothing.           | same                                                  |
| **TC-P13S15-05**     | Tier 1              | The deletion is kept across a restart.                                                                   | same                                                  |
| **TC-P13S15-06**     | Tier 4 (App)        | The app asks first; Cancel keeps the line; Delete cuts it and shows the move before, then the main line. | same                                                  |
| **TC-P13S15-E2E-01** | Tier 5 (Playwright) | Deleting from `2... exf4` leaves `2. f4`, and the exported PGN leaves the deleted moves out.             | `tests/e2e/delete-side-line.spec.ts`                  |

---

## 2. Notes

- No skips, no real-time sleeps, no weakened assertions.
