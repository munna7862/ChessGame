# Phase 13 · Sprint 34: Puzzle Mode

## Sprint Objective

Let the user solve chess tactics offline. The user opens Puzzles, takes the daily puzzle or a practice puzzle filtered by difficulty and theme, and finds the winning moves on the board while the app plays the other side's replies. The app says at once whether each move is right, and keeps the user's solved count and streak.

## Origin

Chosen by the owner on 2026-12-19, after the v1.2.0 release. The master plan (`planning/master/ChessForge_Master_Plan.md` §38, V2 Roadmap, Training) lists "Puzzle mode", "Daily puzzle" and "Tactical themes". Puzzles ship inside the app, so the feature needs no network at run time and fits the local-first rules.

## Dependencies

Sprint 33 (release v1.2.0), merged as #109 (`32100c9`) and published as v1.2.0.

## Puzzle Data

- **Source:** the Lichess puzzle database (`lichess_db_puzzle.csv.zst`, 6.2 million puzzles; the file is dated 2026-12-01). Checked on database.lichess.org on 2026-12-19: "Database exports are released under the Creative Commons CC0 license", for any use, with no permission needed. CC0 needs no attribution, but the About dialog and `README.md` credit it.
- **Format** (checked at the source): one CSV row per puzzle with 11 fields: `PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags,DailyDate`. Lichess's notes say:
  - `FEN` is the position before the opponent's move, and the first UCI move in `Moves` is the opponent's; the solution starts with the second.
  - The user's moves are "only moves", except for mates in one, where "any move that checkmates should win the puzzle".
- **What ships:** 600 puzzles in `src/domain/puzzles/puzzles.json`: 162 KB as formatted JSON, which the build puts in its own lazily loaded chunk of 119 KB (33 KB compressed). Each keeps only `id`, `fen`, `moves` (UCI), `rating` and `themes`. The file also records where it came from: the source, the licence, the database's date and the selection settings, so a rebuild can be compared. It is loaded lazily on first use, as the ECO table (`ecoPositions.json`, 456 KB) already is.
- **How it is made:** `scripts/build_puzzle_set.mjs` reads the database's `.zst` file (311 MB) from a local path or from standard input, and streams it through Node's built-in zstd decompressor, so it needs no new dependency and does not store the file. The script makes no network request itself, as `generate_eco_openings.mjs` reads local files; the download is a separate step, for example `curl -sL https://database.lichess.org/lichess_db_puzzle.csv.zst | node scripts/build_puzzle_set.mjs -`. The file is written by pzstd: it is a series of zstd frames of about 8.8 MB each, and a small "skippable" frame before each one gives its size. Node's zstd decoder rejects the skippable frames when streaming, and it decodes only the first of several frames, so the script reads each frame's size and decompresses the frames one by one (`decompressPzstd`). It was checked on the first two frames (64 MB of text across the frame boundary) and on the whole file. It picks the set in a fixed, repeatable way, checks every line with chess.js, and writes the JSON. The script is committed, so anyone can rebuild the set. Its selection and decoding functions are exported for the test, with their types in `src/test/scripts-declarations.d.ts`, beside those of `extract_release_notes.mjs`; ESLint does not check `scripts/`.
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
- The board is locked only when the game is over or the engine has the move, so a puzzle whose line ends without checkmate would leave the board open.
- The board can draw square highlights and arrows (`moveDrawings`, `BoardAnnotations`), so far for drawings from PGN comments. A hint can use them.
- `GameActionDock` can hide Undo, Offer Draw and Resign (`hidePlayerActions`, used by Computer vs Computer). Hiding the button does not block Undo's keyboard shortcut (Ctrl+Z, `handleUndo` through `useGlobalShortcuts`), which works in any game between two people.
- `GameSessionController.undo()` also takes back a move that ended the game, such as a stalemate.
- Engine evaluation runs whenever the eval bar or engine lines are switched on, except during an endgame drill (`isDrillInProgress`). Game review (`canAnalyzeGame`) and exploring side lines while stepping through the moves (`canExplore`) are offered in any game between two people.
- Restart starts an endgame drill again from its position (`handleConfirmRestart`). Other games restart from the standard start.
- `PersistenceService.loadMetadataEntry` and `saveMetadataEntry` keep one validated entry in the saved state's `metadata`, as the endgame trainer does under `endgameTrainer`.
- Node 22.23 in this environment has `zlib.zstdDecompressSync` and `zlib.createZstdDecompress`, so the build script needs no package. Both decode only the first frame of several (found while implementing).

