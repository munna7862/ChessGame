# Phase 13 · Sprint 32: Endgame Trainer

## Sprint Objective

Let the user practise classic endgames against the engine. The user picks a drill, such as "Mate with king and rook" or "Hold the Philidor position", plays it out from its position against a strong defender, and is told at the end whether they met the drill's goal. Solved drills are marked, so the user can see their progress.

## Origin

Chosen by the owner on 2026-12-19 as the sprint after Computer vs Computer. The master plan (`planning/master/ChessForge_Master_Plan.md` §38, V2 Roadmap, Training) lists "Endgame trainer". It needs no network, no new dependency and no native change, so it fits the local-first rules.

## Dependencies

Sprint 31 (Computer vs Computer), merged as #106 (`cac2567`).

## Current State (verified on `main` at `cac2567`)

- Training today is the coordinate drill (`src/features/training/`, opened by "Coordinate Training" in `GameActionDock`) and blindfold mode. There is no endgame practice.
- A Human vs Computer game from any position already works: `resolveNewGameSession({ mode: "human_vs_engine", initialFen, player1Color, difficulty })` and `handleStartNewGame` in `App.tsx`. The engine plays the other side and moves first when it is to move.
- The domain ends a game on its own on checkmate, stalemate, threefold repetition, the 50-move rule and insufficient material (`GameStatus.state`, `winner`, `drawReason`), so every drill reaches an outcome.
- Engine level 8 ("Grandmaster") is skill 20, depth 22, with a 5 s cap per move.
- On the user's turn against the computer, the eval bar and engine lines run when they are switched on (`App.tsx`, `useEvaluation` is paused only on the engine's turn). In a drill they would show the answer.
- **Restart** (`handleConfirmRestart`) calls `reset()` without the start position, and the chess.js adapter's `reset()` clears it, so a game from a custom position restarts from the standard starting position.
- Against the computer, the same person can offer a draw (`GameActionDock`, Offer Draw) and accept it in the draw dialog (`handleAcceptDraw` calls `agreeDraw()`). That works on a drill's position with no move played (owner review on #107).
- `GameSessionController.reset()` keeps the previous time control when it is given none, so a game set up without one after a timed game stays timed. The untimed preset is `TIME_CONTROL_PRESETS.find((p) => p.type === "none")` (owner review on #107).
- After an engine error, "Continue as two players" (`continueAsTwoPlayers`) makes both players human in the same game (owner review on #107).
- `GameResultModal` shows the result with "Rematch" and "New Game". It knows nothing about goals.
- The persisted state has an optional `metadata` record (`z.record(z.unknown())`) that `saveActiveGame` keeps. `PersistenceService` has no method to read or write an entry in it.
- A Human vs Computer game from a custom position autosaves and is offered on relaunch as an ordinary game.

## Scope

1. **Drills.** A fixed list in `src/features/training/endgameDrills.ts`: eight drills in three groups. Each has an id, a name, the user's side, a goal (win or hold), a one-line hint and its FEN. A hold drill also sets how many moves to hold: 20 for both. Every FEN is legal, and its result was checked with the bundled Stockfish (see the catalog).

   | Group        | Drill                         | You play | Goal |
   | :----------- | :---------------------------- | :------- | :--- |
   | Basic mates  | King and queen vs king        | White    | Win  |
   | Basic mates  | King and rook vs king         | White    | Win  |
   | Basic mates  | Two bishops vs king           | White    | Win  |
   | Basic mates  | Bishop and knight vs king     | White    | Win  |
   | Pawn endings | King and pawn: the key square | White    | Win  |
   | Pawn endings | King and pawn: the opposition | Black    | Hold |
   | Rook endings | Lucena position               | White    | Win  |
   | Rook endings | Philidor position             | Black    | Hold |

2. **Goals.** A pure function in `src/features/training/endgameTrainer.ts` turns the drill, the game status and the user's move count into "in progress", "achieved" or "not achieved":
   - **Win:** achieved when the user checkmates. Any other end, including stalemate, any draw, resigning or being checkmated, is not achieved.
   - **Hold:** achieved when the game ends in a draw by a rule (stalemate, threefold repetition, the 50-move rule or insufficient material), or when the user has made the drill's number of moves (20) without losing. The trainer then ends the game as a draw by agreement, so the result and the PGN show it. A draw by agreement counts only when the user has made the drill's number of moves, so an agreement before that earns nothing. Being checkmated or resigning is not achieved.
   - **No credit when the game stops being the drill:** the function also takes the players, and credits only the user against the engine. If the players change, for example after "Continue as two players", the drill ends without credit.
3. **Trainer dialog.** An "Endgame Training" button next to "Coordinate Training" opens a dialog listing the groups. Each drill shows its name, goal, side and a solved mark. Choosing one shows its hint and a **Start** button. Starting replaces the current game, as New Game does: a game against the computer from the drill's FEN, with the user on the drill's side, the board facing them, and the engine at level 8, named "Stockfish". The setup passes the untimed preset explicitly, so a drill started after a timed game is untimed too, and stays untimed after Try again and Restart.
4. **During a drill.**
   - A goal bar above the board names the drill and the goal, for example "Win: checkmate the lone king" or "Hold the draw: 3 of 20 moves". It has **Try again**, which restarts from the drill's position, and **Exit drill**, which keeps the game as an ordinary game.
   - **Restart** restarts the drill from its position, not from the standard start.
   - The eval bar and engine lines are hidden, because they would show the answer. They come back when the drill ends or the user exits it.
   - Undo works as in any game against the computer.
   - Offer Draw is hidden, and accepting a draw does nothing while a drill runs, so a drill cannot be ended by agreeing a draw with yourself. Resign stays, and ends the drill as not achieved.
   - **Resign resigns the user.** In every game against the computer, not only drills, Resign now resigns the user's side, whichever side is to move. Before, it resigned the side to move, so resigning while the engine thought resigned the engine. Games between two players keep the side to move.
   - After an engine error, the error banner offers **Restart engine** and **Exit drill** in place of "Continue as two players". Restarting the engine carries on with the drill.
   - Starting another game, loading a FEN or importing a PGN ends the drill.
5. **Result.** When the outcome is decided, the result dialog adds "Goal achieved" or "Goal not achieved". It offers **Try again** in place of Rematch, and **Next drill**. A screen reader announces the outcome.
6. **Progress.** Solved drill ids are saved locally under `metadata.endgameTrainer` as `{ solved: string[] }` and validated with Zod when read. An invalid value is ignored and replaced on the next save. `PersistenceService` gets methods to read and write one metadata entry. The versioned schema does not change.
7. **Recovery.** A drill in progress autosaves as an ordinary game against the computer. A relaunch offers it as such, without the goal bar (see Out of Scope).
8. **Sprint 31 housekeeping.** `task.md` and the Sprint 31 PR record record that #106 merged with CI green.

## Out of Scope

- Restoring the drill, with its goal bar and move count, after a relaunch.
- Tablebases, move-by-move feedback and hints beyond the one-line text.
- More drills, drills made by the user, puzzle mode and timed drills.
- Any engine, Tauri, CSP, dependency or workflow change.

## Expected Files / Areas

- `src/features/training/endgameDrills.ts`, `endgameTrainer.ts`, `endgameProgress.ts`, `EndgameTrainerModal.tsx` and `.css`, `DrillGoalBar.tsx` and `.css`, `index.ts`
- `src/features/game/GameActionDock.tsx` (button), `GameResultModal.tsx` (goal line and buttons)
- `src/domain/persistence/PersistenceService.ts` (read and write one metadata entry)
- `src/App.tsx` (start, try again, restart, exit, end a held drill as a draw, hide the eval bar and engine lines, no draw offers, error banner choices)
- `src/features/engine/EngineErrorBanner.tsx` (Exit drill in place of "Continue as two players" during a drill)
- Tests: `src/features/training/__tests__/endgameDrills.test.ts`, `endgameTrainer.test.ts`, `endgameTrainerApp.test.tsx`, `src/domain/persistence/__tests__/PersistenceService.test.ts`, `tests/e2e/endgame-trainer.spec.ts`
- `docs/testing/test_cases_catalog_P13_S32.md`, `docs/pull_requests/pr_P13_S32_endgame_trainer.md`, `task.md`

No protected Tier 1, 2 or 3 file changes. No new dependency, capability, CSP or workflow change.

## Acceptance Criteria

- [ ] The Endgame Training dialog lists the eight drills in three groups, each with its goal and side, and marks the solved ones.
- [ ] Starting a drill sets up its position, untimed, against the engine at level 8, with the user's side at the bottom. The engine moves first when it is to move.
- [ ] A win drill is achieved only by checkmate. Any other end is not achieved.
- [ ] A hold drill is achieved by a draw by rule or by 20 moves without losing. A draw agreed before the hold target, being checkmated or resigning is not achieved.
- [ ] During a drill no draw can be offered or accepted by the user, and a drill started after a timed game is untimed.
- [ ] After an engine error during a drill, the user can restart the engine and carry on, or exit; a drill never earns credit once the players have changed.
- [ ] Try again and Restart start the drill again from its position. Next drill starts the next one.
- [ ] The eval bar and engine lines stay hidden during a drill and come back after it.
- [ ] Solved drills stay marked after a relaunch, and an invalid saved value does not break startup.
- [ ] Ordinary games behave as before, and their existing tests pass unchanged.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.

## Owner Decisions (approved 2026-12-19)

The owner approved the plan with the recommended answer to each question below.

1. **Engine strength:** always level 8, so the defence is right (recommended), or let the user choose a level.
2. **Hold drills:** end after 20 moves held (recommended), after another number, or only when the game is drawn by a rule, which can take up to 50 moves.
3. **Progress:** keep the solved marks between launches (recommended), or not.
4. **Undo:** allowed, with a drill finished after an undo still counted as solved (recommended), or a drill marked solved only without undo.
