# Pull Request: Phase 13 · Sprint 26 — Clock Times While Stepping Through an Imported Game

**Branch:** `claude/p13-s26-review-clocks` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 26  
**Catalog Reference:** [test_cases_catalog_P13_S26.md](docs/testing/test_cases_catalog_P13_S26.md)  
**Coordination:** claimed in #69 (Claim 30)

---

## Summary

Before: stepping back through an imported game that records `[%clk]` times left the two player clocks on the live clocks; the times showed only in the move list.

After: while a main-line move is reviewed, each player clock shows the time that side had at that move (its first recorded time before it has moved), and neither shows as running. Live play, side lines and games without clock times are unchanged.

How: `pgnCommentClockMs` reads the clock time in milliseconds and `pgnClocksAt` in `src/features/game/reviewClocks.ts` picks each side's time; App passes it to the player panels during review.

No engine, dependency, Tauri, CSP or workflow changes.

---

## Hardening

- Following Kira's #99 finding on `[%eval]` overflow, `[%clk]` gets the same guard: an hour count too large to hold as whole milliseconds reads as no clock time instead of Infinity. (TC-P13S26-07)

## Review fixes (Kira, #69)

- A side that has already moved by the reviewed move, but has no clock time recorded yet, no longer borrows a later time (e.g. 9:55 after Nf3 shown at e4); the recorded clocks are not shown for that position and the live clocks stay. Before a side moves, its first recorded time is still used. (TC-P13S26-08)
- The move-list clock text (`pgnCommentClock`, from S21) now uses the same bound, so a hostile `[%clk]` no longer renders `Infinity:00:00`; valid times keep their exact text. (TC-P13S26-09)

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS (187 files, 1,372 tests)
- `npm run build`: PASS
- `npm run test:e2e`: runs in CI (`tests/e2e/review-clocks.spec.ts`)
