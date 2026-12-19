# Pull Request: Phase 13 · Sprint 31 — Computer vs Computer

**Branch:** `claude/youthful-wright-27iijc` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 31  
**Plan:** [P13-S31-computer-vs-computer.md](planning/sprints/P13-S31-computer-vs-computer.md)  
**Catalog Reference:** [test_cases_catalog_P13_S31.md](docs/testing/test_cases_catalog_P13_S31.md)  
**Coordination:** claimed in #69 (Claim 35)

---

## Summary

Before: games were Human vs Human or Human vs Computer only.

After:

- The New Game dialog has a third card, **Computer vs Computer**. It has a level for each side, default names "Stockfish (White)" and "Stockfish (Black)", and no colour choice. The board faces White. Variants, Chess960, a custom FEN and time controls work as in the other modes.
- The game plays itself. A playback bar has **Pause/Resume** and **Fast 0.25 s / Normal 1 s / Slow 2 s** between moves. Pause cancels the running search and stops the clocks. A speed change applies from the next move.
- Undo, Offer Draw and Resign are hidden, and the board and the undo shortcut take no input. The moves can be stepped through, and a finished game can be analysed and exported as usual.
- Autosave stores the new mode. A recovered Computer vs Computer game is labelled as such and starts paused, with its saved clock times, until Resume.

Fixes for existing bugs found while planning (owner review on #106):

- **Restored clock times** (every mode): `useClock` reset the balances when a restored game reported its time control. It now keeps them when the time control is the clock's own.
- **Custom start lost on recovery** (every mode): `toSnapshot()` saved `startFen` only for Chess960. It now saves it for a standard game from a custom position too, and restore replays the moves from it. Saves without `startFen` keep the existing fallback.
- **PGN move numbers**: `formatPgn` always started at `1.` with White. It now follows the start FEN, for example `1... Nb3 2. Re8# 1-0`.

Fixes from the owner's implementation review on #106:

- **Reloaded FEN stalled playback**: loading the current FEN during a search cancelled the search, but nothing restarted it because the game was unchanged. The FEN load now calls `restartTurn`, so an engine to move searches again after its delay; the cancelled search's late answer is dropped. This also fixes the same stall in Human vs Computer.
- **Clock ran while paused after a PGN import**: while a Computer vs Computer game is paused its clocks now stay stopped whatever adds moves, and Resume starts the side to move's clock if the import reset it.
- **"Thinking" shown during the delay after a pause**: a cancelled search now clears the thinking flag.
- **Replaced game offered on relaunch**: New Game and Restart now clear the save they replace, in every mode, so a new game paused before its first move no longer brings back the previous one. Startup detection does not clear it, so a pending recovery is kept.

How: `engine_vs_engine` in `GameModeSchema` and `PersistedActiveGameSchema`; `paused` and `moveDelayMs` options in `useEngineOpponent`, with the delay read when a turn starts; `EnginePlaybackBar`; mode checks in `App.tsx`.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS (0 errors, 0 warnings)
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS (192 files, 1,409 tests; 18 new)
- `npm run build`: PASS
- Playwright, run locally with the container's preinstalled Chromium: `computer-vs-computer.spec.ts` PASS. Full suite after the review fixes: 131 of 133 pass. `accessibility.spec.ts` TC-KBD-04 and TC-KBD-06 fail on the base commit too with this browser, so they are not caused by this change. CI is the E2E gate.
- Each fix was checked against its test: undoing it makes the matching test fail.

## Security & Desktop Safety

No capability, CSP, Tauri, dependency or workflow change. Engine work stays on the one shared worker, and pausing cancels the search, so the CPU is freed.

## Definition of Done

- [x] Scope complete, as planned and reviewed on #106
- [x] Unit, property and integration tests green, no skips
- [x] Typecheck and lint clean
- [x] Security: no native or permission change
- [x] PO UX review from screenshots (one styling fix)
- [x] Conventional commits on the branch
- [x] CI green on the final head (`34ea1f1`: frontend gates, Windows Tauri build, Playwright E2E); merged as `cac2567` on 2026-12-19
