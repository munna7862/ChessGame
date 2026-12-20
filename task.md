# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Planning for Sprints 37 to 39**  
Branch: `claude/youthful-wright-27iijc`. Follows Sprint 36 (release v1.3.0), merged as #112 (`549d358`) on 2026-12-20 and published as v1.3.0. Asked for by the owner on 2026-12-20: plan a game library, a hint button with explanations, and Elo-rated opponents, with Stockfish upgraded for real Elo settings. Plan only, no code.

- [P13-S37-stockfish-19-and-elo-opponents.md](planning/sprints/P13-S37-stockfish-19-and-elo-opponents.md)
- [P13-S38-move-hints.md](planning/sprints/P13-S38-move-hints.md)
- [P13-S39-game-library.md](planning/sprints/P13-S39-game-library.md)

---

## Sprint Tasks Breakdown

- [x] **DO-1338**: [DevOps Engineer] Sprint 36 closed out: CI green on `474ff79`, merged as #112 (`549d358`), v1.3.0 published and checked; its PR record is ticked.
- [x] **CDA-1333**: [Chess Domain Architect] Engine research: the bundled stockfish.js 10.0.2 has no `UCI_Elo`/`UCI_LimitStrength`; Stockfish 19 Lite (npm `stockfish` 19.0.2) has `UCI_Elo` 1320 to 3190, checked by running it; the Elo scale read from the Stockfish 19 source (CCRL blitz, fitted curve); its output differences recorded.
- [x] **SM-1341**: [Scrum Master] Sprint 37 plan: Stockfish 19 upgrade and Elo opponents.
- [x] **SM-1342**: [Scrum Master] Sprint 38 plan: move hints with rule-based explanations.
- [x] **SM-1343**: [Scrum Master] Sprint 39 plan: game library, with the `localStorage` quota measured in Chromium.
- [x] **SDET-1374**: [SDET Architect] Test catalogs `docs/testing/test_cases_catalog_P13_S37.md`, `_S38.md` and `_S39.md`.
- [x] **SM-1344**: [Scrum Master] Two review passes over the three plans (owner's request): the first against the code, the second a fresh read for edge cases and conflicts between the plans. 19 findings, all fixed in the plans and catalogs; logged below.
- [x] **SM-1345**: [Scrum Master] Owner decisions in each plan: on 2026-12-20 the owner asked for the review fixes and then Sprints 37 to 39 built in order, so each sprint takes its plan's recommended answer for all 13 decisions (listed in each sprint's PR). The owner can change any of them before that sprint merges.
- [x] **SM-1346**: [Scrum Master] Review pass 3 (owner's request on 2026-12-20, after the plan PR was opened): checked against the Stockfish 19 source and engine, chess.js 1.4.0 and `main`; 6 findings, all fixed in the plans and catalogs; logged below.
- [ ] **DO-1339**: [DevOps Engineer] Plan PR, CI green, owner review.

---

## Sprint Review Comments & Refinement Loop

**Review pass 1: each plan checked against the code on `549d358`**

- [CDA] -> [SM]: BLOCKING - S37 said the app runs Stockfish 10 as WebAssembly. It runs the asm.js build (`stockfish.js`, compiled to JavaScript, fixed 32 MB heap); the `.wasm` files beside it are never loaded. So Sprint 37 is the app's first WebAssembly, and the speed jump is larger than one engine version. **Fixed:** findings, the level check (scope 6, CHK-04), and an owner check on the installed Windows app (acceptance, CHK-05).
- [SDE] -> [SM]: BLOCKING - Settings › Engine's "Default Computer Opponent Strength" writes `settings.engineDifficulty`, which nothing reads; New Game remembers its own level under `chessforge:engine_difficulty_v1`. An Elo default on top would make two disagreeing defaults. **Fixed:** S37 scope 12, one stored default for both, seeded from New Game's; TC-P13S37-10.
- [SDE] -> [SM]: BLOCKING - S39 said two people can undo the final move and finish again, replacing the entry. Undo is disabled once the game is over, from the button and the shortcut (`App.tsx:1362`). **Fixed:** scope 2 is now a guard against saving the same ending twice; TC-P13S39-03 and the acceptance criterion changed.
- [PO] -> [SM]: BLOCKING - The dock: S38's Hint makes five buttons in the main row's four-column grid, and S39's Library adds a third row to the training row. **Fixed:** S38 adds a grid column with layout guards for clipped labels at 800×600 and 1025×700; S39 makes the training row three columns, keeping the dock's height.
- [CDA] -> [SM]: NON-BLOCKING - S37 scope 4 asked for `hashfull` and `wdl` parsing, which the parser already skips; the real problem is that an `info string` line reaches the bridge as depth-0 search progress. **Fixed.**
- [SDE] -> [SM]: NON-BLOCKING - The new script finds its `.wasm` from its own URL and fetches it, so the names must match and the file must be served as `application/wasm`. **Fixed:** S37 scope 1.
- [SEC] -> [SM]: NON-BLOCKING - ADR-003 says Threads is "user-configurable up to `max(1, cores - 1)`" and Hash goes to 64 MB; no setting does either. **Fixed:** the amendment corrects both (S37 scope 8).
- [CDA] -> [SM]: NON-BLOCKING - S37 scope 11's reason for setting no depth limit was imprecise: Stockfish also chooses at the end of a shorter search, and it searches four lines internally when the strength is limited. **Fixed.**
- [SDET] -> [SM]: NON-BLOCKING - The Elo ordering check (lower side under 50%, 2 s per move) proved little and would take hours per match. **Fixed:** 0.5 s per move, the higher side at least 70%, with error margins (CHK-01).
- [SDET] -> [SM]: NON-BLOCKING - CI's Windows job only checks the Rust code and builds no installer, and `tauri:dev` does not use the app's asset protocol. **Fixed:** the owner's check uses `npm run tauri:build` (CHK-05).
- [CDA] -> [SM]: NON-BLOCKING - S39 listed its own endings; the domain already has them as `GameState`. **Fixed.**

**Review pass 2: a fresh read for edge cases and conflicts between the plans**

- [PO] -> [SM]: NON-BLOCKING - S37 named the engine "Stockfish (Elo 1800)", which a renamed engine loses and Computer vs Computer doubles up ("Stockfish (White)"), like the duplicate names fixed in Sprint 35. **Fixed:** names unchanged; the strength shows in the rating chip and after the name in the dialogs; PGN keeps the names.
- [PO] -> [SM]: NON-BLOCKING - S38's green hint arrow looked like a green annotation arrow (`PGN_DRAWING_COLORS`). **Fixed:** its own style, never written to PGN.
- [CDA] -> [SM]: NON-BLOCKING - S38 left out exploring, side lines and the open promotion choice; the evaluation's side; a position with one legal move; and the user's clock running during the hint. **Fixed.**
- [PO] -> [SM]: NON-BLOCKING - Hints counted per game, not per side, so two people sharing a board shared one count. **Fixed:** `hintsUsed` per side in S38 and S39.
- [PO] -> [SM]: NON-BLOCKING - The owner asked for the explanation "on hover" of the hint; only the card had it. **Fixed:** hovering the Hint button while its hint shows also shows it.
- [SDE] -> [SM]: NON-BLOCKING - S39: when the library is read, whether Reset settings touches it, imported games played to the end, what is left after a failed write, and puzzles, drills and paused Computer vs Computer games as "in progress". **Fixed:** each stated.
- [SDET] -> [SM]: NON-BLOCKING - Layout across the plans: the New Game dialog with Elo on both sides of Computer vs Computer at 800×600, and four new switches in Settings › Gameplay (S38 and S39). **Fixed:** layout guards in S37 and S39.
- [SDET] -> [SM]: NON-BLOCKING - S38's and S39's dock changes update every reference screenshot that shows the dock, not just one. **Fixed:** expected files and catalogs.

**Review pass 3: Stockfish 19 source and engine, chess.js and `main` (2026-12-20)**

- [CDA] -> [SM]: BLOCKING - S37 scope 11 set no depth limit for Elo opponents because "a depth limit would make it choose from a shallower search". Stockfish 19 picks its move once, when the iteration at depth `1 + int(level)` completes (`search.cpp`, `time_to_pick`), and plays that move however long it searches on, so every Elo move would have waited the full 2 s, even at 1350, and Computer vs Computer would ignore Fast. **Fixed:** depth limit `eloPickDepth(elo)` from Stockfish's own formula, 2 s as the cap; TC-P13S37-06 and CHK-01 use it.
- [SDE] -> [SM]: NON-BLOCKING - `useEngineOpponent.ts:256` plays Level 3 for an engine player without `difficulty`, so a missed Elo path would pass by eye; `calculateEngineSearchTimeBudget` takes a level. **Fixed:** S37 scope 11 names both; TC-P13S37-13.
- [CDA] -> [SM]: NON-BLOCKING - chess.js `isAttacked`/`attackers` count pinned pieces (bishop e2 pinned by a rook on e8: `isAttacked("b5","w")` true, `Bxb5` illegal), so S38's "attacks" sentence could be false. **Fixed:** "attacks", "safe" and "undefended" are defined by legal moves; TC-P13S38-01 has the pinned case.
- [CDA] -> [SM]: NON-BLOCKING - S38's "Mate in N" did not say which side, and the gap sentence had no rule for mate scores. **Fixed:** the side is named, also when the side to move is being mated; no gap sentence with a mate score; TC-P13S38-02.
- [SDE] -> [SM]: NON-BLOCKING - S39 saves on game end in the effect that clears the active-game save, so `hintsUsed` must not live only in that save. **Fixed:** S38 keeps the count in the session's state; S39 builds the entry from the live session, with the result from the domain's `winner`.
- [SDET] -> [SM]: NON-BLOCKING - TC-P13S39-11 round-tripped only Chess960 among custom starts. **Fixed:** a standard FEN start with Black to move added.
- [CDA] -> [PO]: SUGGESTION - Found on `main`, outside these plans: a flag fall always wins for the other side (`chessJsAdapter.ts` `timeout`, `winner: oppositeColor`), but FIDE 6.9 makes it a draw when the side with time left cannot mate by any series of legal moves (for example a bare king). Logged for a later sprint; not changed here.
- [Kira] -> [SM]: NON-BLOCKING - S39: when only starred games could make room, keep the library intact, skip the new save and point to Export PGN; when the same session is saved twice, keep its star and original `savedAt`. **Fixed:** S39 storage design, scope 2 and acceptance; TC-P13S39-03 and the new TC-P13S39-04b. Kira also asked that CHK-05 stay separate from CI's Windows compilation; it is, as an owner check before the Sprint 37 merge.
- [CDA] -> [SM]: NON-BLOCKING - Checked in Node.js that the single-threaded build answers `stop` mid-search (about 40 ms) and handles `stop`, `setoption`, `position` and `go` sent together, so the bridge's stop-then-search sequence still holds. **Added** to S37 findings.

---

## Persona Handoff Status

- **Current Persona:** Scrum Master
- **Handoff Target:** The owner's decisions on each plan, then implementation of Sprint 37
- **Sprint Status:** **PLANNING**
