# Test Cases Catalog — Phase 13 · Sprint 14: Try a Move from a Reviewed Position

**Sprint:** `P13-S14` (`claude/p13-s14-explore-side-lines`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S14-explore-side-lines.md`

---

## 1. Test Cases Matrix

| Test ID              | Tier                | Scenario & Expected Outcome                                                                                     | Location                                                |
| :------------------- | :------------------ | :-------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------ |
| **TC-P13S14-01**     | Tier 1 (Vitest)     | A move from a reviewed position of a plain game starts a side line; the live game and its moves are unchanged.  | `src/features/game/__tests__/sideLineEditing.test.ts`   |
| **TC-P13S14-02**     | Tier 1              | Moves continue a line, branch as nested side lines, and go to an existing side-line or main-line move.          | same                                                    |
| **TC-P13S14-03**     | Tier 1              | Illegal moves, the live position as anchor and unknown side-line ids are refused, leaving no tree.              | same                                                    |
| **TC-P13S14-04**     | Tier 1              | The user's side lines are saved in the snapshot and restored; a new game drops them.                            | same                                                    |
| **TC-P13S14-05**     | Tier 1              | Live moves played after a side line extend the tree's main line; export keeps both.                             | same                                                    |
| **TC-P13S14-06**     | Tier 1              | A Chess960 game's side line is checked by Chess960 rules and restored.                                          | same                                                    |
| **TC-P13S14-07**     | Tier 2 (fast-check) | Any sequence of added side-line moves leaves a tree that formats, re-parses and checks as legal PGN.            | same                                                    |
| **TC-P13S14-08**     | Tier 4 (App)        | "Try a move" shows only in review; tried moves become the shown side line and continue it; live game unchanged. | `src/features/game/__tests__/exploreSideLines.test.tsx` |
| **TC-P13S14-09**     | Tier 4 (App)        | Playing the game's own move goes back to it; after "Stop trying moves" the board is read-only again.            | same                                                    |
| **TC-P13S14-10**     | Tier 4 (App)        | Jumping to the live position ends trying moves; reviewing again starts with it off.                             | same                                                    |
| **TC-P13S14-E2E-01** | Tier 5 (Playwright) | A tried move becomes a side line, is kept after reload and continue, and is in the exported PGN.                | `tests/e2e/explore-side-lines.spec.ts`                  |

---

## 2. Notes

- No skips, no real-time sleeps, no weakened assertions.
