# Phase 13 · Sprint 37: Stockfish 19 and Elo Opponents

## Sprint Objective

Let the user choose an engine opponent by Elo rating, as well as by the eight named levels. Real Elo play needs Stockfish's `UCI_LimitStrength` and `UCI_Elo` options, which the bundled engine lacks, so the sprint first upgrades the engine from stockfish.js 10.0.2 to Stockfish 19 (the "lite, single-threaded" WebAssembly build), then adds the Elo choice.

## Origin

Asked for by the owner on 2026-12-20: "apart from level selection, we can add some ELO ratings, where we can pick the ELO rating opponent to play". After the check below showed that the bundled engine has no Elo option, the owner chose to upgrade Stockfish "so that we can accommodate proper real ELO settings".

## Dependencies

Sprint 36 (release v1.3.0), merged as #112 (`549d358`) and published as v1.3.0. Sprints 38 (hints) and 39 (game library) are planned to follow; see "Order" in [P13-S38](P13-S38-move-hints.md) and [P13-S39](P13-S39-game-library.md).

## Findings (checked on 2026-12-20)

**The bundled engine.** `public/vendor/stockfish/` holds stockfish.js 10.0.2 (niklasf's build of Stockfish 10 with variants): `stockfish.js`, `stockfish.wasm`, `stockfish.wasm.js` and `Copying.txt`, 2.2 MB in all. The worker loads `/vendor/stockfish/stockfish.js` (`StockfishWorkerBridge.ts:48`), which is the **asm.js** build: Stockfish compiled to JavaScript, with a fixed 32 MB heap (`TOTAL_MEMORY`), and no WebAssembly. The two WebAssembly files beside it are never loaded. Stockfish 10 has no `UCI_Elo` or `UCI_LimitStrength` (they arrived in Stockfish 11); its WebAssembly file has the strings "Skill Level" and "MultiPV" and not those. The npm dependency `"stockfish.js": "10.0.2"` in `package.json` is imported by nothing; only `releaseCandidateValidation.test.ts:64` checks its version.

So this sprint is the first time the app runs WebAssembly. The CSP has allowed it all along (`'wasm-unsafe-eval'`, `tauri.conf.json:25`), but it has never been exercised in the installed Windows app, and WebAssembly is several times faster than asm.js, so every engine feature gets faster and stronger at the same settings.

**The new engine.** npm package `stockfish` 19.0.2 (Nathan Rugg's stockfish.js, GPL-3.0, published 2026-12-10). Its tarball is 161 MB because it holds five builds; the "lite, single-threaded" one is two files:

| File                                | Size                                                       |
| :---------------------------------- | :--------------------------------------------------------- |
| `bin/stockfish-19-lite-single.js`   | 28 KB                                                      |
| `bin/stockfish-19-lite-single.wasm` | 1.8 MB (includes the small network `nn-61e7af4bb97d.nnue`) |

The README recommends this build for most uses: it needs no cross-origin isolation (no `SharedArrayBuffer`, no COOP/COEP headers), and it is "far stronger than any human". The full build is 94 MB and the multi-threaded ones need cross-origin isolation, so both are out.

**What it supports**, from running it in Node.js (`uci`):

- `id name Stockfish 19 Lite WASM`
- `Threads` 1 to 1; `Hash` default 16; `MultiPV` 1 to 256; `Skill Level` 0 to 20; `UCI_Chess960`
- `UCI_LimitStrength` (default false) and `UCI_Elo` 1320 to 3190
- `UCI_ShowWDL`, `Move Overhead`, `nodestime`

**What the Elo means.** From the Stockfish 19 source (`src/search.h`, the `Skill` struct): `UCI_Elo` is converted to a skill level between 0 and 19 by a fitted curve, "anchored to the Stash engine", and "Skill 0 .. 19 now covers CCRL Blitz Elo from 1320 to 3190, approximately". So it is an engine-rating scale (CCRL blitz), fitted with Stockfish's full network. It is not a FIDE or online rating, and the lite network and the app's move times may move the real strength away from the number, most at the top of the range. With `UCI_LimitStrength` on, the Elo overrides `Skill Level`.

**When the weaker move is chosen** (Stockfish 19, `search.h` and `search.cpp`): `level = clamp(((37.2473·e − 40.8525)·e + 22.2943)·e − 0.311438, 0, 19)`, where `e = (Elo − 1320) / 1870`. The engine calls `pick_best` once, when an iteration at depth `1 + int(level)` completes (`time_to_pick`), and the move it picks there is the move it plays, however much longer it searches. If the search stops before that depth, it picks at the end instead. So for the app's values: 1350 and 1400 pick at depth 1, 1600 at 3, 1800 at 4, 2000 at 5, 2200 at 6, 2500 at 7, 2800 at 11, 3000 at 14 and 3150 at 18.

**How its output differs**, from the same run:

- Before each search it prints `info string Network replica 1: Local memory. Shared memory not supported by the OS. Local allocation fallback.` The app's parser sends every line that starts with `info` to `parseInfoLine` (`uciProtocol.ts:149`), and the bridge passes it on as search progress with depth 0 and no score (`StockfishWorkerBridge.ts:296`), so this line must be ignored explicitly.
- A mated side gets `info depth 0 score mate 0` then `bestmove (none)`; a stalemated side `info depth 0 score cp 0` then `bestmove (none)`. The parser already treats `(none)` as no move (`uciProtocol.ts:248`).
- Info lines add `hashfull` (and `wdl` if `UCI_ShowWDL` is on). `parseInfoLine` already skips tokens it does not know, so these need tests, not new code.
- From the start position, `go depth 12` took about 20 ms in Node.js; searches are far faster than with Stockfish 10.
- **Stopping works in the single-threaded build.** In Node.js, `stop` sent 1 s into `go infinite` gave `bestmove` about 40 ms later, and `stop`, two `setoption` lines, `position` and `go` sent together during a search gave two `bestmove` lines in order (checked 2026-12-20). So the bridge's stop-then-search sequence and its one-`bestmove`-per-`go` bookkeeping (`stoppedSearchTokens`) still hold; the E2E tests confirm it in a browser worker.
- **How it loads:** the script finds its `.wasm` by replacing `.js` with `.wasm` in its own URL (or from a `#path` after the URL) and downloads it with `fetch`. So the two files must keep matching names, sit side by side, and be served as `application/wasm`, which the Vite dev server, the production build and Tauri's asset protocol each need to be checked for.
- In Node.js the engine crashed (`RuntimeError: unreachable`) when a test script sent a command from inside the engine's own output callback. Deferring the command fixed it. In the app, commands reach the worker through `postMessage`, which never calls back into the engine, so this does not apply; the E2E tests run the real engine in a worker to confirm it.

**Where the engine is used today:** the engine opponent (`useEngineOpponent`, with a level's `skillLevel`, `depth` and `movetimeMs` from `difficulty.ts`), the evaluation bar and engine lines (`usePositionEvaluation`, full strength: Skill 20, depth 14, 700 ms), Computer vs Computer, and the endgame drills (level 8). One engine service is shared (`getSharedEngineService`); the evaluation pauses while the opponent owns the engine. The bridge sets `Skill Level` per search (`StockfishWorkerBridge.ts:138`) and tracks MultiPV (`currentMultiPv`). The engine service can also send `Threads` and `Hash` (`EngineServiceImpl.ts:131`), but no setting uses them, and ADR-003's "Threads user-configurable up to `max(1, cores - 1)`" and "Hash max 64 MB" describe nothing in the app.

**The default strength is stored twice, and one copy does nothing.** Settings › Engine › "Default Computer Opponent Strength" writes `settings.engineDifficulty` (`EngineSettingsSection.tsx`, `SettingsContext.tsx:161`), which nothing reads. The New Game dialog remembers its own level under `chessforge:engine_difficulty_v1` (`useEngineDifficulty`, `NewGameModal.tsx:123`). So changing the Settings slider has no effect today. Adding an Elo default on top of this would make two disagreeing defaults, so the sprint fixes it (scope 12).

**Players and saved games:** a player has `difficulty` (1 to 8) and an optional `rating`, which the player panel shows (`PlayerPanel.tsx:78`) and PGN export does not write. Saved games validate players with `PersistedPlayerConfigSchema` (`schema.ts:78`).

**Security settings:** the CSP already allows `'wasm-unsafe-eval'` (`tauri.conf.json:25`), unused until now. A single-threaded build needs nothing more: no new capability, header or permission.

## Scope

**Part A: upgrade the engine (no visible change except strength)**

1. Replace the files in `public/vendor/stockfish/` with `stockfish-19-lite-single.js`, `stockfish-19-lite-single.wasm` and the package's `Copying.txt` (removing the three Stockfish 10 files), and point the worker at the new script. Keep the file names from the package: the script finds its `.wasm` by its own name, and the checksums can be compared with the package. Check that the `.wasm` is served as `application/wasm` by the Vite dev server, the production build (E2E) and the Tauri build.
2. Record where they came from in `docs/engine/stockfish_vendor.md`: package, version, tarball URL and its npm `integrity` value, and each file's SHA-256. Add `scripts/vendor_stockfish.mjs`, which takes a downloaded tarball's path (it makes no network request), checks its integrity, and copies the two files. A Tier 1 test checks the vendored files' SHA-256 against the record, so a changed engine file fails CI.
3. Remove the unused `"stockfish.js"` dependency from `package.json` and the lockfile, and do not add `stockfish` (161 MB) as a dependency. Update `releaseCandidateValidation.test.ts`.
4. Parser: `info string` lines are ignored (they no longer reach the bridge as search progress); `hashfull`, `tbhits` and `wdl` stay skipped; `bestmove (none)` stays "no move". Tests use Stockfish 19's real output lines (above).
5. Each search states its own strength: the bridge sends `UCI_LimitStrength` (and `UCI_Elo` when on) before a search whose setting differs from the engine's current one, as it does for MultiPV. Searches without an Elo (evaluation, engine lines, level opponents, drills, and the hints of Sprint 38) run with `UCI_LimitStrength` off.
6. Keep the eight levels' settings (`skillLevel`, `depth`, `movetimeMs`) unless the check shows a level misbehaving. Stockfish 19 in WebAssembly searches far faster than Stockfish 10 in asm.js, so the levels limited by time more than by depth get stronger. The sprint records, for each level, the depth reached and the time used in three test positions with the old and the new engine, and the PO plays Levels 1 to 3 to confirm they stay suitable for beginners; a level that does not is adjusted, with the reason recorded.
7. Check the endgame drills again with the new engine, as Sprint 32 did with the old one: each win drill is still winnable against level 8, and each hold drill is still holdable.
8. Update ADR-003 with an amendment: engine version and build, WebAssembly instead of asm.js, `Threads` fixed at 1 (the build ignores it) and `Hash` at 16 MB, correcting the "user-configurable" threads and "max 64 MB" lines; no cross-origin isolation; the Elo option. Also the About dialog's and README's engine credit (the README calls today's engine "WASM"; it is asm.js), and the guides that name stockfish.js 10. Past release notes and changelog entries stay as written (a test checks the v1.0.0 notes' wording). Tests that copy Stockfish 10's output, such as the bridge handshake's `id name Stockfish 10`, move to Stockfish 19's.

**Part B: Elo opponents**

9. New Game: for a computer opponent (and for each side in Computer vs Computer), a **Strength** choice of **Level** (the eight levels, as now) or **Elo**. Elo is a slider and number field from 1350 to 3150 in steps of 50, with quick picks (1400, 1600, 1800, 2000, 2200, 2500, 2800). A line under it says what the number is: "Stockfish's engine rating (CCRL blitz scale), approximate. Not a FIDE or online rating." Below 1320 there is no Elo; the dialog points to Levels 1 and 2 for weaker play.
10. A player gets an optional `elo` (1320 to 3190) beside `difficulty`; an engine player has one or the other. `PersistedPlayerConfigSchema` gets `elo` as optional, so saves from v1.3.0 load unchanged. Names do not change: the user can rename the computer, and Computer vs Computer already names the sides "Stockfish (White)" and "Stockfish (Black)". The player panel shows the strength in its rating chip ("Elo 1800"), and the result and resume dialogs add it after the name ("Stockfish, Elo 1800"), without repeating anything already in the name.
11. An Elo opponent's search: `UCI_LimitStrength` on, `UCI_Elo` set, a depth limit of `1 + int(level)` computed from the Elo with Stockfish 19's own formula (Findings, "When the weaker move is chosen"), and a move time of at most 2 s, cut by the clock budget in timed games. Stockfish fixes its move when that depth completes, so searching deeper changes nothing but the wait: without the depth limit every Elo move, even at 1350, would take the full 2 s, and Computer vs Computer would ignore its Fast speed. With the limit, the low settings reply almost at once, as Levels 1 to 3 do today, and the move is the same as without it. With the strength limited, Stockfish searches at least four lines internally, as it already does for the levels below Skill 20; the opponent uses only the best move. The formula sits in `difficulty.ts` as `eloPickDepth(elo)` with tests at 1350, 1800, 2500 and 3150; if a later engine changes it, CHK-01 catches the change.
    - `useEngineOpponent` must branch on the player's `elo` explicitly. Today a player without `difficulty` silently plays Level 3 (`activePlayer.difficulty ?? DEFAULT_DIFFICULTY_LEVEL`, `useEngineOpponent.ts:256`), so a missed path would look like it works. `calculateEngineSearchTimeBudget` takes a level today (`difficulty.ts:172`); it gets the base move time as an argument instead, so Elo players use 2 s and levels keep theirs.
12. **One default strength.** The default (Level or Elo, with its value) is stored once, and both New Game and Settings › Engine read and change it; New Game's choice updates it, as the level does today. On first run it is seeded from New Game's stored level (`chessforge:engine_difficulty_v1`), the one users have been changing; `settings.engineDifficulty` stays in the settings schema only so older saves still load. Settings › Engine gets the same Level/Elo choice, and its "Stockfish WASM" subtitle and "Skill/Depth" badge describe the new engine.
13. Rematch, recovery after a restart, and the resume dialog keep the Elo.
14. PGN export writes the players' names as they are and does not write `WhiteElo`/`BlackElo` (decision 3). The game library (Sprint 39) records the strength with each game.

## Out of Scope

- The full (94 MB) or multi-threaded builds, and a Threads or Hash setting.
- Showing an Elo for the eight levels: they are not calibrated.
- Measuring the absolute accuracy of Stockfish's Elo scale; the sprint checks only that higher settings play stronger (acceptance criteria).
- Hints (Sprint 38) and the game library (Sprint 39).

## Owner Decisions

1. **Elo range and steps:** 1350 to 3150 in steps of 50, with quick picks (recommended); or the engine's full 1320 to 3190 in steps of 10.
2. **Levels after the upgrade:** keep the eight levels' current settings (recommended); or re-map them onto Elo values, which would leave nothing below 1320.
3. **PGN tags:** leave `WhiteElo`/`BlackElo` out (recommended), because other programs read those tags as players' ratings, and an engine setting on the CCRL scale is not one; or write them.
4. **Part A and Part B in one PR** (recommended, with separate commits), or two PRs so the upgrade can be released first.

## Expected Files

- `public/vendor/stockfish/` (replaced), `src/features/engine/StockfishWorkerBridge.ts`, `uciProtocol.ts`, `types.ts`, `difficulty.ts`, `useEngineOpponent.ts`, `useEngineDifficulty.ts`
- `src/features/game/types.ts`, `NewGameModal.tsx` and its CSS, `PlayerPanel.tsx`, `playerLabels.ts`, `GameResultModal.tsx`, `GameRecoveryModal.tsx`, `src/domain/persistence/schema.ts`
- `src/features/settings/components/EngineSettingsSection.tsx`, `src/features/settings/SettingsContext.tsx` (one default strength)
- `docs/engine/stockfish_vendor.md` (new), `scripts/vendor_stockfish.mjs` (new), `docs/adr/ADR-003-stockfish-wasm-webworker-isolation.md` (amendment), `README.md`, `src/components/AboutModal.tsx`
- `package.json`, `package-lock.json` (dependency removed; Tier 1, authorized by the owner's upgrade decision)
- Tests: `uciProtocol`, bridge, opponent (including `eloPickDepth` and the no-fallback check), New Game, Settings › Engine, schema, vendor checksum; E2E for an Elo game; layout guards for the New Game dialog at 800×600 with Elo chosen for both sides of Computer vs Computer; reference screenshots for the New Game dialog and Settings › Engine (label `update-visual-baselines`)
- `docs/testing/test_cases_catalog_P13_S37.md`, `task.md`, PR record

## Acceptance Criteria

- [ ] The app runs Stockfish 19 Lite: the engine's `id name` is `Stockfish 19 Lite WASM`, and the vendored files match `docs/engine/stockfish_vendor.md`.
- [ ] The engine starts and plays in the installed Windows app: the owner builds the branch on Windows with `npm run tauri:build`, installs the `.exe` and plays one game against an Elo and one against a level, before merging. CI's Windows job only checks the Rust code, and `tauri:dev` loads the page from the Vite server instead of the app's asset protocol, so neither shows that the installed app serves and runs the `.wasm`; this is the app's first WebAssembly.
- [ ] Every existing engine feature still works with it: level opponents, Computer vs Computer, the evaluation bar and engine lines, Chess960, the endgame drills (each checked again).
- [ ] An `info string` line never becomes an evaluation, and a mated or stalemated position still gives no engine move.
- [ ] An Elo opponent searches with `UCI_LimitStrength` on, its Elo and the depth limit from `eloPickDepth`; every other search runs with it off, also straight after an Elo search. An engine player with an Elo never searches as a level.
- [ ] Higher Elo plays stronger: in offline matches run for the sprint in Node.js with the vendored files and the app's own Elo search settings (the depth limit from `eloPickDepth`, at most 2 s per move), at least 40 games per match, colours alternating, from a fixed set of opening positions, 2000 scores at least 70% against 1500, and 2500 at least 70% against 2000 (a 500-point gap predicts about 95%). The scores, their 95% error margins and the time per move are recorded.
- [ ] Settings › Engine and New Game show and change the same default strength, Level or Elo.
- [ ] The New Game dialog fits at 800×600 with Elo chosen for both sides in Computer vs Computer, its Start button in view (layout guards).
- [ ] A v1.3.0 save (players without `elo`) loads unchanged; a save with an Elo opponent restores it.
- [ ] Memory stays within the 150 MB budget: the engine worker's WebAssembly memory is measured in Chromium and recorded, beside Stockfish 10's.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, screenshot tests, build, Windows Tauri compilation.
