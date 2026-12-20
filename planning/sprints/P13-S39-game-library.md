# Phase 13 · Sprint 39: Game Library

## Sprint Objective

Keep the user's finished games on the computer. A game that ends is saved to a local **library**; the user can browse it, filter it, reopen any game for review and analysis, delete games, and export them as PGN. Nothing leaves the computer.

## Origin

Chosen by the owner on 2026-12-20 ("Plan the game library"), after the v1.3.0 release. It also makes the roadmap's remaining item, opening statistics, possible later from the user's own games, without a server (master plan §38, V2 Roadmap).

## Dependencies

None for the core. It records the opponent's Elo from Sprint 37 and the hints used from Sprint 38 when they exist; without them those fields are empty. See "Order" in [P13-S38](P13-S38-move-hints.md).

## Current State (verified on `main` at `549d358`)

- **Saved data:** one key, `chessforge_state_v1` (`PersistenceService.ts:22`), in the WebView's `localStorage`, validated by `PersistedStateV1Schema`: settings, the active game, and `metadata` (puzzle and drill progress). It is written on every move of a game in progress (`useGameRecovery.ts`, the auto-save effect).
- **When a game ends:** the same effect sees `sessionState.isGameOver` and clears the active game (`saveActiveGame(null)`, `useGameRecovery.ts:160`). Nothing of a finished game is kept after that.
- **Imported games:** importing a PGN (`handleImportPgn`, `App.tsx:1495`) loads a game that may already be over (`res.data.isGameOver`), so "the game is over" alone does not mean "a game was played here".
- **PGN:** `formatPgn` (`pgn.ts:342`) writes tags and moves; side lines and comments are kept in `pgnAnnotations` and written by `formatPgnGameTree`. Import reads them back, including Chess960 (`SetUp`/`FEN`/`Variant`).
- **Downloads:** PGN export saves through the browser download path (`PgnFileService.downloadPgnFile`, `URL.createObjectURL`); the Tauri capabilities are `core:default` only, with no file-system permission.
- **Storage size**, measured in Chromium 158 (the engine behind WebView2) on 2026-12-20: `localStorage` took 4.94 million characters of values (with keys, about 5.2 million) before `QuotaExceededError`. Today's saved state is a few kilobytes.
- **Opening name:** `useOpeningClassification` gives the ECO code and name of the current game.
- **How a game ends:** the domain's `GameState` (`src/domain/chess/types.ts:187`): `checkmate`, `stalemate`, `draw_fifty_moves`, `draw_threefold_repetition`, `draw_insufficient_material`, `draw_agreement`, `resigned`, `timeout`.
- **Game ids:** every New Game, Rematch, Restart and FEN start gets a new session id (`GameSessionController.ts:414`); a game restored after a restart keeps its saved id (`PersistedActiveGame.id`).
- **No undo after the end:** Undo is disabled once the game is over, from the button and from the shortcut (`handleUndo`, `App.tsx:1362`), so a finished game cannot be changed.
- **The action dock's utility row:** a three-column grid of six buttons, then a two-column row of four (Blindfold, Coordinate Training, Endgame Training, Puzzles; `.game-action-dock__util-pair`).

## Storage Design

