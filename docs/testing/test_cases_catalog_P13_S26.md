# Test Cases Catalog — Phase 13 · Sprint 26: Clock Times While Stepping Through an Imported Game

**Sprint:** `P13-S26` (`claude/p13-s26-review-clocks`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S26-review-clocks.md`

---

## 1. Test Cases Matrix

| Test ID              | Tier                | Scenario & Expected Outcome                                                                                      | Location                                            |
| :------------------- | :------------------ | :--------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------- |
| **TC-P13S26-01**     | Tier 1 (Vitest)     | `[%clk]` reads as milliseconds, tenths included; bad or missing times read as none.                              | `src/features/game/__tests__/reviewClocks.test.tsx` |
| **TC-P13S26-02**     | Tier 2 (fast-check) | Any `H:MM:SS` clock reads as the same number of milliseconds.                                                    | same                                                |
| **TC-P13S26-03**     | Tier 1              | Each side shows its last time at or before the move, or its first one before it moves.                           | same                                                |
| **TC-P13S26-04**     | Tier 1              | No clocks when a side has no time or the tree differs from the game.                                             | same                                                |
| **TC-P13S26-05**     | Tier 4 (App)        | Stepping back shows the recorded clocks, none running; back to live shows the live clocks.                       | same                                                |
| **TC-P13S26-06**     | Tier 4 (App)        | A game without clock times keeps the live clocks while stepping back.                                            | same                                                |
| **TC-P13S26-07**     | Tier 1              | A `[%clk]` hour count too large to hold as whole milliseconds reads as no clock time.                            | same                                                |
| **TC-P13S26-08**     | Tier 1              | A side that has moved by the reviewed move with no time recorded yet shows no recorded clocks, not a later time. | same                                                |
| **TC-P13S26-09**     | Tier 1              | The move-list clock text treats a `[%clk]` too large to hold as no clock; valid times keep their exact text.     | same                                                |
| **TC-P13S26-E2E-01** | Tier 5 (Playwright) | Stepping back through an imported game shows the time each side had.                                             | `tests/e2e/review-clocks.spec.ts`                   |

---

## 2. Notes

- No skips, no real-time sleeps, no weakened assertions.
