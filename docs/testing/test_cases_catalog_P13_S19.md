# Test Cases Catalog — Phase 13 · Sprint 19: Keep the Move Tree When the Game Takes Another Move

**Sprint:** `P13-S19` (`claude/p13-s19-keep-lines-on-new-move`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S19-keep-lines-on-new-move.md`

---

## 1. Test Cases Matrix

| Test ID              | Tier                | Scenario & Expected Outcome                                                                                               | Location                                                  |
| :------------------- | :------------------ | :------------------------------------------------------------------------------------------------------------------------ | :-------------------------------------------------------- |
| **TC-P13S19-01**     | Tier 1 (Vitest)     | Undo to move 1 and play `1... d5`: the old continuation, with its side line, comment and marks, is `1... d5`'s side line. | `src/features/game/__tests__/keepLinesOnNewMove.test.tsx` |
| **TC-P13S19-02**     | Tier 1              | Playing `2. f4` promotes the `2. f4` side line to the main line; leaving it again branches again.                         | same                                                      |
| **TC-P13S19-03**     | Tier 1              | The kept tree is saved and restored.                                                                                      | same                                                      |
| **TC-P13S19-04**     | Tier 1              | A tree that already follows the game is returned unchanged.                                                               | same                                                      |
| **TC-P13S19-05**     | Tier 2 (fast-check) | For any game, the followed tree's main line is the game and the tree re-parses and checks as legal PGN.                   | same                                                      |
| **TC-P13S19-06**     | Tier 4 (App)        | Undo and another move in the app: the old move shows as a side line and the comments stay.                                | same                                                      |
| **TC-P13S19-E2E-01** | Tier 5 (Playwright) | Undo `3... a6`, play `3... Nf6`: `a6` shows as a side line and is exported as `3. Bb5 $1 Nf6 (3... a6 $6)`.               | `tests/e2e/keep-lines-on-new-move.spec.ts`                |

---

## 2. Updated Tests

- **TC-P13S10-04** now expects the old continuation as a side line instead of the tree being dropped.
- **TC-P13S12-03** now expects the side line to be saved and restored instead of no annotations being saved.

## 3. Notes

- No skips, no real-time sleeps, no weakened assertions.
