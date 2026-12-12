# Test Cases Catalog — Phase 13 · Sprint 22: Make a Side Line the Main Line

**Sprint:** `P13-S22` (`claude/p13-s22-make-main-line`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S22-make-main-line.md`

---

## 1. Test Cases Matrix

| Test ID              | Tier                | Scenario & Expected Outcome                                                                                                  | Location                                            |
| :------------------- | :------------------ | :--------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------- |
| **TC-P13S22-01**     | Tier 1 (Vitest)     | Promoting `2... exf4` plays `2. f4 exf4 3. Nf3`; the old moves are its side line with their comment and marks.               | `src/features/game/__tests__/makeMainLine.test.tsx` |
| **TC-P13S22-02**     | Tier 1              | A nested side line plays through its parent line.                                                                            | same                                                |
| **TC-P13S22-03**     | Tier 1              | Unknown side-line ids fail and change nothing.                                                                               | same                                                |
| **TC-P13S22-04**     | Tier 2 (fast-check) | For every side-line move, making the old moves the main line again restores the game.                                        | same                                                |
| **TC-P13S22-05**     | Tier 4 (App)        | Make main line shows the promoted move in review; the old moves and comment show as a side line.                             | same                                                |
| **TC-P13S22-06**     | Tier 4 (App)        | Promoting a line's last move shows the live position.                                                                        | same                                                |
| **TC-P13S22-07**     | Tier 4 (App)        | Not offered while trying moves.                                                                                              | same                                                |
| **TC-P13S22-08**     | Tier 4 (App)        | Not offered once the game is over.                                                                                           | same                                                |
| **TC-P13S22-09**     | Tier 2 (Controller) | Making a nested side line the main line keeps every comment and mark on it and its parents exactly once.                     | `src/features/game/__tests__/makeMainLine.test.tsx` |
| **TC-P13S22-10**     | Tier 2 (Controller) | A line nested at the first move becomes the game with its own comment and mark on the new game move; the whole tree is kept. | `src/features/game/__tests__/makeMainLine.test.tsx` |
| **TC-P13S22-11**     | Tier 2 (Controller) | Of two side lines that start with the same move, the chosen one (not the first) becomes the game; the whole tree is kept.    | same                                                |
| **TC-P13S22-E2E-01** | Tier 5 (Playwright) | Make main line plays `2. f4 exf4 3. Nf3`; the export keeps the old moves as a side line.                                     | `tests/e2e/make-main-line.spec.ts`                  |

---

## 2. Notes

- No skips, no real-time sleeps, no weakened assertions.
