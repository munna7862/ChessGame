# Test Cases Catalog — Phase 13 · Sprint 11: Book Moves

**Sprint:** `P13-S11` (`claude/p13-s11-book-moves`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S11-book-moves.md` (v1.1 backlog `BL-1102`, part B)

---

## 1. Test Cases Matrix

| Test ID              | Tier                | Scenario & Expected Outcome                                                                                        | Location                                             |
| :------------------- | :------------------ | :----------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------- |
| **TC-P13S11-01**     | Tier 1 (Vitest)     | All 20 first moves are book moves; the openings with the most named lines (English, Queen's Pawn) come first.      | `src/domain/openings/__tests__/bookMoves.test.ts`    |
| **TC-P13S11-02**     | Tier 1              | After 1.e4 the Sicilian (`B20`) is first, and the main replies are listed.                                         | same                                                 |
| **TC-P13S11-03**     | Tier 1              | In the open Sicilian, 5...a6 is named `B90` Najdorf.                                                               | same                                                 |
| **TC-P13S11-04**     | Tier 1              | Only candidates whose position is named are kept; promotion is kept; malformed entries and FENs are skipped.       | same                                                 |
| **TC-P13S11-05**     | Tier 1              | Chess960, invalid and finished positions have no book moves.                                                       | same                                                 |
| **TC-P13S11-06**     | Tier 1              | Opening family sizes count named positions and are cached per table.                                               | same                                                 |
| **TC-P13S11-07**     | Tier 2 (fast-check) | Every book move from a random position is legal, has the same SAN and leads to a named position.                   | same                                                 |
| **TC-P13S11-08**     | Tier 4 (RTL)        | The panel shows a collapsed "Book moves (n)" section listing SAN, ECO code and name in the given order.            | `src/features/game/__tests__/bookMovesView.test.tsx` |
| **TC-P13S11-09**     | Tier 4              | With no book moves the panel shows no book section.                                                                | same                                                 |
| **TC-P13S11-10**     | Tier 4 (hook)       | The hook lists moves once the table loads, none if loading fails, and does not load when disabled.                 | same                                                 |
| **TC-P13S11-11**     | Tier 4 (App)        | The app lists book moves for the live position and follows history review.                                         | same                                                 |
| **TC-P13S11-E2E-01** | Tier 5 (Playwright) | Start shows 20 book moves; after 1.e4 the open list shows the Sicilian and fits 1200×800; after 1...c5 it updates. | `tests/e2e/book-moves.spec.ts`                       |

---

## 2. Notes

- No skips, no real-time sleeps, no weakened assertions.
