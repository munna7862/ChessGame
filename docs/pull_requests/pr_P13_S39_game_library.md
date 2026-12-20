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
- [ ] CI green, including E2E and screenshots
- [ ] Kira's review and two own review rounds
