# Phase 13 · Sprint 34: Puzzle Mode

## Sprint Objective

Let the user solve chess tactics offline. The user opens Puzzles, takes the daily puzzle or a practice puzzle filtered by difficulty and theme, and finds the winning moves on the board while the app plays the other side's replies. The app says at once whether each move is right, and keeps the user's solved count and streak.

## Origin

Chosen by the owner on 2026-12-19, after the v1.2.0 release. The master plan (`planning/master/ChessForge_Master_Plan.md` §38, V2 Roadmap, Training) lists "Puzzle mode", "Daily puzzle" and "Tactical themes". Puzzles ship inside the app, so the feature needs no network at run time and fits the local-first rules.

## Dependencies

Sprint 33 (release v1.2.0), merged as #109 (`32100c9`) and published as v1.2.0.

## Puzzle Data

- **Source:** the Lichess puzzle database (`lichess_db_puzzle.csv.zst`, 6.2 million puzzles, last updated 2026-12-02). Checked on database.lichess.org on 2026-12-19: "Database exports are released under the Creative Commons CC0 license", for any use, with no permission needed. CC0 needs no attribution, but the About dialog and `README.md` credit it.
- **Format** (checked at the source): one CSV row per puzzle with 11 fields: `PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags,DailyDate`. Lichess's notes say:
  - `FEN` is the position before the opponent's move, and the first UCI move in `Moves` is the opponent's; the solution starts with the second.
  - The user's moves are "only moves", except for mates in one, where "any move that checkmates should win the puzzle".
- **What ships:** 600 puzzles in `src/domain/puzzles/puzzles.json`, about 110 KB. Each keeps only `id`, `fen`, `moves` (UCI), `rating` and `themes`. The file is loaded lazily on first use, as the ECO table (`ecoPositions.json`, 456 KB) already is.
- **How it is made:** `scripts/build_puzzle_set.mjs` streams the database's `.zst` file (311 MB) through Node's built-in zstd decompressor, so it needs no new dependency and does not store the file. The file is written by pzstd, so a small "skippable" frame comes before each block. Node's decompressor rejects those frames, so the script strips them first; a test on the first megabyte worked. It picks the set in a fixed, repeatable way, checks every line with chess.js, and writes the JSON. The script is committed, so anyone can rebuild the set.
  - Quality: popularity at least 90, at least 1,000 plays, rating deviation at most 80, and 2 to 8 moves in the line (1 to 4 for the user).
  - Difficulty: 200 Easy (rating below 1300), 200 Medium (1300 to 1799), 200 Hard (1800 and above).
  - Themes: at least 20 puzzles for each theme in the filter (scope 4).
  - Order: the file is sorted by `PuzzleId`, and the script takes candidates in that order until the quotas are met, then stops reading. Lichess ids are random, so this gives a varied but repeatable set.
  - Feasibility, from the first megabyte (19,309 puzzles): 4,256 pass the quality filters (983 Easy, 2,190 Medium, 1,083 Hard). The rarest filter theme is Back-rank mate, with 28. So every quota is met within the first few megabytes.
- **Network:** this session now uses a personal "ChessGame" environment that also allows database.lichess.org (approved by the owner on 2026-12-19). The app itself never goes online.

## Current State (verified on `main` at `32100c9`)

