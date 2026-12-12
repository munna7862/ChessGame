# Pull Request: Phase 13 · Sprint 03 — Post-Game Analysis (BL-1106, part A)

**Branch:** `claude/p13-s03-post-game-analysis` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 03, v1.1 backlog `BL-1106` (part A)  
**Catalog Reference:** [test_cases_catalog_P13_S03.md](docs/testing/test_cases_catalog_P13_S03.md)  
**Coordination:** claimed in #69

---

## Summary

Before: after a game there was no way to find out where it was lost.

After: once a game is over (or at any time in a two-player game), a **Game Analysis** panel under the move history offers **Analyze game**. The local engine reviews every position, then the panel shows each player's accuracy and how many inaccuracies (?!), mistakes (?) and blunders (??) they made, lists the marked moves with the engine's preferred move, and opens any marked move for review. For Fool's mate it marks `2. g4??` with `Best: e4` or similar.

How:

- `moveClassification.ts`: lichess winning-chances curve, win-chance loss per move, thresholds 5 / 10 / 15 points, lichess move accuracy, per-side summary. The engine's own move is never marked.
- `useGameAnalysis`: one search per position with the shared engine (skill 20, 300 ms), game-over positions scored locally, progress, cancel and a watchdog. A new move, a new game or the engine opponent needing the engine stops it at once.
- `GameAnalysisPanel` and App wiring; the evaluation bar pauses during analysis.

Part B (advantage graph, marks in the move list) is a follow-up. `BL-1105` (engine hash and threads) was skipped: the bundled single-threaded asm.js Stockfish has a fixed 32 MB heap.

No dependency, Tauri, CSP or workflow changes.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS, 149 files / 1,156 tests (base `main` after #76: 146 / 1,141), 0 skips
- `npm run build`: PASS
- `npm run test:e2e`: runs in CI (`tests/e2e/game-analysis.spec.ts`)
