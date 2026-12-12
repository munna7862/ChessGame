# Test Cases Catalog — Phase 13 · Sprint 13: Opening Name Follows the Side Line

**Sprint:** `P13-S13` (`claude/p13-s13-side-line-opening`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S13-side-line-opening.md`

---

## 1. Test Cases Matrix

| Test ID              | Tier                | Scenario & Expected Outcome                                                                     | Location                                               |
| :------------------- | :------------------ | :---------------------------------------------------------------------------------------------- | :----------------------------------------------------- |
| **TC-P13S13-01**     | Tier 1 (Vitest)     | A side-line id gives the moves from the start to that move, including nested side lines.        | `src/features/game/__tests__/sideLineOpening.test.tsx` |
| **TC-P13S13-02**     | Tier 1              | Malformed ids and ids that name no move give null.                                              | same                                                   |
| **TC-P13S13-03**     | Tier 4 (hook)       | The opening hook names the given positions in place of the game's (C31 Falkbeer Countergambit). | same                                                   |
| **TC-P13S13-04**     | Tier 4 (App)        | Showing `2... exf4` names C33 King's Gambit Accepted; Back to game restores C70.                | same                                                   |
| **TC-P13S13-E2E-01** | Tier 5 (Playwright) | Showing the nested `2... d5` names C31; Back to game restores C70.                              | `tests/e2e/side-line-opening.spec.ts`                  |

---

## 2. Notes

- No skips, no real-time sleeps, no weakened assertions.
