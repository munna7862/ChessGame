# Test Cases Catalog — Phase 13 · Sprint 17: Move Marks

**Sprint:** `P13-S17` (`claude/p13-s17-move-marks`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S17-move-marks.md`

---

## 1. Test Cases Matrix

| Test ID              | Tier                | Scenario & Expected Outcome                                                          | Location                                         |
| :------------------- | :------------------ | :----------------------------------------------------------------------------------- | :----------------------------------------------- |
| **TC-P13S17-01**     | Tier 1 (Vitest)     | A mark replaces the move's mark and keeps its other NAGs (`$3 $14`); export follows. | `src/features/game/__tests__/moveMarks.test.tsx` |
| **TC-P13S17-02**     | Tier 1              | Clearing a mark keeps the comment and other NAGs.                                    | same                                             |
| **TC-P13S17-03**     | Tier 1              | A side-line move's mark and comment are kept across a restart.                       | same                                             |
| **TC-P13S17-04**     | Tier 1              | Unknown moves and too-long comments are refused and change nothing.                  | same                                             |
| **TC-P13S17-05**     | Tier 4 (App)        | The dialog shows the current mark; setting `!!` shows it; None clears it.            | same                                             |
| **TC-P13S17-E2E-01** | Tier 5 (Playwright) | Marking `2. Nf3` as `!?` shows it and exports `2. Nf3 $5`.                           | `tests/e2e/move-marks.spec.ts`                   |

---

## 2. Notes

- TC-P13S16-05 now expects the dialog title "Annotate 1. e4".
- No skips, no real-time sleeps, no weakened assertions.
