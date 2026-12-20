# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 39: Game Library**  
Branch: `claude/p13-s39-game-library`, PR #116 (https://github.com/munna7862/ChessGame/pull/116). Plan: `planning/sprints/P13-S39-game-library.md`. Owner decisions: the plan's recommendations (owner's request on 2026-12-20 to build Sprints 37 to 39 in order). Sprint 37 merged as #114 (`4dc2904`) and Sprint 38 as #115 (`c96697e`) on 2026-12-20; their review logs are in their PR records (`docs/pull_requests/pr_P13_S37_stockfish_19_elo.md`, `pr_P13_S38_move_hints.md`).

---

## Sprint Tasks Breakdown

- [x] **SM-1357**: [Scrum Master] Claim 41 in #69 covers Sprints 37 to 39.
- [x] **DEV-1358**: [Dev Architect / Senior SDE] `src/domain/library` (schema, store with limits and starred games kept, filters, storage that never overwrites a damaged library); `useGameLibrary` (lazy load); auto-save when a game ends (not imported, puzzles, drills; Computer vs Computer only when on); Library dialog with filters, paging, star, delete, open with banner, export.
- [x] **DEV-1359**: [Dev Architect / Senior SDE] Settings › Gameplay switches, Library dock button and Ctrl+L, Shortcuts entry, six-column dock block.
- [x] **SDET-1360**: [SDET Architect] TC-P13S39-01 to -14, paging tests, E2E `game-library.spec.ts` (E2E-01 to -03), reference screenshots.
- [x] **SM-1361**: [Scrum Master] Three own review rounds (the third after main took Sprints 37 and 38, at the owner's request) and Kira's review; all findings fixed (log below). Kira confirmed her finding fixed on `d051292`.
- [x] **DO-1362**: [DevOps Engineer] CI green on `4a93fa0`; merged as #116 (`ff3cba4`) on 2026-12-20; CI green on `main`.

---

## Sprint Review Comments & Refinement Loop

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

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** Sprint 40 (release v1.4.0), planned in `planning/sprints/P13-S40-release-v1.4.0.md`
- **Sprint Status:** **DONE**