## Scope

1. **Puzzle set.** The script and the generated `puzzles.json` described above. A pure module `src/domain/puzzles/` holds the Zod schema, the loader, and the selection and judging functions. The data is validated when loaded; an invalid entry is left out.
2. **Solving rules** (pure, in `src/domain/puzzles/puzzleRun.ts`):
   - The app plays the opponent's first move, then waits for the user.
   - A user move is right if it is the expected move, compared in UCI with the promotion piece included, or if it gives checkmate, which ends the game and so completes the puzzle. Lichess accepts any mate in a mate in one.
   - After a right move, the app plays the next reply, until the line ends: then the puzzle is complete.
   - After a wrong move, the move stays on the board for a moment, is taken back, and the user tries again. A wrong move that ends the game, such as a stalemate, is taken back too.
   - A puzzle counts as **solved** only if it is completed with no wrong move, no hint and the solution not shown. Otherwise it counts as **failed**, even when the user finishes it.
   - The result is recorded at once: as failed at the first wrong move, hint or Show solution, so leaving the puzzle does not avoid it, and as solved when a clean run completes. Leaving before either records nothing.
   - Only the first recorded result of each puzzle counts. Playing a puzzle again later, by Restart, Next puzzle or the daily puzzle, does not change the stats or the streak, and the bar says it is a replay.
3. **Puzzles dialog.** A **Puzzles** button next to Endgame Training opens a dialog with:
   - **Daily puzzle:** one puzzle per local calendar day, picked from the date alone: the Medium band's puzzles in a fixed order, indexed by the number of days since a fixed date. So it works offline, and the same app version shows the same puzzle on the same date on every computer. With 200 Medium puzzles it repeats after 200 days. The card shows the puzzle's id, and "Solved" or "Failed" once that puzzle has a result, wherever it was played.
   - **Practice:** difficulty (Any, Easy, Medium, Hard) and theme (Any, or one of ten). The dialog shows how many puzzles match both, and Start is disabled when none do: each theme has at least 20 puzzles in the whole set, but not in every band. Start picks a matching puzzle the user has not played yet, then one they failed, then one they solved.
   - **Stats:** solved (puzzles whose recorded result is solved), tried (puzzles with any recorded result), current streak and best streak.
4. **Themes in the filter:** Mate in 1, Mate in 2, Fork, Pin, Skewer, Discovered attack, Hanging piece, Back-rank mate, Sacrifice and Endgame (Lichess tags `mateIn1`, `mateIn2`, `fork`, `pin`, `skewer`, `discoveredAttack`, `hangingPiece`, `backRankMate`, `sacrifice`, `endgame`).
5. **Playing a puzzle.**
   - Start replaces the current game, as New Game does, and ends an endgame drill in progress; starting an endgame drill ends a puzzle. It sets up an untimed game between two people from the puzzle's FEN, with the user named "You", the other side named "Puzzle", and the board facing the user.
   - The board takes moves only on the user's turn, and not while a reply or a take-back is pending. Once the puzzle has ended it takes no move until Next puzzle or Exit.
   - A puzzle bar above the board shows the task ("Find the best move for White"), then "Correct, keep going", "Not the move. Try again.", and at the end "Solved!", "Completed with help" or "Solution shown". Screen readers announce each message (`role="status"`). Its buttons are **Hint**, **Show solution**, **Next puzzle** (once the puzzle ends) and **Exit**. Hint and Show solution are disabled while a reply or take-back is pending.
   - **Hint** highlights the square of the piece to move, until the user moves.
   - **Show solution** plays the rest of the line one move at a time.
   - **Next puzzle** uses the practice filters last chosen in the dialog (Any and Any at first), also after the daily puzzle.
   - The puzzle's rating and themes are shown once it ends, so they do not give the answer away.
   - No engine evaluation runs, as in an endgame drill, so the eval bar and engine lines are off. Game review and exploring side lines are not offered; stepping back through the moves still works, to look only.
   - Undo, Offer Draw and Resign are hidden, and Undo's keyboard shortcut does nothing.
   - Restart starts the same puzzle again. New Game, loading a FEN and importing a PGN end the puzzle.
   - Exit keeps the position as an ordinary game between two people, and the tools above come back.
   - The result dialog is not shown while a puzzle runs, even when its last move is checkmate. The puzzle bar gives the result. Exit after such a puzzle does not open it either.
