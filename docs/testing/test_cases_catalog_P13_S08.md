# Test Cases Catalog — Phase 13 · Sprint 08: Chess960 in the App

**Sprint:** `P13-S08` (`claude/p13-s08-chess960-play`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S08-chess960-play.md` (v1.1 backlog `BL-1101`, part B)

---

## 1. Test Cases Matrix

| Test ID              | Tier                | Scenario & Expected Outcome                                                                                                                              | Location                                                    |
| :------------------- | :------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------- |
| **TC-P13S08-01**     | Tier 1 (Vitest)     | Chess960 castling is needed for a king off the e-file or a rook off a/h; not for the standard set-up, position 518, Shredder `HAha`, or no rights.       | `src/domain/chess/__tests__/variantAdapter.test.ts`         |
| **TC-P13S08-02**     | Tier 1              | Shredder rights on a standard set-up are rewritten as `KQkq`; Chess960-only rights and bad FENs give null.                                               | same                                                        |
| **TC-P13S08-03**     | Tier 1              | `createAdapterForFen` offers king-onto-rook castling (`O-O-O` to b1, `O-O` to h1) where needed and loads Shredder standard FENs in the standard adapter. | same                                                        |
| **TC-P13S08-04**     | Tier 1              | `createVariantAdapter` starts each variant at the expected FEN; a Chess960 PGN carries the Variant tag.                                                  | same                                                        |
| **TC-P13S08-05**     | Tier 1              | New-game options resolve a Chess960 number to its start FEN; a missing or invalid number uses the random source; standard ignores the number.            | `src/features/game/__tests__/chess960Session.test.ts`       |
| **TC-P13S08-06**     | Tier 1              | A Chess960 session castles king onto rook (`O-O`, king g1, rook f1) and exports `Variant`, `FEN` and `3. O-O`.                                           | same                                                        |
| **TC-P13S08-07**     | Tier 1              | Reset returns to the Chess960 start; a new start or rule set builds a fresh adapter and back.                                                            | same                                                        |
| **TC-P13S08-08**     | Tier 1              | A Chess960 save holds `variant` and `startFen`, passes the schema, restores with its moves and can continue; a standard save switches back.              | same                                                        |
| **TC-P13S08-09**     | Tier 1              | A Chess960 save without `startFen` loads the saved position with its castling rights; an invalid FEN fails.                                              | same                                                        |
| **TC-P13S08-10**     | Tier 1              | PGN import follows the Variant tag in both directions; a failed import keeps the game and rule set.                                                      | same                                                        |
| **TC-P13S08-11**     | Tier 1              | Variant tags Chess960, chess 960, Fischerandom and Fischer Random are recognized; others are standard.                                                   | same                                                        |
| **TC-P13S08-12**     | Tier 1              | Recovery accepts Chess960 saves with `KQkq` or rook-file castling rights and rejects bad FENs.                                                           | same                                                        |
| **TC-P13S08-13**     | Tier 1              | The board marks castling onto the own rook as a move, adds the king's c/g squares, and moving the king to c1 castles; enemy captures stay captures.      | same                                                        |
| **TC-P13S08-14**     | Tier 1              | The bridge sends `UCI_Chess960 true` before `position` only when it changes, and `false` when going back.                                                | `src/features/engine/__tests__/chess960Engine.test.ts`      |
| **TC-P13S08-15**     | Tier 1              | The engine service sets `chess960` for positions that need it, not for standard or position 518, and honours an explicit request.                        | same                                                        |
| **TC-P13S08-16**     | Tier 1              | Engine lines with king-onto-rook castling read `1. O-O-O O-O`.                                                                                           | same                                                        |
| **TC-P13S08-17**     | Tier 1              | The game-over check reads Chess960 and Shredder-FEN positions.                                                                                           | same                                                        |
| **TC-P13S08-18**     | Tier 1              | The position-number field accepts 0–959 and empty, and rejects other input.                                                                              | `src/features/game/__tests__/NewGameModalChess960.test.tsx` |
| **TC-P13S08-19**     | Tier 1 (RTL)        | Standard is the default; choosing Chess960 shows its options and hides the custom FEN.                                                                   | same                                                        |
| **TC-P13S08-20**     | Tier 1 (RTL)        | A number previews White's back rank (with an accessible label) and starts that position.                                                                 | same                                                        |
| **TC-P13S08-21**     | Tier 1 (RTL)        | An invalid number shows an error and blocks the start; Pick random fills a valid number; switching back starts a standard game.                          | same                                                        |
| **TC-P13S08-E2E-01** | Tier 3 (Playwright) | Start position 0 from New Game, play to castling, castle king onto rook, reload and resume with the castled position and `O-O` in the history.           | `tests/e2e/chess960.spec.ts`                                |

---

## 2. Notes

- No real-time sleeps; no skipped tests; no weakened assertions.
- Stockfish's Chess960 mode itself was checked in Sprint 07 (perft against `UCI_Chess960`); here the engine tests cover the protocol only.
