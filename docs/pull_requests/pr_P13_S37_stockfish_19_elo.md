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
| **CHK-02 Drills**                                                                                                                                              | Pending, recorded below when done.                                                                                                               |
| **CHK-03 Memory**                                                                                                                                              | See "Memory" below.                                                                                                                              |
| **CHK-04 Levels**                                                                                                                                              | See "Levels" below.                                                                                                                              |
| **CHK-05 Windows**                                                                                                                                             | **Owner's step before merging:** `npm run tauri:build` on this branch, install the `.exe`, play one game against an Elo and one against a level. |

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
| Unit and integration | `npx vitest run`                                | 208 files, 1,557 tests passed                                                     |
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
- [ ] CI green, including E2E and screenshots
- [ ] Kira's review and two own review rounds
- [ ] CHK-05 on Windows by the owner