6. **Timing.** The opponent's moves come after a short pause (0.5 s), and a wrong move is taken back after 0.6 s, so the user sees what happened. Tests use fake timers.
7. **Progress.** Saved under `metadata.puzzles` and validated with Zod when read. It holds the solved and failed ids (at most 600 short ids, a few KB) and the current and best streaks. The daily puzzle's mark comes from these ids, so no dates are stored. An invalid value is ignored and replaced on the next save. A first result of solved adds one to the streak; a first result of failed sets it to zero.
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

- `scripts/build_puzzle_set.mjs` (new; its types in `src/test/scripts-declarations.d.ts`), `src/domain/puzzles/puzzles.json` (generated), `src/domain/puzzles/` (schema, loader, `puzzleRun.ts`, `puzzleSelection.ts`, `index.ts`)
- `src/features/training/puzzleProgress.ts`, `PuzzlesModal.tsx` and `.css`, `PuzzleBar.tsx` and `.css`, `index.ts`
- `src/features/game/GameActionDock.tsx` (Puzzles button)
- `src/components/AboutModal.tsx` and `README.md` (credit)
- `src/App.tsx` (start, opponent replies, judging, take-back, hint drawing, show solution, restart, next, exit, drill and puzzle ending each other, no result dialog, no evaluation, review or exploring, hidden player actions, blocked Undo shortcut, locked board)
- Tests: `src/domain/puzzles/__tests__/` (set integrity, judging, selection, script selection on a small fixture), `src/features/training/__tests__/puzzleProgress.test.ts`, `puzzlesApp.test.tsx`, `tests/e2e/puzzles.spec.ts`
- `docs/testing/test_cases_catalog_P13_S34.md`, `docs/pull_requests/pr_P13_S34_puzzle_mode.md`, `task.md`

No protected Tier 1, 2 or 3 file changes. No new dependency, capability, CSP or workflow change.

## Acceptance Criteria

- [ ] The bundled set holds 600 valid puzzles, 200 in each difficulty band, at least 20 for each filter theme, every line legal, every id unique.
- [ ] The daily puzzle is the same for a given date and changes with the date, with no network.
- [ ] Practice picks a matching puzzle not played yet, then a failed one, then a solved one; with no match, Start is disabled.
- [ ] Starting a puzzle shows its position facing the user, plays the opponent's first move, and then takes the user's move only on their turn.
- [ ] A right move is answered by the line's reply; a wrong move is taken back, also one that ends the game; any checkmating move is accepted.
- [ ] A puzzle counts as solved only without a wrong move, hint or shown solution. A failure is recorded at once, only the first result of a puzzle counts, and stats and streaks stay after a relaunch.
- [ ] Hint highlights the piece to move; Show solution plays the rest of the line.
- [ ] During a puzzle no evaluation runs, game review and exploring are off, Undo (with its shortcut), Offer Draw, Resign and the result dialog stay hidden, and the board is locked after the end. All of it comes back after Exit, with no result dialog.
- [ ] Restart, Next puzzle, Exit, New Game, loading a FEN, importing a PGN and starting an endgame drill behave as described in scope 5.
- [ ] An invalid saved value does not break startup.
- [ ] Ordinary games and the endgame trainer behave as before, and their existing tests pass unchanged.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.

## Owner Decisions (approved 2026-12-19)

The owner approved the plan with the recommended answer to each question below.

1. **Puzzle set:** 600 puzzles from the Lichess CC0 database (recommended), a smaller or larger set, or another source.
2. **Wrong moves:** take the move back and let the user try again, counting the puzzle as failed, with only the first result of each puzzle counting (recommended), or end the puzzle at the first wrong move.
3. **Rating:** solved count and streaks only (recommended), or also a local puzzle rating used to pick puzzles.
4. **Daily puzzle:** from the Medium band (recommended), or from any band.
