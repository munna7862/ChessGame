# Test Cases Catalog — Phase 13 · Sprint 20: PGN Comment Commands and Drawings

**Sprint:** `P13-S20` (`claude/p13-s20-pgn-drawings`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S20-pgn-drawings.md`

---

## 1. Test Cases Matrix

| Test ID              | Tier                | Scenario & Expected Outcome                                                                                                                    | Location                                           |
| :------------------- | :------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------- |
| **TC-P13S20-01**     | Tier 1 (Vitest)     | A comment splits into its words, its commands and the arrows and highlights they draw, in all four colours.                                    | `src/features/game/__tests__/pgnDrawings.test.tsx` |
| **TC-P13S20-02**     | Tier 1              | Bad items (unknown colour, same square, off the board) are ignored; a repeated arrow or square keeps its last colour.                          | same                                               |
| **TC-P13S20-03**     | Tier 1              | Replacing a comment's words keeps its commands; with neither left, the comment goes.                                                           | same                                               |
| **TC-P13S20-04**     | Tier 2 (fast-check) | For any comment, rewriting its words never changes its commands or drawings.                                                                   | same                                               |
| **TC-P13S20-05**     | Tier 4 (App)        | Commands are hidden in the move list and side lines; the reviewed move's and a side-line move's drawings show on the board; export keeps them. | same                                               |
| **TC-P13S20-06**     | Tier 4 (App)        | The Annotate dialog shows the words only and keeps the commands on save.                                                                       | same                                               |
| **TC-P13S20-07**     | Tier 4 (App)        | A 2,000-character comment on a move with an imported `[%clk]` saves; the limit counts only the words the player sees.                          | same                                               |
| **TC-P13S20-08**     | Tier 4 (App)        | A mark-only edit of a move whose command-only comment is over 2,000 characters saves and keeps every command.                                  | same                                               |
| **TC-P13S20-09**     | Tier 3 (Component)  | A refused save shows the reason and keeps the Annotate dialog open with the draft.                                                             | same                                               |
| **TC-P13S20-E2E-01** | Tier 5 (Playwright) | Clock times are hidden; reviewing `2. Nf3` shows its arrow and highlight; the live position shows none.                                        | `tests/e2e/pgn-drawings.spec.ts`                   |

---

## 2. Notes

- No skips, no real-time sleeps, no weakened assertions.
