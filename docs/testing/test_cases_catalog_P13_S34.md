# Test Cases Catalog — Phase 13 · Sprint 34: Puzzle Mode

**Sprint:** `P13-S34` (`claude/youthful-wright-27iijc`)  
**Owner:** SDET Architect  
**Reference:** [P13-S34-puzzle-mode.md](../../planning/sprints/P13-S34-puzzle-mode.md)

---

## 1. Test Cases Matrix

| Test ID              | Tier                  | Scenario & Expected Outcome                                                                                                                                                                                                                                                                                                            | Location                                                 |
| :------------------- | :-------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------- |
| **TC-P13S34-01**     | Tier 1 (Vitest)       | The bundled set: 600 puzzles that pass the Zod schema, ids unique, 200 in each band (Easy below 1300, Medium 1300 to 1799, Hard 1800 and above), at least 20 for each filter theme. Every FEN loads in the adapter and every line is legal from it, with 2 to 8 moves.                                                                 | `src/domain/puzzles/__tests__/puzzleSet.test.ts`         |
| **TC-P13S34-02**     | Tier 1                | Judging. Fixture B: after `b7b6`, `e2e8` is right and the reply is `a8e8`; `e2e7` is wrong; after `a8e8`, `e1e8` completes the line. Fixture A: the expected `e1e8` and the other mate `d1d8` are both right and complete the puzzle. Fixture C: `e7e8q` is right; `e7e8r` is wrong.                                                   | `src/domain/puzzles/__tests__/puzzleRun.test.ts`         |
| **TC-P13S34-03**     | Tier 1                | The outcome: completed with no wrong move, hint or shown solution is solved. A wrong move, a hint or the solution shown makes it failed, even when completed.                                                                                                                                                                          | same                                                     |
| **TC-P13S34-04**     | Tier 1 (+ fast-check) | Selection. The daily puzzle is the same for the same date, comes from the Medium band, and differs on the next date; across 365 dates every pick is valid. Practice with an injected random source returns only puzzles in the chosen band and theme, prefers unsolved ones, and falls back to solved ones when every match is solved. | `src/domain/puzzles/__tests__/puzzleSelection.test.ts`   |
| **TC-P13S34-05**     | Tier 1                | The build script's selection, run on a small fixture CSV: it applies the quality filters, fills the band and theme quotas in `PuzzleId` order, keeps only `id`, `fen`, `moves`, `rating` and `themes`, leaves out a row whose line is illegal, and gives the same output on a second run.                                              | `src/domain/puzzles/__tests__/buildPuzzleSet.test.ts`    |
| **TC-P13S34-06**     | Tier 1                | Progress in `metadata.puzzles`: solved and failed ids round-trip; solving adds one to the streak and can raise the best streak; failing sets the streak to zero; daily dates keep the last 31. An invalid value (`{ solved: 5 }`, a string) reads as no progress and is replaced on the next save.                                     | `src/features/training/__tests__/puzzleProgress.test.ts` |
| **TC-P13S34-07**     | Tier 4 (RTL)          | The Puzzles button opens the dialog. It shows the stats from saved progress, the daily puzzle with its solved mark, and the difficulty and theme choices. Start and the daily puzzle's button begin a puzzle and close the dialog.                                                                                                     | `src/features/training/__tests__/puzzlesApp.test.tsx`    |
| **TC-P13S34-08**     | Tier 4                | Starting fixture B after a 5+3 game: the board shows its FEN facing White (the user), untimed. The board takes no move until, after 0.5 s (fake timers), the app has played `b6`. The eval bar and engine lines are hidden even when switched on in settings, and Undo, Offer Draw and Resign are hidden.                              | same                                                     |
| **TC-P13S34-09**     | Tier 4                | Fixture B solved: `Re8+`, then after 0.5 s the app plays `Rxe8`, then `Rxe8#`. The bar says "Solved!" and shows the rating and themes. No result dialog opens, though the game ended in checkmate. Progress records the id as solved and the streak goes up by one.                                                                    | same                                                     |
| **TC-P13S34-10**     | Tier 4                | A wrong move in fixture B: `Re7` is shown, and after 0.6 s it is taken back and the bar says "Not the move. Try again." The position is as before. Finishing the line then says "Completed with help": progress records the id as failed and the streak is zero.                                                                       | same                                                     |
| **TC-P13S34-11**     | Tier 4                | Hint in fixture B draws a highlight on e2, and finishing the puzzle says "Completed with help" and counts it as failed. Show solution plays the rest of the line one move at a time and ends with "Solution shown", counted as failed.                                                                                                 | same                                                     |
| **TC-P13S34-12**     | Tier 4                | Fixture A: the other mate `Rd8#` completes the puzzle as solved.                                                                                                                                                                                                                                                                       | same                                                     |
| **TC-P13S34-13**     | Tier 4                | Ending a puzzle. Restart and Try again start the same puzzle again. Next puzzle starts another that matches the same filters. Exit removes the bar and the board then takes moves for both sides, and the eval bar, engine lines and player actions come back. New Game, loading a FEN and importing a PGN also end the puzzle.        | same                                                     |
| **TC-P13S34-14**     | Tier 4                | A relaunch during a puzzle offers the game as an ordinary game. After Continue there is no puzzle bar, and the daily puzzle's solved mark and the stats are still there.                                                                                                                                                               | same                                                     |
| **TC-P13S34-15**     | Tier 4                | Credit: the About dialog names the Lichess puzzle database and CC0.                                                                                                                                                                                                                                                                    | `src/components/AboutModal.test.tsx`                     |
| **TC-P13S34-E2E-01** | Tier 5 (Playwright)   | With the page clock fixed to a date, open Puzzles and start the daily puzzle that the test works out from `puzzles.json` for that date. Play its solution by clicking squares, waiting for each reply on the board. The bar says "Solved!" and the dialog's stats show 1 solved, also after a reload.                                  | `tests/e2e/puzzles.spec.ts`                              |

