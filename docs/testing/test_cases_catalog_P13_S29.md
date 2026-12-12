# Test Cases Catalog — Phase 13 · Sprint 29: Export the Game Review's Marks

**Sprint:** `P13-S29` (`claude/p13-s29-export-review-marks`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S29-export-review-marks.md`

---

## 1. Test Cases Matrix

| Test ID              | Tier                | Scenario & Expected Outcome                                                                                                           | Location                                                 |
| :------------------- | :------------------ | :------------------------------------------------------------------------------------------------------------------------------------ | :------------------------------------------------------- |
| **TC-P13S29-01**     | Tier 1 (Vitest)     | A review's marks become NAGs (`$6`, `$2`, `$4`); a good move has none.                                                                | `src/features/game/__tests__/exportReviewMarks.test.tsx` |
| **TC-P13S29-02**     | Tier 1              | The session writes each mark on its move, keeps a mark the move already has, and ignores a list of the wrong length or with no marks. | same                                                     |
| **TC-P13S29-03**     | Tier 1              | Marks go with evaluations and the main-line option, and the file imports back with the same marks and evaluations.                    | same                                                     |
| **TC-P13S29-04**     | Tier 4 (Component)  | The dialog offers the marks only after a review with marks, off by default; ticking writes them; closing sets it back off.            | same                                                     |
| **TC-P13S29-E2E-01** | Tier 5 (Playwright) | After reviewing Fool's mate, the export writes `2. g4 $4` once the box is ticked.                                                     | `tests/e2e/export-review-marks.spec.ts`                  |

---

## 2. Notes

- No skips, no real-time sleeps, no weakened assertions.