- Training today is the coordinate drill, blindfold mode and the endgame trainer (`src/features/training/`), opened from the action dock's utility row. There are no puzzles.
- A game from any position already works: `resolveNewGameSession({ mode, initialFen, player1Color, timeControl })` and `startNewSession` in `App.tsx`. The endgame trainer's untimed preset is `DRILL_TIME_CONTROL`.
- The board applies a move as soon as it is played: `useBoardInteraction` calls `game.makeMove` directly. Nothing can refuse a legal move first, but `GameSessionController.undo()` takes the last move back.
- In a game between two people, the board accepts a move from whichever side is to move. It is disabled only when the game is over or the engine is thinking or to move (`isInputDisabled`).
- The result dialog opens whenever the game is over (`isResultModalOpen = isGameOver && !hasDismissedResultModal`). A puzzle that ends in checkmate would open it.
- The board can draw square highlights and arrows (`moveDrawings`, `BoardAnnotations`), so far for drawings from PGN comments. A hint can use them.
- `GameActionDock` can hide Undo, Offer Draw and Resign (`hidePlayerActions`, used by Computer vs Computer).
- Restart starts an endgame drill again from its position (`handleConfirmRestart`). Other games restart from the standard start.
- `PersistenceService.loadMetadataEntry` and `saveMetadataEntry` keep one validated entry in the saved state's `metadata`, as the endgame trainer does under `endgameTrainer`.
- Node 22.23 in this environment has `zlib.createZstdDecompress`, so the build script needs no package.

## Scope

1. **Puzzle set.** The script and the generated `puzzles.json` described above. A pure module `src/domain/puzzles/` holds the Zod schema, the loader, and the selection and judging functions. The data is validated when loaded; an invalid entry is left out.
2. **Solving rules** (pure, in `src/domain/puzzles/puzzleRun.ts`):
   - The app plays the opponent's first move, then waits for the user.
   - A user move is right if it is the expected move, promotion piece included, or if it gives checkmate, which ends the game and so completes the puzzle. Lichess accepts any mate in a mate in one.
   - After a right move, the app plays the next reply, until the line ends: then the puzzle is complete.
   - After a wrong move, the move stays on the board for a moment, is taken back, and the user tries again.
   - A puzzle counts as **solved** only if it is completed with no wrong move, no hint and the solution not shown. Otherwise it counts as **failed**, even when the user finishes it.
3. **Puzzles dialog.** A **Puzzles** button next to Endgame Training opens a dialog with:
   - **Daily puzzle:** one puzzle per calendar day, picked from the date alone, so it works offline and is the same for every install on that date. It is taken from the Medium band and marked once solved.
   - **Practice:** difficulty (Any, Easy, Medium, Hard) and theme (Any, or one of ten). Start picks a puzzle the user has not solved yet that matches both, and falls back to solved ones when none is left.
   - **Stats:** puzzles solved, puzzles tried, current streak and best streak.
4. **Themes in the filter:** Mate in 1, Mate in 2, Fork, Pin, Skewer, Discovered attack, Hanging piece, Back-rank mate, Sacrifice and Endgame (Lichess tags `mateIn1`, `mateIn2`, `fork`, `pin`, `skewer`, `discoveredAttack`, `hangingPiece`, `backRankMate`, `sacrifice`, `endgame`).
5. **Playing a puzzle.**
   - Start replaces the current game, as New Game does. It sets up an untimed game between two people from the puzzle's FEN, with the user named "You", the other side named "Puzzle", and the board facing the user.
   - The board takes moves only on the user's turn while the puzzle runs.
   - A puzzle bar above the board shows the task ("Find the best move for White"), then "Correct, keep going", "Not the move. Try again.", and at the end "Solved!", "Completed with help" or "Solution shown". Its buttons are **Hint**, **Show solution**, **Next puzzle** (once the puzzle ends) and **Exit**.
   - **Hint** highlights the square of the piece to move.
   - **Show solution** plays the rest of the line one move at a time.
   - The puzzle's rating and themes are shown once it ends, so they do not give the answer away.
   - The eval bar and engine lines are hidden. Undo, Offer Draw and Resign are hidden.
   - Restart starts the same puzzle again. New Game, loading a FEN and importing a PGN end the puzzle.
   - Exit keeps the position as an ordinary game between two people.
   - The result dialog is not shown while a puzzle runs, even when its last move is checkmate. The puzzle bar gives the result.
