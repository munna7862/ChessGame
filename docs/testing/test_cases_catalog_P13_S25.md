# Test Cases Catalog — Phase 13 · Sprint 25: Export Engine Evaluations into the PGN

**Sprint:** `P13-S25` (`claude/p13-s25-export-evals`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S25-export-evals.md`

---

## 1. Test Cases Matrix

| Test ID              | Tier                | Scenario & Expected Outcome                                                                                   | Location                                                 |
| :------------------- | :------------------ | :------------------------------------------------------------------------------------------------------------ | :------------------------------------------------------- |
| **TC-P13S25-01**     | Tier 1 (Vitest)     | Evaluations are written as `[%eval 0.35]` / `[%eval #-2]`; a new one replaces the old and keeps other text.   | `src/features/game/__tests__/exportEvaluations.test.tsx` |
| **TC-P13S25-02**     | Tier 2 (fast-check) | Any written evaluation reads back the same, once, and the comment keeps its words.                            | same                                                     |
| **TC-P13S25-03**     | Tier 1              | A review's scores become evaluations from White's side; a mate already given has none.                        | same                                                     |
| **TC-P13S25-04**     | Tier 1              | The session writes one evaluation per move and keeps comments; an empty, short or blank list changes nothing. | same                                                     |
| **TC-P13S25-05**     | Tier 3 (RTL)        | The export dialog offers the box only with evaluations, off by default, and passes them only when ticked.     | same                                                     |
| **TC-P13S25-06**     | Tier 1              | An exported game with evaluations imports back with the same evaluations.                                     | same                                                     |
| **TC-P13S25-E2E-01** | Tier 5 (Playwright) | After a real engine review of Fool's mate, ticking the box writes `[%eval]` commands, `#-1` after `2. g4`.    | `tests/e2e/export-evaluations.spec.ts`                   |

---

## 2. Notes

- No skips, no real-time sleeps, no weakened assertions.
