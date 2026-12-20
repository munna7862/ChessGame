# Pull Request: Phase 13 · Sprint 39 — Game Library

**Branch:** `claude/p13-s39-game-library` → `main` (opened on top of Sprint 38's branch, moved onto `main` once Sprints 37 and 38 merge)  
**Phase / Sprint:** Phase 13 · Sprint 39  
**Plan:** [P13-S39-game-library.md](../../planning/sprints/P13-S39-game-library.md) (merged in #113)  
**Catalog Reference:** [test_cases_catalog_P13_S39.md](../testing/test_cases_catalog_P13_S39.md)  
**Coordination:** claimed in #69 (Claim 41, Sprints 37 to 39)

---

## Summary

- **Storage** (`src/domain/library/`): its own key `chessforge_library_v1`, validated by `GameLibraryV1Schema`, read only when first needed (a game ends or the dialog opens), written only when a game is added, starred or deleted. Limits: 500 games and 1.5 million characters; past either, the oldest unstarred games are removed and the user is told how many. A game over 100,000 characters is not saved. When only starred games could make room, the library is left exactly as it was and the game is not saved. A failed write (quota or other) changes nothing and says that Export PGN still saves the game on the board. A damaged library is never used or overwritten: the dialog offers its stored text for export and replaces it only after the user confirms.
- **Saving:** when a game played here ends (every ending: checkmate, stalemate, each draw rule, agreement, resignation, timeout), the entry is built from the live session: players with the computer's level or Elo, result from the domain's `winner`, termination, plies, ECO and opening, time control, hints used per side, and the full PGN with side lines and comments. One entry per game id; saving again replaces it and keeps the star and the first save time. The decision is made once, when the game ends.
- **Not saved:** imported PGN games (also when played on to their end), games reopened from the library, puzzles, drills, Computer vs Computer unless its setting is on, and anything with saving off. Imported games carry an `imported` mark in the session and in the recovery save. Loading a FEN now gives the game a new id, so a game from a loaded position is never taken for the game before.
- **Settings › Gameplay:** Save finished games to the library (on) and Include Computer vs Computer games (off, disabled while saving is off).
- **Library dialog** (Library button in the dock's training block, which becomes three to a row and keeps two rows; Ctrl+L): filters for result (won, lost against the computer; drawn; White or Black won), mode, player name, opening, date range; sorting by date or length; the count ("128 games, 3 shown"); an empty state; per game Star, Open, PGN export and Delete with a confirmation; Export shown as PGN (`chessforge-library-YYYY-MM-DD.pgn`).
- **Opening a game** loads its PGN as an import does, with the banner "From your library: <players>, <date>"; Close starts a new two-player game. If a game, puzzle or drill is in progress, the app asks first.

**Owner decisions** (each takes the plan's recommendation): 500 games and 1.5 million characters; Computer vs Computer only when turned on; won/lost/drawn against the computer and White/Black otherwise; a damaged library kept until the user agrees; `localStorage`, with no new Tauri permission.

## Tests

| Case                          | Where                                                              |
| :---------------------------- | :----------------------------------------------------------------- |
| TC-P13S39-01 to -08           | `src/domain/library/__tests__/library.test.ts`                     |
| TC-P13S39-06, -07, -09 to -14 | `src/features/library/__tests__/gameLibraryApp.test.tsx` (the app) |
| TC-P13S39-E2E-01 to -03       | `tests/e2e/game-library.spec.ts`                                   |

## Review log

**Own review round 1 (Claude, 2026-12-20, `08b09b0`)**

- [UX] -> [SDE]: BLOCKING - The shared `.modal-dialog` width (480px) won over `.library-modal`, so the table scrolled sideways and hid Open, PGN and Delete (seen on the new 1200×800 screenshot). **Fixed**: two-class selector, a sticky actions column, and the flex row moved inside the cell so the `td` stays a table cell. E2E-03 now checks that the actions are in view and the dialog is wider than 900px from 1200px.
- [SDET] -> [SDET]: NON-BLOCKING - E2E-02 read the row count straight after the click; React 19 commits that update in a microtask, so the count could be 0 (CI on `5a05455`). **Fixed**: the timer runs from the click until the 500 rows are in the page.
- [UX] -> [SDE]: SUGGESTION - "the 1 oldest unstarred game was removed" read oddly. **Fixed**: one game reads "the oldest unstarred game was removed".

**Own review round 2 (Claude, 2026-12-20, `c0875d0`)**

- [A11Y] -> [SDE]: NON-BLOCKING - The star button changed its name to "Unstar" while `aria-pressed` was true, so a screen reader heard "Unstar, pressed". **Fixed**: the name stays "Star this game" and `aria-pressed` gives the state.
- [SDE] -> [SDE]: BLOCKING - With E2E-02 now timing the real render (CI on `c0875d0`), 500 rows took about 245 ms against the plan's 100 ms. **Fixed**: the list draws 50 rows and a "Show more games (N left)" button adds 50 at a time; new filters start from the first page, and Export shown still covers every match. E2E-02 times the first page and clicks through to all 500 rows; `libraryModalPaging.test.tsx` covers the paging.
- [UX] -> [PO]: NOTE - At 1200px the Mode column sits partly under the sticky actions; the table scrolls sideways to show it. Kept.

**Kira's review (2026-12-20, `c0875d0`)**

- [Kira] -> [SDE]: BLOCKING - Opening a library game replaced a game with no move yet without asking (a new game against the computer, a FEN start, a paused Computer vs Computer game at its start). **Fixed**: only the untouched board (two players, standard start, no move, no clock) opens without the question; TC-P13S39-13 gains the zero-move cases and fails without the fix.

**Own review round 3 (Claude, 2026-12-20, after main took Sprints 37 and 38, at the owner's request)**

- [SDE] -> [SDE]: NONE - Main merged in (`c96697e`); the conflicts came from the squash merges of #114 and #115 and were resolved to this branch's side, whose content already held both (the merged tree equals `main` plus Sprint 39). The diff against `main` is Sprint 39 only.
- [UX] -> [SDE]: NON-BLOCKING - With paging, "Export shown as PGN" (the plan's label) could read as the drawn rows only. **Fixed**: its tooltip says it exports all the games that match the filters, including any not drawn yet; tested.
- [SDE] -> [SDE]: NONE - Checked: a game ended once is saved once (Undo is off after the end), imported or reopened games are never saved, a Load FEN game gets its own id, Ctrl+L is ignored while typing and while a dialog is open, the confirmation wording fits a zero-move game, and `addGame` never removes a starred game or the game being saved.

## Automated Verification & Quality Gates (local)

| Gate                 | Command                                                | Result                                                                            |
| :------------------- | :----------------------------------------------------- | :-------------------------------------------------------------------------------- |
| Format, lint         | `npm run format:check`, `npm run lint`                 | Pass                                                                              |
| Typecheck and build  | `npm run build` (`tsc -b`), `tsc -p tsconfig.e2e.json` | Pass                                                                              |
| Unit and integration | `npx vitest run`                                       | 212 files, 1,620 tests passed                                                     |
| E2E and screenshots  | CI                                                     | Run in CI: Playwright's browser could not be downloaded in the build environment. |

## Security & Desktop Safety

No capability, CSP, header or permission change; the library stays in the WebView's `localStorage`, and exports use the existing download path.

## Definition of Done

- [x] Scope complete
- [x] Unit, integration and component tests green locally
- [x] CI green, including E2E and screenshots, on `4a93fa0`; merged as #116 (`ff3cba4`) on 2026-12-20
- [x] Kira's review and two own review rounds