- **Its own key:** `chessforge_library_v1`, separate from `chessforge_state_v1`, so the per-move auto-save does not rewrite the library, and a damaged library cannot block the app's main state. Written only when a game is added, changed or deleted. Read when it is first needed (a game ends or the dialog opens), not at start-up, so a large library does not slow the app's start. Resetting the settings does not touch it.
- **Validated:** a Zod schema `GameLibraryV1Schema` with `version: 1` and a list of entries. A library that fails validation is not used and not overwritten: the app shows that the library could not be read and offers to export the raw text before starting a new one (decision 4).
- **Built from the live session:** the entry is made from the game session at the moment it ends (moves, players, status, `hintsUsed`), in the same effect that clears the active-game save, before that save is cleared; the result comes from the domain's `winner`, not from the ending's name.
- **Each entry:** `id` (the game's session id), `savedAt`, `startedAt`, `endedAt`, `mode`, `variant`, `players` (name, colour, human or engine, and the engine's level or Elo), `result` (`1-0`, `0-1`, `1/2-1/2`), `termination` (the domain's `GameState`, above), `plies`, `eco` and `opening`, `timeControl` label, `hintsUsed` (per side), `starred`, and the game's full `pgn` (with side lines and comments). The summary fields let the list filter and sort without reading 500 PGNs.
- **Limits:** at most 500 games, and at most 1.5 million characters for the whole library (about 29% of the measured quota, leaving the rest for the app's state). A typical game's PGN is about 1,000 to 2,000 characters, so 500 games fit with room to spare. When a new game would pass a limit, the oldest games that are not starred are removed first, and the user is told how many. A single game over 100,000 characters (heavily annotated) is not saved, with a message. If the limits cannot be met without removing starred games (every other game is starred), the library is left exactly as it was, the new game is not saved, and the message says so and that Export PGN still saves the finished game (Kira's review of #113).
- **Writes can fail:** a `QuotaExceededError` or any write error leaves the library as it was and shows a toast; it never affects the active game or settings. The finished game stays on the board until the next game starts, so Export PGN still saves it, and the toast says so.

## Scope

1. **Saving:** when a game the user played in the app ends (checkmate, stalemate, a draw by the rules or by agreement, resignation, timeout), it is added to the library with its result. A game counts as played here if it was started by New Game, Rematch or Restart, from a FEN position, or restored after a restart. Imported PGN games are not added, even if the user plays one on to its end, and nor are games reopened from the library (scope 5). Puzzles and endgame drills are not added (they keep their own progress).
2. **One entry per game:** the entry's id is the game's session id, and adding a game whose id is already there replaces that entry instead of adding a second. A finished game cannot be undone (Current State), so this guards against the save running twice for the same ending, for example when the end-of-game effect runs again. A replacement keeps the existing entry's `starred` and `savedAt`, so a repeated save never undoes the user's star or moves the game in the date order (Kira's review of #113).
3. **Setting:** Settings › Gameplay › **Save finished games to the library**, on by default; a second toggle, **Include Computer vs Computer games**, off by default (decision 2).
4. **Library dialog**, from a **Library** button in the action dock's utility row (with a new icon in `AppIcons.tsx`) and the shortcut **Ctrl+L**. The button joins the row of Blindfold and the training buttons, which becomes three columns (Blindfold, Coordinate Training, Endgame Training / Puzzles, Library), so the dock keeps its two rows there and its height; the layout guards check that no label is clipped.
   - a list, newest first: date, players, result, how it ended, moves, opening, mode, and a star;
   - filters: result (won, lost, drawn, from the user's side), mode, opponent (name contains), opening (ECO or name contains), date range; sorting by date or length;
   - a count ("128 games, 3 shown") and an empty state with a short explanation;
   - for each game: **Open**, **Star**, **Export PGN**, **Delete** (with confirmation); for the shown games: **Export shown as PGN** (one file).
5. **Opening a game** loads its PGN into the board for review, as an import does (move list, side lines, comments, analysis, game review), with a banner "From your library: <players>, <date>" and **Close**. It is not added again when it is shown as over, and it does not replace the recovery save of a game in progress without asking: if a game, a puzzle or a drill is in progress (including a paused Computer vs Computer game), the dialog asks first, as New Game does.
6. **"You" in results:** won, lost and drawn are from the human's side in human vs computer; for human vs human and Computer vs Computer the filter uses White and Black instead (decision 3).
7. **Export:** through the existing download path (`PgnFileService`), so no new Tauri permission. File names like `chessforge-library-2026-12-20.pgn`.
8. **Accessibility and layout:** the dialog uses the existing modal pattern (focus trap, Escape), a real table with column headers, and works at 800×600; layout guards and screenshot tests cover it. With Sprint 38's two settings and this sprint's two, Settings › Gameplay grows by four switches: it scrolls inside the dialog at 800×600 with the footer in view.

## Out of Scope

- Opening statistics (a later sprint, from this library).
- Saving to files on disk, which needs a Tauri file-system permission and a security review (decision 5).
- Importing whole PGN files into the library; syncing or backup online.
- Editing a saved game's moves; saving games in progress.

## Owner Decisions

1. **Limits:** 500 games and 1.5 million characters, removing the oldest unstarred games first (recommended); or a different number.
2. **Which games are saved:** human vs human and human vs computer by default, Computer vs Computer only if turned on (recommended); or all modes, or only human vs computer.
3. **Results from the user's side:** won/lost/drawn for human vs computer, White/Black for the other modes (recommended); or White/Black everywhere.
4. **A damaged library:** keep it untouched, offer its raw text for export, and start a new one only when the user agrees (recommended); or start a new one automatically.
5. **Storage place:** `localStorage` with the limits above (recommended for this sprint); or a file in the app's data folder, which needs a Tauri file-system permission and the security review that goes with it.

## Expected Files

- `src/domain/library/` (new): schema, store (load, add or replace, delete, star, limits), filters, and their tests
- `src/features/library/` (new): `LibraryModal.tsx` and CSS, `useGameLibrary.ts`; `GameActionDock.tsx` and `GameActionDock.css`, `App.tsx`, `useGlobalShortcuts.ts`, `ShortcutsModal.tsx`, `AppIcons.tsx`
- `src/features/game/useGameRecovery.ts` (save on game end), settings schema and Gameplay settings
- E2E: finish a game and find it in the library; reopen it; filters; delete; export; storage limits with a seeded library; layout guards and reference screenshots
- `docs/testing/test_cases_catalog_P13_S39.md`, `task.md`, PR record

## Acceptance Criteria

- [ ] A finished game appears in the library once, with the right players, result, ending, moves and opening; saving the same ending again never adds a second entry, and keeps the entry's star and its original save time.
- [ ] Imported, reopened, puzzle and drill games are never added.
- [ ] Reopening a game shows the same moves, side lines and comments as when it was saved, including a Chess960 game.
- [ ] Filters, sorting, starring, deleting and exporting work, and the count matches.
- [ ] Past either limit, the oldest unstarred games are removed and the user is told; starred games are never removed automatically; when only starred games could make room, the library is unchanged, the new game is not saved and the user is told, with Export PGN still available.
- [ ] A write failure (quota or other) leaves the library and the active game unchanged and shows a message.
- [ ] A damaged library is never overwritten without the user's agreement.
- [ ] Opening the library with 500 games stays responsive (the list renders in under 100 ms in Chromium on the CI machine, measured and recorded).
- [ ] The page and dialog fit at 800×600 and the desktop sizes (layout guards); no new Tauri permission.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, screenshot tests, build, Windows Tauri compilation.