6. **Timing.** The opponent's moves come after a short pause (0.5 s), and a wrong move is taken back after 0.6 s, so the user sees what happened. Tests use fake timers.
7. **Progress.** Saved under `metadata.puzzles` and validated with Zod when read. It holds the solved and failed ids, the current and best streaks, and the dates on which the daily puzzle was solved (the last 31). An invalid value is ignored and replaced on the next save. Solving a puzzle adds one to the streak; failing one sets it to zero.
8. **Recovery.** A puzzle in progress autosaves as an ordinary game. A relaunch offers it as such, without the puzzle bar, as the endgame trainer does.
9. **Credit.** The About dialog and `README.md` say that the puzzles come from the Lichess puzzle database (CC0).
10. **Sprint 33 housekeeping.** `task.md` and the Sprint 33 PR record record that #109 merged and that v1.2.0 is published.

## Out of Scope

- A puzzle rating for the user, and choosing puzzles by it.
- Downloading new puzzles, or any network use at run time.
- Puzzle history, retrying failed puzzles as a list, puzzle storm or timed modes.
- Analysing a puzzle with the engine after it ends. Exit, then the ordinary game tools, covers that.
- Any engine, Tauri, CSP, dependency or workflow change.

## Expected Files / Areas

- `scripts/build_puzzle_set.mjs` (new), `src/domain/puzzles/puzzles.json` (generated), `src/domain/puzzles/` (schema, loader, `puzzleRun.ts`, `puzzleSelection.ts`, `index.ts`)
- `src/features/training/puzzleProgress.ts`, `PuzzlesModal.tsx` and `.css`, `PuzzleBar.tsx` and `.css`, `index.ts`
- `src/features/game/GameActionDock.tsx` (Puzzles button)
- `src/components/AboutModal.tsx` and `README.md` (credit)
- `src/App.tsx` (start, opponent replies, judging, take-back, hint drawing, show solution, restart, next, exit, no result dialog, hidden eval and player actions)
- Tests: `src/domain/puzzles/__tests__/` (set integrity, judging, selection, script selection on a small fixture), `src/features/training/__tests__/puzzleProgress.test.ts`, `puzzlesApp.test.tsx`, `tests/e2e/puzzles.spec.ts`
- `docs/testing/test_cases_catalog_P13_S34.md`, `docs/pull_requests/pr_P13_S34_puzzle_mode.md`, `task.md`

No protected Tier 1, 2 or 3 file changes. No new dependency, capability, CSP or workflow change.

## Acceptance Criteria

- [ ] The bundled set holds 600 valid puzzles, 200 in each difficulty band, at least 20 for each filter theme, every line legal, every id unique.
- [ ] The daily puzzle is the same for a given date and changes with the date, with no network.
- [ ] Practice picks an unsolved puzzle that matches the chosen difficulty and theme.
- [ ] Starting a puzzle shows its position facing the user, plays the opponent's first move, and then takes the user's move only on their turn.
- [ ] A right move is answered by the line's reply; a wrong move is taken back; any checkmating move is accepted.
- [ ] A puzzle counts as solved only without a wrong move, hint or shown solution. Stats and streaks update, and stay after a relaunch.
- [ ] Hint highlights the piece to move; Show solution plays the rest of the line.
- [ ] During a puzzle the eval bar, engine lines, Undo, Offer Draw, Resign and the result dialog stay hidden, and they come back after it.
- [ ] Restart, Next puzzle, Exit, New Game, loading a FEN and importing a PGN behave as described in scope 5.
- [ ] An invalid saved value does not break startup.
- [ ] Ordinary games and the endgame trainer behave as before, and their existing tests pass unchanged.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.

## Open Decisions for the Owner

1. **Puzzle set:** 600 puzzles from the Lichess CC0 database (recommended), a smaller or larger set, or another source.
2. **Wrong moves:** take the move back and let the user try again, counting the puzzle as failed (recommended), or end the puzzle at the first wrong move.
3. **Rating:** solved count and streaks only (recommended), or also a local puzzle rating used to pick puzzles.
4. **Daily puzzle:** from the Medium band (recommended), or from any band.