---

## 2. Golden FEN Fixtures

Each FEN is the position before the opponent's first move, as in the Lichess database. Every line was played through chess.js 1.4.0.

| Fixture         | FEN                                         | Moves (UCI)           | Line (SAN)                      | Notes                                                                            |
| :-------------- | :------------------------------------------ | :-------------------- | :------------------------------ | :------------------------------------------------------------------------------- |
| **A** mate in 1 | `6k1/5ppp/p7/8/8/8/5PPP/3RR1K1 b - - 0 1`   | `a6a5 e1e8`           | `1... a5 2. Re8#`               | `d1d8` (`Rd8#`) is also mate and must be accepted.                               |
| **B** mate in 2 | `r5k1/1p3ppp/8/8/8/8/4RPPP/4R1K1 b - - 0 1` | `b7b6 e2e8 a8e8 e1e8` | `1... b6 2. Re8+ Rxe8 3. Rxe8#` | `e2e7` is a legal wrong move.                                                    |
| **C** promotion | `7k/4P3/8/8/8/8/8/K5r1 b - - 0 1`           | `g1g2 e7e8q`          | `1... Rg2 2. e8=Q+`             | `e7e8r` is legal and also gives check, but is wrong: the promotion piece counts. |

The app-level tests inject their own puzzle list through an App option, as the endgame tests inject drills, so a whole puzzle fits in a few moves and does not depend on the generated set.

---

## 3. Notes

- No skips, no real-time sleeps (Vitest fake timers; the E2E waits on the page and fixes the page clock's date), no weakened assertions.
- TC-P13S34-01 runs on the committed `puzzles.json`, so a rebuilt set must still pass it.
- Each rule is checked against its test: undoing it must make the matching test fail.
- Existing tests must pass unchanged. That is the regression check for ordinary games and the endgame trainer.
