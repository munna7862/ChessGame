# Test Cases Catalog — Phase 13 · Sprint 21: Clock Times from an Imported PGN

**Sprint:** `P13-S21` (`claude/p13-s21-pgn-clock-times`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S21-pgn-clock-times.md`

---

## 1. Test Cases Matrix

| Test ID              | Tier                | Scenario & Expected Outcome                                                                             | Location                                             |
| :------------------- | :------------------ | :------------------------------------------------------------------------------------------------------ | :--------------------------------------------------- |
| **TC-P13S21-01**     | Tier 1 (Vitest)     | `[%clk]` reads as a clock shows it (`5:00`, `0:09.5`, `1:02:30`); a bad or missing clock reads as none. | `src/features/game/__tests__/pgnClockTimes.test.tsx` |
| **TC-P13S21-02**     | Tier 2 (fast-check) | Any clock time reads back as the same hours, minutes and seconds.                                       | same                                                 |
| **TC-P13S21-03**     | Tier 4 (App)        | The move list shows each move's time left and its label says it; a move with no clock shows none.       | same                                                 |
| **TC-P13S21-E2E-01** | Tier 5 (Playwright) | An imported Lichess game shows `10:00` and `9:58` beside its first two moves.                           | `tests/e2e/pgn-clock-times.spec.ts`                  |

---

## 2. Notes

- No skips, no real-time sleeps, no weakened assertions.
