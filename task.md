# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 37: Stockfish 19 and Elo Opponents**  
Branch: `claude/p13-s37-stockfish-elo`, PR #114 (https://github.com/munna7862/ChessGame/pull/114). Follows the Sprint 37 to 39 plans, merged as #113 (`fbce96c`) on 2026-12-20. Plan: `planning/sprints/P13-S37-stockfish-19-and-elo-opponents.md`. Owner decisions: the plan's recommendations (owner's request on 2026-12-20 to build Sprints 37 to 39 in order).

---

## Sprint Tasks Breakdown

- [x] **DO-1339**: [DevOps Engineer] Plan PR #113: review pass 3 and Kira's two S39 cases fixed, CI green on `6799f24`, merged as `fbce96c`.
- [x] **SM-1347**: [Scrum Master] Claim 41 in #69 for Sprints 37 to 39.
- [x] **DEV-1349**: [Dev Architect / Senior SDE] Part A: Stockfish 19 Lite vendored with `scripts/vendor_stockfish.mjs` and `docs/engine/stockfish_vendor.md`; `stockfish.js` dependency removed; worker path; `info string` ignored; `bestmove (none)` accepted by the response schema; strength per search (`UCI_LimitStrength`, `UCI_Elo`) with the `eloPickDepth` depth limit.
- [x] **DEV-1350**: [Dev Architect / Senior SDE] Part B: Level/Elo in New Game (both modes) and Settings › Engine with one stored default (`chessforge:engine_strength_v1`, seeded from `chessforge:engine_difficulty_v1`); `elo` on players and saves; rating chip, result and resume dialogs.
- [x] **SDET-1375**: [SDET Architect] Tier 1 to 4 tests for TC-P13S37-01 to -13 (`stockfish19Engine.test.ts`, `eloOpponents.test.tsx`, `stockfishVendor.test.ts`); E2E `elo-opponents.spec.ts`; three new reference screenshots (run of `visual-baselines.yml` on the branch).
- [x] **CDA-1334**: [Chess Domain Architect] CHK-01 Elo ordering passed (2000 vs 1500: 87.5% ±9.0; 2500 vs 2000: 88.8% ±8.1; 40 games each).
- [x] **CDA-1335**: [Chess Domain Architect] CHK-02 drills, CHK-03 memory, CHK-04 levels; results in the PR record.
- [x] **SEC-1337**: [Security Officer] No capability, CSP, header or permission change; `'wasm-unsafe-eval'` used for the first time; vendored files checksummed.
- [/] **SM-1348**: [Scrum Master] Kira's review on #114 and two own review rounds.
- [x] **PO-1338**: [Product Owner] CHK-05: run here at the owner's request (2026-12-20) in place of the Windows install: a game against Elo 1600 and Level 1 against Elo 1500 in CI's browser (TC-P13S37-E2E-04, -05), levels retuned (CDA-1336), memory noted. Results in the PR record.
- [x] **CDA-1336**: [Chess Domain Architect] Levels 1 to 3 retuned to play like v1.1.0 (owner's request to lower them if too strong): Level 1 Skill 0 with 6% random moves (50% against the old Level 1), Level 2 Skill 0 (57.5% against the old Level 2), Level 3 Skill 2 (47.5% against the old Level 3); 20 games each. TC-P13S37-15.
- [ ] **DO-1340**: [DevOps Engineer] CI green on the final head; merge.

---

## Sprint Review Comments & Refinement Loop

**Own review round 1 (Claude, 2026-12-20, `9f2655f`)**

- [SDE] -> [SDE]: NON-BLOCKING - Found while building: the worker response schema allowed a 4 or 5 character `bestmove`, so `bestmove (none)` was dropped and a search of a mated or stalemated side never resolved. **Fixed** in this sprint (TC-P13S37-04 resolves both).
- [CDA] -> [PO]: SUGGESTION - `formatGo` sends `go movetime N` alone when a level also has a depth, so the levels' "depth bound" was never applied (CHK-04 shows Level 1 reaching depth 13 in 300 ms). Kept as it is: the plan keeps the levels' behaviour, and a level's skill still fixes its move at depth `1 + skill`. Elo searches send both.
- [SEC] -> [PO]: NON-BLOCKING - The Stockfish 19 Lite `.wasm` declares a 128 MB initial memory (2,048 pages, max 2 GB). Pages are touched as used: in Node.js the engine process grew from 41 MB (empty) to 116 MB after `uci` and 140 MB after 20 searches, against 94 to 102 MB for stockfish.js 10 in the same harness. The 150 MB budget is for the whole app, so the owner's Windows check (CHK-05) should also note the app's memory in Task Manager. Chromium's own figure could not be taken here, because Playwright's browser could not be downloaded in the build environment.
- [SDET] -> [SDET]: SUGGESTION - In Node.js the vendored `.js` must run as CommonJS: inside this repository `"type": "module"` makes Node treat it as ESM, so offline scripts copy or symlink the files elsewhere first. Noted for `docs/engine/stockfish_vendor.md` users.

**Own review round 2 (Claude, 2026-12-20, `24d1255`)**

- [SDE] -> [SDE]: NON-BLOCKING - At Elo 1350 and 1400 the engine picks its move at depth 1 and answers in a few milliseconds, while Level 1 takes its 300 ms. In an untimed game against the computer the reply now waits until 300 ms have passed since the search started (`ELO_MIN_REPLY_MS`). Timed games and Computer vs Computer (which has its own playback delay) are unchanged. **Fixed**, with tests.
- [SDET] -> [SDET]: NON-BLOCKING - TC-P13S37-13 tested only `engineStrengthOf`. Added hook-level tests: an Elo player with no level sends `elo` and no `skillLevel` (depth 4, 2 s at Elo 1800), and the reply wait applies only to untimed games. **Fixed**.
- [UX] -> [SDE]: NON-BLOCKING - The Level/Elo choice is a `radiogroup` but did not move with the arrow keys and was two tab stops. It now follows the WAI-ARIA radio pattern (one tab stop, arrow keys change and focus the choice). **Fixed**, with a test.
- [SDET] -> [SDE]: BLOCKING - CI's E2E run on `24d1255` failed TC-P13S37-E2E-01 (the HvE case): with the evaluation bar on, starting a New Game left the bar "analysing" for good. Cause, older than this sprint: `cancelThinking` (called by New Game, Load FEN, Undo, Resign and others) cancelled whatever search the shared engine was running, including the evaluation bar's; when the new game starts from the same position, the bar's effect does not run again, so its search never finishes. Stockfish 19 makes the window more likely to be hit, not the cause. `cancelThinking` now cancels only the opponent's own search. **Fixed**, with a test that fails without the fix.
- [CDA] -> [CDA]: NONE - Checked that every other search states its own strength: the evaluation bar and game analysis send Skill 20, and an Elo search after a level search uses `UCI_Elo` (Stockfish ignores `Skill Level` while `UCI_LimitStrength` is on).

**Kira's review (2026-12-20, `f637698`)**

- [Kira] -> [SDE]: BLOCKING - Start from FEN in Human vs Computer used the stored default strength, not the current computer's, so an Elo 1800 opponent could come back as the default level. **Fixed**: the dialog is seeded from the engine player and keeps changes to that game; TC-P13S37-14 fails without the fix.
- [Kira] -> [SDET]: NON-BLOCKING - TC-P13S37-E2E-04 could pass after four replies. **Fixed**: it passes only with twelve replies or a finished game, and records the count.
- [Kira] -> [PO]: NOTE - The browser run does not replace an installed Windows check. The owner asked on 2026-12-20 for the check to be run locally instead of with the Windows installer; the Windows build itself is covered by CI's Tauri compilation.

**CHK-05, run here (2026-12-20)**

- [CDA] -> [PO]: BLOCKING - Levels 1 to 3 were far stronger than in v1.1.0 (Level 3 won 16 of 16 against the old Level 3), too strong for a beginner. **Fixed**: retuned from 20-game matches against the old levels (CDA-1336); Level 1 adds 6% random legal moves, since Stockfish 19 has nothing below Skill 0. Elo opponents and Levels 4 to 8 are unchanged.
- [SDET] -> [PO]: NOTE - No browser could be installed here, so the play check runs in CI's Playwright Chromium against the built app (TC-P13S37-E2E-04, -05). Task Manager memory on Windows was not available; Chromium's processes grew by 237 MB with the engine.

---

## Persona Handoff Status

- **Current Persona:** Scrum Master
- **Handoff Target:** Kira's look at the level change, then merge
- **Sprint Status:** **IN REVIEW**
