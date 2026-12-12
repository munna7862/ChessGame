# Test Cases Catalog — Phase 13 · Sprint 24: Game Review from a PGN's Own Evaluations

**Sprint:** `P13-S24` (`claude/p13-s24-pgn-eval-review`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S24-pgn-eval-review.md`

---

## 1. Test Cases Matrix

| Test ID              | Tier                | Scenario & Expected Outcome                                                                                                 | Location                                                 |
| :------------------- | :------------------ | :-------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------- |
| **TC-P13S24-01**     | Tier 1 (Vitest)     | `[%eval]` reads as centipawns or a signed mate; depth suffix ignored; `#0`, bad values and no command read as none.         | `src/features/analysis/__tests__/pgnEvalReview.test.tsx` |
| **TC-P13S24-02**     | Tier 2 (fast-check) | Any evaluation written in pawns reads back as the same centipawns.                                                          | same                                                     |
| **TC-P13S24-03**     | Tier 1              | The report marks the move that let a mate in as a blunder and takes the final mate from the position; first move 0.         | same                                                     |
| **TC-P13S24-04**     | Tier 1              | No report when a move lacks an evaluation, the move tree differs or is short, or the game is empty.                         | same                                                     |
| **TC-P13S24-05**     | Tier 4 (App)        | An imported game with evaluations shows its review, source note and "Analyze with engine" without an engine run.            | same                                                     |
| **TC-P13S24-06**     | Tier 4 (App)        | A game missing an evaluation shows the idle panel and "Analyze game" as before.                                             | same                                                     |
| **TC-P13S24-07**     | Tier 1              | A checkmate on the board wins over an imported `[%eval]` that claims the other side mates: mating move good, 100%, no loss. | same                                                     |
| **TC-P13S24-08**     | Tier 1              | An `[%eval]` too large to hold as whole centipawns, or a mate count that is not a whole number, reads as none.              | same                                                     |
| **TC-P13S24-E2E-01** | Tier 5 (Playwright) | An imported game with evaluations shows its review, the `??` move and "Analyze with engine".                                | `tests/e2e/pgn-eval-review.spec.ts`                      |

---

## 2. Notes

- No skips, no real-time sleeps, no weakened assertions.
