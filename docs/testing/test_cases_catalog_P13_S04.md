# Test Cases Catalog — Phase 13 · Sprint 04: Coordinate Training

**Sprint:** `P13-S04` (`claude/p13-s04-coordinate-trainer`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S04-coordinate-trainer.md` (v1.1 backlog `BL-1109`, part A)

---

## 1. Test Cases Matrix

| Test ID              | Tier                 | Scenario & Expected Outcome                                                                                   | Location                                                                |
| :------------------- | :------------------- | :------------------------------------------------------------------------------------------------------------ | :---------------------------------------------------------------------- |
| **TC-P13S04-01**     | Tier 1 (Vitest)      | The trainer knows all 64 squares once, a1 to h8.                                                              | `src/features/training/__tests__/coordinateTrainer.test.ts`             |
| **TC-P13S04-02**     | Tier 2 (fast-check)  | For any random value and previous square, the target is a real square and never the previous one.             | same                                                                    |
| **TC-P13S04-03**     | Tier 1               | Board order puts a8 top-left from White's side and h1 top-left from Black's.                                  | same                                                                    |
| **TC-P13S04-04**     | Tier 1               | Square colours match a real board (a1 dark, h1 light, e4 light).                                              | same                                                                    |
| **TC-P13S04-05**     | Tier 1               | Accuracy is a whole percentage, or none before any click.                                                     | same                                                                    |
| **TC-P13S04-06**     | Tier 4 (RTL hook)    | Start names a target and resets the clock and score.                                                          | `src/features/training/__tests__/useCoordinateTrainer.test.tsx`         |
| **TC-P13S04-07**     | Tier 4               | A correct click scores and names a different square.                                                          | same                                                                    |
| **TC-P13S04-08**     | Tier 4               | A wrong click counts a miss and keeps the target.                                                             | same                                                                    |
| **TC-P13S04-09**     | Tier 4 (fake timers) | The clock runs down and ends the round; later clicks are ignored; the best score survives a weaker round.     | same                                                                    |
| **TC-P13S04-10**     | Tier 4               | Stop abandons the round without recording a best score, and the clock stops.                                  | same                                                                    |
| **TC-P13S04-11**     | Tier 4 (RTL)         | Closed renders nothing; open shows a ready, disabled board with focus on Close.                               | `src/features/training/__tests__/CoordinateTrainerModal.test.tsx`       |
| **TC-P13S04-12**     | Tier 4               | A running round names a square, scores a hit and marks a miss; side choice is locked while running.           | same                                                                    |
| **TC-P13S04-13**     | Tier 4               | Black's side flips the board; coordinates show on request.                                                    | same                                                                    |
| **TC-P13S04-14**     | Tier 4               | Time up shows "Time!", the result line and Play again; the board is locked.                                   | same                                                                    |
| **TC-P13S04-15**     | Tier 4               | Stop returns to ready; Escape and the close button call onClose.                                              | same                                                                    |
| **TC-P13S04-16**     | Tier 4 (App)         | The dock's Coordinate Training button opens the trainer, and closing returns to the game.                     | `src/features/training/__tests__/coordinateTrainerIntegration.test.tsx` |
| **TC-P13S04-E2E-01** | Tier 5 (Playwright)  | Three correct clicks and one miss, then the clock runs out: "3 correct, 1 missed (75% right)"; Escape closes. | `tests/e2e/coordinate-trainer.spec.ts`                                  |
| **TC-P13S04-E2E-02** | Tier 5               | Black's side with coordinates; the dialog fits 1200×800 without page overflow.                                | same                                                                    |

---

## 2. Notes

- Unit tests use `vi.useFakeTimers()` (which also fakes `Date`); E2E uses Playwright's `page.clock` to run the 30-second round out without waiting.
