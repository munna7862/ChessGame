# Pull Request: Phase 13 · Sprint 37 — Stockfish 19 and Elo Opponents

**Branch:** `claude/p13-s37-stockfish-elo` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 37  
**Plan:** [P13-S37-stockfish-19-and-elo-opponents.md](../../planning/sprints/P13-S37-stockfish-19-and-elo-opponents.md) (merged in #113)  
**Catalog Reference:** [test_cases_catalog_P13_S37.md](../testing/test_cases_catalog_P13_S37.md)  
**Coordination:** claimed in #69 (Claim 41)

---

## Summary

**Part A: the engine.** The app now runs Stockfish 19 Lite, the single-threaded WebAssembly build from npm `stockfish` 19.0.2, instead of stockfish.js 10.0.2's asm.js build.

- `public/vendor/stockfish/` holds `stockfish-19-lite-single.js`, `.wasm` and the package's `Copying.txt`; the three Stockfish 10 files are removed. `docs/engine/stockfish_vendor.md` records the package, its npm integrity and each file's SHA-256, and `src/test/stockfishVendor.test.ts` checks them.
- `scripts/vendor_stockfish.mjs` copies the files from a downloaded tarball after checking its integrity; it makes no network request.
- The unused `stockfish.js` dependency is removed from `package.json` and the lockfile (Tier 1, authorized by the plan); `stockfish` is not added.
- Parser: `info string` lines are ignored, so they no longer reach the bridge as depth-0 search progress.
- **Fix found while building:** the worker response schema allowed a `bestmove` of 4 or 5 characters, so Stockfish's `bestmove (none)` (a mated or stalemated side to move) was dropped and the search never resolved. The schema now accepts `(none)`, which the opponent already treats as no move.
- ADR-003 amendment; README and About dialog name the new engine. Golden lines in the tests use Stockfish 19's real output.

**Part B: Elo opponents.**

- New Game, vs Computer: a **Strength** choice of **Level** (the eight levels, unchanged) or **Elo**: a slider and number field from 1350 to 3150 in steps of 50, quick picks, and the line "Stockfish's engine rating (CCRL blitz scale), approximate. Not a FIDE or online rating." Computer vs Computer has the same choice per side.
- An engine player has `elo` or `difficulty`, never both. `elo` is optional in `PersistedPlayerConfigSchema`, so v1.3.0 saves load unchanged; recovery, Rematch and FEN starts keep it.
- An Elo search sends `UCI_Elo` and `UCI_LimitStrength true`, a depth limit of `eloPickDepth(elo)` (`1 + int(level)` from Stockfish 19's formula, where it fixes its move) and at most 2 s, cut by the clock budget. Every other search turns `UCI_LimitStrength` off first. Level searches send exactly what they sent before.
- **One default strength** (`chessforge:engine_strength_v1`), seeded on first run from New Game's stored level. Settings › Engine and New Game both show and change it; before, the Settings slider wrote `settings.engineDifficulty`, which nothing read.
- The player panel's rating chip reads "Elo 1800"; the resume dialog shows "Stockfish (Black), Elo 1800" and the result dialog "· Elo 1800" after the side. Names are unchanged, and PGN export writes no `WhiteElo`/`BlackElo`.

**Owner decisions** (the owner asked on 2026-12-20 for Sprints 37 to 39 in order; each takes the plan's recommendation):

1. Elo range 1350 to 3150 in steps of 50, with quick picks.
2. The eight levels keep their settings.
3. No `WhiteElo`/`BlackElo` PGN tags.
4. Part A and Part B in one PR, with separate commits.

## Checks outside the automated suite

| Check                                                                                                                                                          | Result                                                                                                                                           |
| :------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------- |
| **CHK-01 Elo ordering** (Node.js, vendored engine, the app's Elo search: `eloPickDepth` depth, 2 s cap; 40 games each, colours alternating, 20 fixed openings) | 2000 vs 1500: **87.5%** (±9.0 at 95%), 2 ms per move. 2500 vs 2000: **88.8%** (±8.1), 5 ms per move. Both above 70%.                             |
| **CHK-02 Drills**                                                                                                                                              | All 8 pass at level 8: see "Drills" below.                                                                                                       |
| **CHK-03 Memory**                                                                                                                                              | See "Memory" below.                                                                                                                              |
| **CHK-04 Levels**                                                                                                                                              | See "Levels" below.                                                                                                                              |
| **CHK-05 Windows**                                                                                                                                             | **Owner's step before merging:** `npm run tauri:build` on this branch, install the `.exe`, play one game against an Elo and one against a level. |

## Drills (CHK-02)

Each of the eight endgame drills played out in Node.js against the vendored engine at level 8, with the drill's own goal:

| Drill          | Goal | Result                            |
| :------------- | :--- | :-------------------------------- |
| kqk            | Win  | Checkmate after 8 moves           |
| krk            | Win  | Checkmate after 15 moves          |
| kbbk           | Win  | Checkmate after 22 moves          |
| kbnk           | Win  | Checkmate after 44 moves          |
| kpk-key-square | Win  | Checkmate after 11 moves          |
| lucena         | Win  | Checkmate after 19 moves          |
| kpk-opposition | Hold | Held: draw by rule after 9 moves  |
| philidor       | Hold | Held: draw by rule after 16 moves |

## Memory (CHK-03)

Node.js process memory (RSS) with the engine loaded: Stockfish 19 Lite **116 MB** after `uci`, **140 MB** after 20 searches, **141 MB** with MultiPV 5; an empty Node.js process is 41 MB. Stockfish 10 (asm.js) in the same harness: 94 MB, then 102 MB. The `.wasm` declares 128 MB of initial memory, touched as used. Chromium's own figure could not be taken here, so the owner's Windows check (CHK-05) notes the app's memory in Task Manager.

## Levels (CHK-04)

Depth reached by each level in its preset move time, in three test positions (the levels send `go movetime` only, as before):

| Level | Move time | Stockfish 10 depth (start / middlegame / endgame) | Stockfish 19 depth (start / middlegame / endgame) |
| :---- | :-------- | :------------------------------------------------ | :------------------------------------------------ |
| 1     | 300 ms    | 5 / 6 / 7                                         | 13 / 14 / 13                                      |
| 2     | 500 ms    | 8 / 7 / 8                                         | 15 / 13 / 15                                      |
| 3     | 800 ms    | 9 / 8 / 9                                         | 17 / 16 / 16                                      |
| 4     | 1200 ms   | 10 / 9 / 9                                        | 19 / 17 / 22                                      |
| 5     | 1800 ms   | 10 / 10 / 10                                      | 19 / 20 / 29                                      |
| 6     | 2500 ms   | 11 / 10 / 11                                      | 21 / 18 / 36                                      |
| 7     | 3500 ms   | 11 / 11 / 12                                      | 23 / 20 / 40                                      |
| 8     | 5000 ms   | 13 / 12 / 18                                      | 27 / 25 / 61                                      |

Games against the old engine at the same level (alternating colours, fixed openings):

- **Level 1:** Stockfish 19 scored **82.5%** (±15.9) over 20 games. Level 1 already uses Skill 0, the lowest the engine offers, which picks its move at depth 1 in both engines; the new engine's evaluation at that depth is simply better.
- **Level 3:** Stockfish 19 scored **100%** over 16 games (Skill 6 picks at depth 7 in both).

So Levels 1 to 3 were noticeably stronger than in v1.1.0. The owner asked for the check to be played here (2026-12-20), and the levels were retuned so each plays about as well as its v1.1.0 level. Stockfish 19 offers nothing below Skill 0, so Level 1 also plays a random legal move 6% of the time (`randomMoveRate`, Levels 1 only; Elo opponents never do). Matches of 20 games against the v1.1.0 level, alternating colours, fixed openings:

| Candidate (Stockfish 19)          | Against v1.1.0 | Score | ±95%  |
| :-------------------------------- | :------------- | :---- | :---- |
| Skill 0, 6% random moves, 300 ms  | Level 1        | 50%   | ±21.9 |
| Skill 0, 12% random moves, 300 ms | Level 1        | 37.5% | ±20.6 |
| Skill 0, 35% random moves, 300 ms | Level 1        | 2.5%  | ±4.8  |
| Skill 3, 500 ms (Level 2 before)  | Level 2        | 95%   | ±9.6  |
| Skill 1, 500 ms                   | Level 2        | 85%   | ±15.6 |
| Skill 0, 500 ms                   | Level 2        | 57.5% | ±19.9 |
| Skill 0, 3% random moves, 500 ms  | Level 2        | 15%   | ±15.6 |
| Skill 0, 15% random moves, 500 ms | Level 2        | 0%    | 0     |
| Skill 6, 800 ms (Level 3 before)  | Level 3        | 100%  | 0     |
| Skill 3, 800 ms                   | Level 3        | 82.5% | ±15.9 |
| Skill 2, 800 ms                   | Level 3        | 47.5% | ±21.3 |

New presets: **Level 1** Skill 0 with 6% random moves, **Level 2** Skill 0, **Level 3** Skill 2 (move times unchanged). Levels 4 to 8 are unchanged. The level's stats line names the random moves ("Skill 0/20 · Depth 1 · Max 300ms · 6% random moves"). Twenty games leave a wide margin, so these are a match for v1.1.0 to within about a level, not exact.

## Play check (CHK-05)

The owner asked on 2026-12-20 for this check to be run here instead of on an installed Windows build. No browser could be installed in the build environment, so the browser part runs as Playwright tests in CI against the built app with the vendored Stockfish 19 (`tests/e2e/engine-play-check.spec.ts`); the Windows build itself is covered by CI's Tauri compilation.

- **A game against an Elo (TC-P13S37-E2E-04):** Human vs Elo 1600 in the browser; all 12 of the human's moves got a legal reply (24 plies).
- **A game against a level (TC-P13S37-E2E-05):** Level 1 against Elo 1500 in Computer vs Computer played to its end (Elo 1500 won after 99 plies on `552c101`; 72 plies on `f637698`).
- **Levels 1 to 3 for a beginner:** retuned as above.
- **Memory:** Chromium's processes together grew by 237 MB once the engine started (907 MB in all, a sum that counts shared pages more than once); the engine process alone in Node.js is 116 to 141 MB (CHK-03). Task Manager on Windows was not available here.

## AI-Assisted & Multi-Agent Verification Checklist

- [x] Clean diff: Sprint 37 scope only.
- [x] No test bypass: no skips, no softened assertions.
- [x] Strict types: no `any`, no `@ts-ignore`.
- [x] Local-first: no network at run time; the vendor script makes no request.
- [x] Protected files: `package.json`/`package-lock.json` (dependency removed) and ADR-003 (amendment), as the plan authorizes.
- [x] Evidence below is from commands run on this branch.

## Automated Verification & Quality Gates (local)

| Gate                 | Command                                         | Result                                                                            |
| :------------------- | :---------------------------------------------- | :-------------------------------------------------------------------------------- |
| Format               | `npm run format:check`                          | Pass                                                                              |
| Lint                 | `npm run lint`                                  | Pass, 0 warnings                                                                  |
| Typecheck            | `npm run typecheck`, `tsc -p tsconfig.e2e.json` | Pass                                                                              |
| Unit and integration | `npx vitest run`                                | 208 files, 1,562 tests passed                                                     |
| Build                | `npm run build`                                 | Pass; `dist/vendor/stockfish/` holds the three files                              |
| MIME types           | `vite` and `vite preview`                       | `.wasm` served as `application/wasm`, `.js` as `text/javascript`                  |
| E2E and screenshots  | CI                                              | Run in CI: Playwright's browser could not be downloaded in the build environment. |

## Security & Desktop Safety

No capability, CSP, header or permission change. The CSP's existing `'wasm-unsafe-eval'` is now used for the first time. The single-threaded build needs no `SharedArrayBuffer` and no cross-origin isolation.

## Definition of Done

- [x] Scope complete (Parts A and B)
- [x] Unit, integration and component tests green locally
- [x] Typecheck and lint clean
- [x] Security: no new permission
- [x] CI green, including E2E and screenshots, on `25fa8cd`; merged as #114 (`4dc2904`) on 2026-12-20
- [x] Two own review rounds (logged in `task.md`)
- [x] Kira's review
- [x] CHK-05: run in the browser at the owner's request (2026-12-20); the installed Windows check moves to CHK-40-01 of Sprint 40
