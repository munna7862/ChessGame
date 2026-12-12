# Test Cases Catalog — Phase 13 · Sprint 23: Chess960 Positions by FEN

**Sprint:** `P13-S23` (`claude/p13-s23-chess960-fen`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S23-chess960-fen.md`

---

## 1. Test Cases Matrix

| Test ID              | Tier                | Scenario & Expected Outcome                                                                                         | Location                                           |
| :------------------- | :------------------ | :------------------------------------------------------------------------------------------------------------------ | :------------------------------------------------- |
| **TC-P13S23-01**     | Tier 1 (Vitest)     | Shredder-FEN and X-FEN Chess960 positions validate as Chess960; the standard start as standard; a broken FEN fails. | `src/features/game/__tests__/chess960Fen.test.tsx` |
| **TC-P13S23-02**     | Tier 2 (fast-check) | Every Chess960 start position validates, as Chess960 exactly when king or rooks are off their standard squares.     | same                                               |
| **TC-P13S23-03**     | Tier 1              | Loading a Chess960 FEN drops the old move tree, castles onto the rook and exports `Variant "Chess960"`.             | same                                               |
| **TC-P13S23-04**     | Tier 1              | A Chess960 game loaded by FEN survives a restart.                                                                   | same                                               |
| **TC-P13S23-05**     | Tier 1              | A custom new-game position that needs Chess960 rules starts a Chess960 game; the standard start stays standard.     | same                                               |
| **TC-P13S23-06**     | Tier 4 (App)        | The FEN dialog names the Chess960 position, loads it, and the board castles onto the rook.                          | same                                               |
| **TC-P13S23-E2E-01** | Tier 5 (Playwright) | A Chess960 FEN loads from the FEN dialog and `e1` to `g1` castles.                                                  | `tests/e2e/chess960-fen.spec.ts`                   |

---

## 2. Notes

- No skips, no real-time sleeps, no weakened assertions.
