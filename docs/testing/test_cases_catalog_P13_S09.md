# Test Cases Catalog — Phase 13 · Sprint 09: PGN Variations, Comments and NAGs

**Sprint:** `P13-S09` (`claude/p13-s09-pgn-variations`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S09-pgn-variations.md` (v1.1 backlog `BL-1103`, part A)

---

## 1. Test Cases Matrix

All cases live in `src/domain/chess/__tests__/pgnTree.test.ts`.

| Test ID          | Tier                | Scenario & Expected Outcome                                                                                             |
| :--------------- | :------------------ | :---------------------------------------------------------------------------------------------------------------------- |
| **TC-P13S09-01** | Tier 1 (Vitest)     | An annotated game reads into a tree: main line, a variation with a nested variation, comments before and after, NAGs.   |
| **TC-P13S09-02** | Tier 1              | The tree's main line equals the moves today's `parsePgn` reads from the same game.                                      |
| **TC-P13S09-03** | Tier 1              | Attached move numbers, `0-0`, marks on the move or standing alone, and several NAGs on one move.                        |
| **TC-P13S09-04** | Tier 1              | Broken structure is rejected with `INVALID_PGN` and a clear message (ten cases), plus empty text and SetUp without FEN. |
| **TC-P13S09-05** | Tier 1              | Checking plays every line from the right position and keeps comments and NAGs.                                          |
| **TC-P13S09-06** | Tier 1              | Checking rewrites SAN the way the rules do (`Qxf7` → `Qxf7#`) and accepts UCI moves.                                    |
| **TC-P13S09-07** | Tier 1              | An illegal move in a side line is reported with its exact place.                                                        |
| **TC-P13S09-08** | Tier 1              | A game from a FEN checks from that position and is written with that position's move numbers.                           |
| **TC-P13S09-09** | Tier 1              | Writing gives move numbers, `N...` after comments and variations, `$n` NAGs, comments and variations.                   |
| **TC-P13S09-10** | Tier 1              | Writing then reading an annotated game gives the same tree and result.                                                  |
| **TC-P13S09-11** | Tier 1              | A game without variations is written exactly as `formatPgn` writes it.                                                  |
| **TC-P13S09-12** | Tier 2 (fast-check) | Random legal games with a random side line round-trip to the same tree and check (60 runs, fixed seed).                 |
| **TC-P13S09-13** | Tier 1              | A Chess960 game (position 0) with a side line checks under Chess960 castling; standard rules reject it.                 |

---

## 2. Notes

- Domain only; no E2E case in this part. Part B adds the move-list view and its E2E.
- No skips, no real-time sleeps, no weakened assertions.
