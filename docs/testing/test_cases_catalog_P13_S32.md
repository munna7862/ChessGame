# Test Cases Catalog — Phase 13 · Sprint 32: Endgame Trainer

**Sprint:** `P13-S32` (`claude/youthful-wright-27iijc`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S32-endgame-trainer.md`

---

## 1. Test Cases Matrix

| Test ID              | Tier                | Scenario & Expected Outcome                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | File                                                          |
| :------------------- | :------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------ |
| **TC-P13S32-01**     | Tier 1 (Vitest)     | The drill list has eight drills in three groups with unique ids. Every FEN passes `validateFen`, loads in the adapter and is not a finished game. Its side to move, the user's side and the goal match the plan's table, and every hint is filled in.                                                                                                                                                                                                                                                                        | `src/features/training/__tests__/endgameDrills.test.ts`       |
| **TC-P13S32-02**     | Tier 1              | Win goal: the user's checkmate (`Re8#` from the mate fixture) is achieved. A stalemate by the user (`Qg6` from the stalemate fixture), threefold repetition, the 50-move rule, insufficient material, resigning and being checkmated are not achieved. A game still running is in progress.                                                                                                                                                                                                                                  | `src/features/training/__tests__/endgameTrainer.test.ts`      |
| **TC-P13S32-03**     | Tier 1              | Hold goal: each draw by rule is achieved (`Kxf2` from the bare-kings fixture gives insufficient material; stalemate, threefold repetition and the 50-move rule too). A draw by agreement is achieved only once the user has made the drill's number of moves: at 0 and at 19 moves it is not achieved, at 20 it is. Being checkmated or resigning is not achieved. A running game is in progress after 19 user moves and achieved after 20. A drill whose players changed (both human) is not achieved, whatever the result. | same                                                          |
| **TC-P13S32-04**     | Tier 1              | `PersistenceService` reads and writes `metadata.endgameTrainer`. The solved ids round-trip. An invalid value (`{ solved: 5 }`, a non-object) reads as no progress, does not break `load()`, and is replaced on the next save. `activeGame`, settings and other metadata entries are left as they were.                                                                                                                                                                                                                       | `src/domain/persistence/__tests__/PersistenceService.test.ts` |
| **TC-P13S32-05**     | Tier 4 (RTL)        | "Endgame Training" opens the dialog. It lists three groups and eight drills, each with its goal and side, and marks the drills saved as solved. Choosing a drill shows its hint and Start. Escape closes the dialog and returns focus to the button.                                                                                                                                                                                                                                                                         | `src/features/training/__tests__/endgameTrainerApp.test.tsx`  |
| **TC-P13S32-06**     | Tier 4              | Through the app, with the mock engine and fake timers, start a 5+3 game, then start "King and pawn: the opposition". The board shows the drill's FEN with Black at the bottom and no clock. The engine searches first, at level 8's skill level. The goal bar reads "Hold the draw: 0 of 20 moves". The eval bar and engine lines stay hidden although both are switched on. The game is still untimed after the engine's first move, after Try again and after Restart.                                                     | same                                                          |
| **TC-P13S32-07**     | Tier 4              | With an injected mate-in-one drill: the user plays `Re8#`. The result dialog says "Goal achieved", the drill is marked solved and is still marked after a relaunch. Next drill starts the next drill in the list.                                                                                                                                                                                                                                                                                                            | same                                                          |
| **TC-P13S32-08**     | Tier 4              | With an injected stalemate-in-one drill: the user plays `Qg6`, and the result dialog says "Goal not achieved". Try again brings back the drill's FEN with an empty move list. Restart during a drill also returns to the drill's FEN, not to the standard start.                                                                                                                                                                                                                                                             | same                                                          |
| **TC-P13S32-09**     | Tier 4              | Hold drills through the app. During the Philidor drill Offer Draw is not shown, and a draw agreed through the session at zero moves ends the drill as "Goal not achieved" with nothing saved. With the injected bare-kings drill, `Kxf2` ends the game drawn and "Goal achieved" shows. With an injected hold drill of 2 moves and mock engine replies, the trainer agrees the draw after the user's second move, and "Goal achieved" shows and is saved.                                                                    | same                                                          |
| **TC-P13S32-10**     | Tier 4              | Ending a drill: Exit drill removes the goal bar, and the eval bar and engine lines come back. New Game, loading a FEN and importing a PGN also end the drill. The result dialog of an ordinary game has no goal line and keeps Rematch.                                                                                                                                                                                                                                                                                      | same                                                          |
| **TC-P13S32-11**     | Tier 4              | A relaunch during a drill offers the game as an ordinary game against the computer. After Continue there is no goal bar.                                                                                                                                                                                                                                                                                                                                                                                                     | same                                                          |
| **TC-P13S32-12**     | Tier 4              | A mock engine crash during a drill: the error banner offers Restart engine and Exit drill, not "Continue as two players". Nothing is saved as solved. After Restart engine the engine searches the drill's position again and Try again works. If the players are changed to two humans anyway (through `continueAsTwoPlayers`), the drill ends with no credit and no goal bar.                                                                                                                                              | same                                                          |
| **TC-P13S32-E2E-01** | Tier 5 (Playwright) | With the real engine: open the dialog and start "King and pawn: the opposition". The engine makes the first move, and the goal bar shows. Try again restores the drill's position with an empty move list. Then start "King and queen vs king", resign, and check that "Goal not achieved" shows.                                                                                                                                                                                                                            | `tests/e2e/endgame-trainer.spec.ts`                           |

---

## 2. Golden FEN Fixtures

### 2.1 Drill positions

Each FEN is legal (chess.js 1.4.0). Its result was checked with the engine the app ships (`stockfish.js` 10.0.2) run in Node on 2026-12-19. There is no tablebase offline, so these are engine scores for textbook positions. Scores are from White's side.

| Drill                         | FEN                                  | You play | Goal | Stockfish             |
| :---------------------------- | :----------------------------------- | :------- | :--- | :-------------------- |
| King and queen vs king        | `8/8/8/3k4/8/8/8/Q3K3 w - - 0 1`     | White    | Win  | mate in 12 (depth 18) |
| King and rook vs king         | `8/8/8/4k3/8/8/8/R3K3 w - - 0 1`     | White    | Win  | +55.04 (depth 18)     |
| Two bishops vs king           | `8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1`   | White    | Win  | +56.77 (depth 18)     |
| Bishop and knight vs king     | `8/8/8/4k3/8/8/8/2B1KN2 w - - 0 1`   | White    | Win  | +49.23 (depth 16)     |
| King and pawn: the key square | `4k3/8/3K4/8/4P3/8/8/8 w - - 0 1`    | White    | Win  | mate in 14 (depth 18) |
| King and pawn: the opposition | `8/8/4k3/8/4P3/4K3/8/8 w - - 0 1`    | Black    | Hold | +0.09 (depth 22)      |
| Lucena position               | `1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1` | White    | Win  | +54.94 (depth 22)     |
| Philidor position             | `3k4/1R6/r7/3PK3/8/8/8/8 b - - 0 1`  | Black    | Hold | +0.09 (depth 22)      |

The first candidate for the opposition drill, `4k3/8/4K3/4P3/8/8/8/8 w - - 0 1`, scored +61 (a win for White, since the white king is already on a key square) and was replaced.

### 2.2 Test-only drills

| Fixture          | FEN                                  | Move   | Result                                       |
| :--------------- | :----------------------------------- | :----- | :------------------------------------------- |
| Mate in one      | `6k1/5ppp/4R3/8/8/8/8/6K1 w - - 0 1` | `Re8#` | checkmate (existing fixture, `TC-STATUS-06`) |
| Stalemate in one | `7k/8/8/6Q1/8/8/8/6K1 w - - 0 1`     | `Qg6`  | stalemate                                    |
| Bare kings       | `8/8/8/8/8/8/4kP2/7K b - - 0 1`      | `Kxf2` | draw by insufficient material                |

Each result was checked with chess.js.

---

## 3. Notes

- No skips, no real-time sleeps (Vitest fake timers; the E2E waits on the page, not on time), no weakened assertions.
- The app-level tests inject their own drills through the dialog's `drills` option, so a whole drill fits in one or two moves.
- Each fix or feature is checked against its test: undoing it must make the matching test fail.
- Existing tests must pass unchanged. That is the regression check for ordinary games.
- After the owner's plan review on #107: a draw by agreement earns credit only at the hold target (`-03`, `-09`), drills are set up with the untimed preset and checked after a timed game (`-06`), and the engine-error fallback cannot earn credit (`-03`, `-12`).
