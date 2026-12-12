# Test Cases Catalog — Phase 13 · Sprint 18: Stepping Through Side Lines

**Sprint:** `P13-S18` (`claude/p13-s18-step-side-lines`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S18-step-side-lines.md`

---

## 1. Test Cases Matrix

| Test ID              | Tier                | Scenario & Expected Outcome                                                                                    | Location                                             |
| :------------------- | :------------------ | :------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------- |
| **TC-P13S18-01**     | Tier 1 (Vitest)     | Forward stays in the line, including nested lines, and gives null at the end.                                  | `src/features/game/__tests__/stepSideLines.test.tsx` |
| **TC-P13S18-02**     | Tier 1              | Back goes up the line, then to the main-line move or the move a nested line branches from; bad ids give null.  | same                                                 |
| **TC-P13S18-03**     | Tier 4 (App)        | Previous and Next step through the shown side line; Next is disabled at its end; Previous returns to the game. | same                                                 |
| **TC-P13S18-04**     | Tier 4 (App)        | Arrow keys step through a nested side line; End goes to the live position.                                     | same                                                 |
| **TC-P13S18-E2E-01** | Tier 5 (Playwright) | Next and Previous step through `2. f4 exf4 3. Nf3` and back to reviewing ply 2.                                | `tests/e2e/step-side-lines.spec.ts`                  |

---

## 2. Notes

- No skips, no real-time sleeps, no weakened assertions.
