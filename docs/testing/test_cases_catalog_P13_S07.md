# Test Cases Catalog — Phase 13 · Sprint 07: Chess960 Rules

**Sprint:** `P13-S07` (`claude/p13-s07-chess960-rules`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S07-chess960-rules.md` (v1.1 backlog `BL-1101`, part A)

---

## 1. Test Cases Matrix

| Test ID          | Tier                | Scenario & Expected Outcome                                                                                                      | Location                                             |
| :--------------- | :------------------ | :------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------- |
| **TC-P13S07-01** | Tier 1 (Vitest)     | Numbers 518, 0 and 959 give `RNBQKBNR`, `BBQNNRKR` and `RKRNNQBB`.                                                               | `src/domain/chess/__tests__/chess960.test.ts`        |
| **TC-P13S07-02** | Tier 1              | All 960 back ranks are distinct, bishops on opposite colours, king between the rooks.                                            | same                                                 |
| **TC-P13S07-03** | Tier 2 (fast-check) | A back rank maps back to its number (either case); an illegal rank gives null.                                                   | same                                                 |
| **TC-P13S07-04** | Tier 1              | Start FEN mirrors the back rank with `KQkq`; -1, 960, 1.5 and NaN are rejected.                                                  | same                                                 |
| **TC-P13S07-05** | Tier 1              | A random number comes from the supplied source and stays in 0–959.                                                               | same                                                 |
| **TC-P13S07-06** | Tier 1 (perft)      | Standard start 20 / 400 / 8,902 and Kiwipete 48 / 2,039 through the Chess960 adapter.                                            | `src/domain/chess/__tests__/chess960Adapter.test.ts` |
| **TC-P13S07-07** | Tier 1 (perft)      | Seven Chess960 positions match Stockfish `go perft` (one to depth 3: 21 / 528 / 12,189).                                         | same                                                 |
| **TC-P13S07-08** | Tier 1              | Castling lands king on g/c and rook on f/d from b1, from g1 (king stays) and when king and rook swap.                            | same                                                 |
| **TC-P13S07-09** | Tier 1              | No castling through an occupied or attacked square, out of check, or when the moving rook was shielding the destination (X-ray). | same                                                 |
| **TC-P13S07-10** | Tier 1              | makeMove takes the rook square or, when no king step goes there, the g/c square; from f1, g1 stays an ordinary king move.        | same                                                 |
| **TC-P13S07-11** | Tier 1              | Moving a castling rook or losing it to a capture removes only that right; X-FEN field updates.                                   | same                                                 |
| **TC-P13S07-12** | Tier 1              | Reads X-FEN and Shredder-FEN, writes X-FEN; an inner rook keeps its file letter.                                                 | same                                                 |
| **TC-P13S07-13** | Tier 1              | Malformed or impossible castling fields are rejected (`INVALID_FEN`) and leave the game unchanged.                               | same                                                 |
| **TC-P13S07-14** | Tier 1              | Undo restores board, castling rights and history; undo with no moves reports `NO_MOVE_TO_UNDO`.                                  | same                                                 |
| **TC-P13S07-15** | Tier 1              | Threefold repetition is detected, and castling rights are part of the repeated position.                                         | same                                                 |
| **TC-P13S07-16** | Tier 1              | Checkmate, stalemate, insufficient material, 50-move rule, resign / timeout / draw, reset to the adapter's own start.            | same                                                 |
| **TC-P13S07-17** | Tier 1              | makeMove errors match the standard adapter (square, piece, turn, promotion, illegal).                                            | same                                                 |
| **TC-P13S07-18** | Tier 1              | PGN export has `Variant`, `SetUp` and `FEN`, imports back to the same game; a bad PGN leaves the game unchanged.                 | same                                                 |
| **TC-P13S07-19** | Tier 2 (fast-check) | Random games from random start numbers: FEN round-trips, every listed move is accepted, undo returns to the start.               | same                                                 |

---

## 2. Notes

- Perft expectations were produced with the repository's own `stockfish.js` (`setoption name UCI_Chess960 value true`, `go perft N`); 40 random Chess960 positions matched to depth 3 during development.
- Castling moves use the king-takes-own-rook form (`b1a1`), which is what Stockfish expects in Chess960 mode.
