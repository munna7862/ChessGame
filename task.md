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
- [/] **CDA-1335**: [Chess Domain Architect] CHK-02 drills, CHK-03 memory, CHK-04 levels; results in the PR record.
- [x] **SEC-1337**: [Security Officer] No capability, CSP, header or permission change; `'wasm-unsafe-eval'` used for the first time; vendored files checksummed.
- [/] **SM-1348**: [Scrum Master] Kira's review on #114 and two own review rounds.
- [ ] **PO-1338**: [Product Owner] CHK-05 by the owner: `npm run tauri:build` on the branch on Windows, one game against an Elo and one against a level, before merging.
- [ ] **DO-1340**: [DevOps Engineer] CI green on the final head; merge.

---

## Sprint Review Comments & Refinement Loop

**Own review round 1 (Claude, 2026-12-20, `9f2655f`)**

- [SDE] -> [SDE]: NON-BLOCKING - Found while building: the worker response schema allowed a 4 or 5 character `bestmove`, so `bestmove (none)` was dropped and a search of a mated or stalemated side never resolved. **Fixed** in this sprint (TC-P13S37-04 resolves both).
- [CDA] -> [PO]: SUGGESTION - `formatGo` sends `go movetime N` alone when a level also has a depth, so the levels' "depth bound" was never applied (CHK-04 shows Level 1 reaching depth 13 in 300 ms). Kept as it is: the plan keeps the levels' behaviour, and a level's skill still fixes its move at depth `1 + skill`. Elo searches send both.
- [SEC] -> [PO]: NON-BLOCKING - The Stockfish 19 Lite `.wasm` declares a 128 MB initial memory (2,048 pages, max 2 GB). Pages are touched as used: in Node.js the engine process grew from 41 MB (empty) to 116 MB after `uci` and 140 MB after 20 searches, against 94 to 102 MB for stockfish.js 10 in the same harness. The 150 MB budget is for the whole app, so the owner's Windows check (CHK-05) should also note the app's memory in Task Manager. Chromium's own figure could not be taken here, because Playwright's browser could not be downloaded in the build environment.
- [SDET] -> [SDET]: SUGGESTION - In Node.js the vendored `.js` must run as CommonJS: inside this repository `"type": "module"` makes Node treat it as ESM, so offline scripts copy or symlink the files elsewhere first. Noted for `docs/engine/stockfish_vendor.md` users.

---

## Persona Handoff Status

- **Current Persona:** Scrum Master
- **Handoff Target:** Kira's review and own review round 2 on #114, then CHK-05 by the owner
- **Sprint Status:** **IN REVIEW**
