# Test Cases Catalog — Phase 13 · Sprint 10: Side Lines from Imported PGN

**Sprint:** `P13-S10` (`claude/p13-s10-pgn-variation-view`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S10-pgn-variation-view.md` (v1.1 backlog `BL-1103`, part B)

---

## 1. Test Cases Matrix

| Test ID              | Tier                | Scenario & Expected Outcome                                                                                                | Location                                                    |
| :------------------- | :------------------ | :------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------- |
| **TC-P13S10-01**     | Tier 1 (Vitest)     | An annotated import keeps its checked tree in the session state.                                                           | `src/features/game/__tests__/pgnAnnotationsSession.test.ts` |
| **TC-P13S10-02**     | Tier 1              | A plain import, a new game and restoring a plain game carry no annotations.                                                | same                                                        |
| **TC-P13S10-03**     | Tier 1              | Annotations stay through undo and moves that follow the main line.                                                         | same                                                        |
| **TC-P13S10-04**     | Tier 1              | A move off the main line drops them for good, also after undo.                                                             | same                                                        |
| **TC-P13S10-05**     | Tier 1              | Export of the imported game writes side lines, comments and NAGs back with the current tags.                               | same                                                        |
| **TC-P13S10-06**     | Tier 1              | Export keeps the annotations of the moves played when the game is shorter or longer (updated in P13-S12).                  | same                                                        |
| **TC-P13S10-07**     | Tier 1              | Annotations by ply, NAG symbols (known and `$n`) and side-line move labels.                                                | same                                                        |
| **TC-P13S10-08**     | Tier 1              | A side-line move's snapshot shows the position, last move and check square after it.                                       | same                                                        |
| **TC-P13S10-09**     | Tier 4 (RTL)        | The move list shows comments, NAGs and nested side lines; the active move is marked; a click reports path, move and label. | `src/features/game/__tests__/pgnVariationView.test.tsx`     |
| **TC-P13S10-10**     | Tier 4              | Without annotations the move list has no notes and unchanged text.                                                         | same                                                        |
| **TC-P13S10-11**     | Tier 4 (App)        | A side-line move shows its position read-only with a banner; Back to game returns to the live position.                    | same                                                        |
| **TC-P13S10-12**     | Tier 4 (App)        | Choosing a main-line move leaves the side line for normal review.                                                          | same                                                        |
| **TC-P13S10-13**     | Tier 4 (App)        | The PGN export dialog keeps the side lines.                                                                                | same                                                        |
| **TC-P13S10-E2E-01** | Tier 5 (Playwright) | Import, view `2... exf4` on the board, check the move list fits at 1200×800, go back, export with the side line.           | `tests/e2e/pgn-variations.spec.ts`                          |

---

## 2. Notes

- No skips, no real-time sleeps, no weakened assertions.
