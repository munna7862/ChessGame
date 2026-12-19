# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 31: Computer vs Computer**  
Branch: `claude/youthful-wright-27iijc`. Follows Sprint 30 (v1.1.0, tagged). Requested by the owner on 2026-12-19. Plan: `planning/sprints/P13-S31-computer-vs-computer.md`.

---

## Sprint Tasks Breakdown

- [x] **SM-1331**: [Scrum Master] Sprint plan `planning/sprints/P13-S31-computer-vs-computer.md`; scope, out of scope and open decisions.
- [x] **SM-1332**: [Scrum Master] Owner approved the open decisions on 2026-12-19 (user-facing mode, Normal 1 s default, starts at once); claim in #69 (Claim 35).
- [x] **CDA-1331**: [Chess Domain Architect] Confirmed draws (threefold, 50-move, insufficient material) end the game on their own, so an engine game always ends. No domain change.
- [x] **SDET-1361**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S31.md` (`TC-P13S31-01` to `-13`, `-E2E-01`; `-14` to `-18` added after the implementation review).
- [x] **DEV-1331**: [Dev Architect / Senior SDE] `engine_vs_engine` mode, per-side difficulty in `resolveNewGameSession`, third card in the New Game dialog.
- [x] **DEV-1332**: [Dev Architect / Senior SDE] `paused` and `moveDelayMs` in `useEngineOpponent`; `EnginePlaybackBar` with Pause/Resume and speed; clocks pause with it.
- [x] **DEV-1333**: [Dev Architect / Senior SDE] Mode checks in `App.tsx` (input, undo and its shortcut, draw offer, resign, side lines); recovery label and start paused; a restored timed game keeps its clock balances (`useClock`, every mode).
- [x] **DEV-1334**: [Dev Architect / Senior SDE] `engine_vs_engine` in `PersistedActiveGameSchema`; `toSnapshot()` saves `startFen` for any custom start and a standard restore replays from it.
- [x] **CDA-1332**: [Chess Domain Architect] `formatPgn` numbers moves from the start FEN's side to move and move number (`TC-P13S31-13`).
- [x] **SEC-1331**: [Security Officer] No capability, CSP, dependency, Tauri or workflow change (diff of protected files against `main` is empty); the engine stays one shared worker and a paused game cancels its search.
- [x] **SDET-1362**: [SDET Architect] Catalog scripted. Local gates: format, lint (0 warnings), typecheck, `npm test` (192 files, 1,404 tests), build, and Playwright (all pass except 2 that also fail on the base commit locally, see below).
- [x] **PO-1331**: [Product Owner] UX review from screenshots of the dialog and the playback bar; one fix (active speed not highlighted).
- [x] **DEV-1335**: [Dev Architect / Senior SDE] Second implementation review: a FEN reloaded as it was restarts the engine's turn (`restartTurn`); a paused game keeps its clocks stopped whatever adds moves, and Resume starts a reset clock; a cancelled search no longer shows as thinking; a new game or a restart clears the save it replaces.
- [x] **SDET-1363**: [SDET Architect] `TC-P13S31-14` to `-18`, each checked by undoing its fix. Local gates: format, lint (0 warnings), typecheck, `npm test` (192 files, 1,409 tests), build, and Playwright (131 of 133 pass; the same 2 local failures).
- [ ] **DO-1331**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S31_computer_vs_computer.md`; implementation added to #106.

---

## Sprint Review Comments & Refinement Loop

- [PO (owner review on #106)] -> [SM/SDET]: BLOCKING - `PersistedActiveGameSchema` has its own two-value `mode` enum, so autosave fails for a two-engine game. **Addressed in the plan:** scope 1, the file list and `TC-P13S31-02` (save and reload through `PersistenceService`).
- [PO (owner review on #106)] -> [SM/SDET]: BLOCKING - A restored timed game may start or reset its clocks (`App.tsx` history-length effect, `useClock` time control reset). **Addressed in the plan:** scope 4 and `TC-P13S31-10` (unequal balances, fake time past the delay, nothing changes until Resume).
- [PO (owner review on #106)] -> [SM/SDET]: NON-BLOCKING - Standard games from a custom FEN lose their history on recovery (`startFen` saved only for Chess960). **Taken into scope:** scope 8 and `TC-P13S31-12`.
- [PO (owner re-review on #106)] -> [SM/CDA]: NON-BLOCKING - A plain PGN export from a Black-to-move FEN writes `1. Nb3 Re8#` instead of `1... Nb3 2. Re8#` (`formatPgn` ignores the start FEN). **Taken into scope:** scope 9, `CDA-1332`, exact move text in `TC-P13S31-12` and new `TC-P13S31-13`.
- [PO (owner re-review on #106)] -> [SM]: NON-BLOCKING - "including every v1.1.0 save" was wrong, because v1.1.0 Chess960 saves carry `startFen`. **Fixed:** scope 8 now uses the owner's wording.
- [PO] -> [SDE]: NON-BLOCKING - The selected speed in the playback bar was not highlighted (`.btn-control` from `App.css` overrode the active style). **Fixed:** higher-specificity selector, checked in a screenshot.
- [PO (owner implementation review on #106)] -> [SDE]: BLOCKING - Loading the current FEN again during a search left playback stuck on "Playing": the search was cancelled, but the game, FEN and turn were unchanged, so no new search started. **Fixed:** the hook returns `restartTurn`, which the FEN load calls once the load succeeds; the cancelled search's late answer is still dropped (`TC-P13S31-14`, `-16`). The same stall could happen in Human vs Computer and is fixed there too.
- [PO (owner implementation review on #106)] -> [SDE]: BLOCKING - A PGN imported while paused started White's clock. **Fixed:** while a Computer vs Computer game is paused the clocks stay stopped whatever adds moves (this replaces the recovered-game flag), and Resume starts the side to move's clock when the import reset it (`TC-P13S31-17`; `TC-P13S31-10` still passes).
- [PO (owner implementation review on #106)] -> [SDE]: NON-BLOCKING - After a pause cancelled a search, Resume showed "is thinking..." during the new delay. **Fixed:** the run that started a search clears the flag when that search ends, cancelled or not (`TC-P13S31-15`).
- [PO (owner implementation review on #106)] -> [SDE]: NON-BLOCKING - Recovery offered the replaced game when a new game was paused before its first move. **Fixed:** New Game and Restart clear the save they replace, in every mode; startup detection does not, so a pending recovery is kept (`TC-P13S31-18`).
- [SDET] -> [DO]: NON-BLOCKING - Locally, `accessibility.spec.ts` TC-KBD-04 and TC-KBD-06 fail with this container's preinstalled Chromium, on the base commit too, so they are not caused by this sprint. CI is the gate for E2E.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** CI on #106, then owner review and merge
- **Sprint Status:** **READY FOR REVIEW**
