# Phase 13 · Sprint 31: Computer vs Computer

## Sprint Objective

Let the user watch the engine play itself. Today a game is Human vs Human or Human vs Computer only. A Computer vs Computer game lets the user pick a strength for each side, start the game and watch it, with pause, resume and a choice of move speed, then review or export it like any other game.

## Origin

Requested by the owner on 2026-12-19. The master plan (`planning/master/ChessForge_Master_Plan.md` §4.1) lists "Computer vs Computer for development/testing only". This sprint makes it a user-facing mode. That change of scope needs the owner's sign-off (see Open Decisions).

## Dependencies

Sprint 30, release v1.1.0 (merged and tagged).

## Current State (verified on `main` at `936d328`)

- `GameModeSchema` (`src/features/game/types.ts`) allows only `human_vs_human` and `human_vs_engine`.
- `PlayerConfig` already has `type: "human" | "engine"` and its own `difficulty`, so both players can be engines.
- `useEngineOpponent` already plays whenever the side to move is an engine, using that player's difficulty. With two engines it would chain moves with no gap and no way to stop. The shared engine handles one search at a time, so the two sides take turns on the same worker, and the CPU limit stays as it is.
- The game ends on its own on checkmate, stalemate, threefold repetition, the 50-move rule or insufficient material, so an engine game cannot run forever.
- `PersistedActiveGameSchema` (`src/domain/persistence/schema.ts`) has its own two-value `mode` enum. A two-engine snapshot fails `saveActiveGame()` with `VALIDATION_FAILED` at `activeGame.mode` (owner review on #106).
- Restoring a timed game can start or reset its clocks. `App.tsx` treats any growth in history length as a new move and starts the clock, and `useClock` resets the balances when the time control object changes.
- A standard game started from a custom FEN loses its moves on recovery. `toSnapshot()` saves `startFen` only for Chess960, so a standard restore replays the moves from the initial position, fails, and loads the current FEN with no history. An exported PGN then lacks the moves played before the save. This is an existing bug in every mode (owner review on #106).
- A plain PGN export from a position with Black to move numbers the moves wrongly. `formatPgn` (`src/domain/chess/pgn.ts`) always starts at `1.` with White and ignores the side to move and move number in the start FEN. From the fixture it writes `1. Nb3 Re8# 1-0` where the FEN calls for `1... Nb3 2. Re8# 1-0`. `formatPgnMoveTree` already numbers from the FEN correctly (owner review on #106).

## Scope

1. **Mode.** Add `engine_vs_engine` to `GameModeSchema` and to the `mode` enum of `PersistedActiveGameSchema`, so autosave can store the new mode. Both changes only add a value, so saved games from v1.1.0 still load.
2. **Setup.** `resolveNewGameSession` makes both players engines, each with its own difficulty (`whiteDifficulty`, `blackDifficulty`, default 4). Names default to "Stockfish (White)" and "Stockfish (Black)". The board faces White.
3. **New Game dialog.** Add a third card, "Computer vs Computer". It shows a difficulty picker for each side and hides the colour choice. Variant, Chess960, a custom FEN and time controls work as in other modes.
4. **Watching the game.**
   - `useEngineOpponent` takes `paused` and `moveDelayMs`. While paused it starts no search and cancels a running one. Each engine move waits at least `moveDelayMs` after the previous move, using an injectable timer so tests can use fake timers.
   - A playback bar, shown only in this mode, has Pause/Resume and a speed choice: Fast 0.25 s, Normal 1 s (default), Slow 2 s. Pause also pauses the clocks.
   - The game starts playing at once. A game recovered on launch starts paused, so the app never starts using the CPU on its own.
   - A recovered timed game keeps its saved balances while paused. Restoring the history must not count as new moves, and restoring the time control must not reset the clocks. After Resume, only the side to move counts down.
   - The time-control reset in `useClock` also wiped restored balances in the other modes. The fix (keep the balances when the session reports the clock's own time control) applies to every mode; a restored Human vs Human or Human vs Computer game still starts its clock as before.
   - While paused the clocks stay stopped, whatever adds moves (a recovered game, an imported PGN). Resume starts the side to move's clock, also when an import reset it. (Added after the implementation review.)
   - Loading a FEN restarts the engine's turn even when the position is the one already on the board, and a cancelled search never shows as thinking. The reload fix applies to Human vs Computer too. (Added after the implementation review.)
5. **What changes in this mode.** Board input is off. Undo, Offer Draw and Resign are hidden, and the undo shortcut does nothing (the app has no hint feature). Stepping back through moves and the move list work while paused. Post-game analysis and PGN export work once the game is over, as they do today.
6. **Engine errors.** "Restart engine" works as today. "Continue as two players" turns both sides into humans, as the current code already does.
7. **Other mode checks.** The recovery modal says "Computer vs Computer". Each `mode === "human_vs_engine"` check in `App.tsx` is reviewed and given the right behaviour for the new mode (undo, promoting a side line).
8. **Custom start positions survive recovery (fixes the existing bug).** `toSnapshot()` saves `startFen` for any game that did not start from the standard position, not only Chess960. A standard restore replays the moves from that position, so the history and the exported PGN keep every move. Saves without `startFen` keep the existing fallback. Chess960 saves with `startFen` continue to use Chess960 replay. The `startFen` field already exists and is optional, so the schema does not change.
9. **Move numbers in a plain PGN export (fixes the existing bug).** `formatPgn` numbers the moves from the start FEN's side to move and move number, as `formatPgnMoveTree` already does. A first move by Black is written `n... move`. Games from the standard start export exactly as before.
10. **A new game replaces the saved one (added after the implementation review).** New Game and Restart clear the save of the game they replace, in every mode, so a new game paused or left before its first move no longer brings the old one back on the next launch. Startup detection does not clear it, so a pending recovery is kept until the user continues or discards it.

## Out of Scope

- Evaluation bar and engine lines while an engine game is running. They stay "paused while the engine plays", as they are today. Running them while the game is paused is a later suggestion.
- Matches of several games, engine tournaments or opening books per side.
- Two engines searching at once.

## Expected Files / Areas

- `src/features/game/types.ts`, `NewGameModal.tsx` and `.css`, `GameRecoveryModal.tsx`, `GameActionDock.tsx` and `.css`, `index.ts`
- `src/features/game/GameSessionController.ts` (`toSnapshot()` start position, standard restore replay)
- `src/domain/persistence/schema.ts` (`mode` enum)
- `src/domain/chess/pgn.ts` (`formatPgn` move numbers), `src/domain/chess/__tests__/pgnImportExport.test.ts`
- `src/features/clock/useClock.ts` (restoring must not reset balances)
- `src/features/engine/useEngineOpponent.ts` (`paused`, `moveDelayMs`, `restartTurn`)
- `src/features/game/useGameRecovery.ts` (`clearSavedGame` for New Game and Restart)
- `src/features/game/EnginePlaybackBar.tsx` and `.css`, `enginePlayback.ts` (new)
- `src/App.tsx`
- `src/features/game/__tests__/computerVsComputer.test.tsx` (new), `src/features/engine/__tests__/useEngineOpponent.test.ts`, `src/domain/persistence/__tests__/PersistenceService.test.ts`
- `tests/e2e/computer-vs-computer.spec.ts` (new, real engine, page clock)
- `docs/testing/test_cases_catalog_P13_S31.md`, `docs/pull_requests/pr_P13_S31_computer_vs_computer.md`, `task.md`

No protected Tier 1, 2 or 3 file changes. No new dependency, capability, CSP or workflow change.

## Acceptance Criteria

- [ ] The New Game dialog offers Computer vs Computer with a difficulty for each side. Starting it plays a full game to a result without input.
- [ ] Pause stops the engine and the clocks within one move. Resume carries on from the same position. Speed changes apply from the next move.
- [ ] No engine move is played while paused, after a new game is started, or after the game is over.
- [ ] A Computer vs Computer game is saved by autosave and reloads with both difficulties. A v1.1.0 saved game still loads.
- [ ] A recovered Computer vs Computer game starts paused. Its clocks keep their saved balances, and no search starts and no move is played until Resume.
- [ ] A game started from a custom FEN keeps all its moves through recovery and export, with move numbers and sides that match the start FEN.
- [ ] The finished game can be analysed and exported, with both players' names in the PGN.
- [ ] Loading the current FEN again, or importing a PGN while paused, leaves playback working: a new search starts after the delay, and the clocks stay stopped until Resume.
- [ ] After New Game or Restart, the next launch never offers the game that was replaced.
- [ ] Human vs Human and Human vs Computer behave as before, apart from the fixes listed in scope (restored clock times, custom starts, PGN numbers, a reloaded FEN, the replaced save). Their existing tests pass unchanged.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.

## Open Decisions for the Owner

1. Approve moving Computer vs Computer from "development/testing only" to a user-facing mode.
2. Confirm the default speed (Normal, 1 s per move) and whether a game should start at once or wait for Play.
3. Confirm the sprint claim in coordination issue #69 (Claim 35).
