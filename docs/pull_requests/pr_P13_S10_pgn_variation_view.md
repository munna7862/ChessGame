# Pull Request: Phase 13 · Sprint 10 — Side Lines from Imported PGN (BL-1103, part B)

**Branch:** `claude/p13-s10-pgn-variation-view` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 10, v1.1 backlog `BL-1103` (part B)  
**Catalog Reference:** [test_cases_catalog_P13_S10.md](docs/testing/test_cases_catalog_P13_S10.md)  
**Coordination:** claimed in #69 (Claim 14)

---

## Summary

Before: importing an annotated PGN kept only the main line; side lines, comments and NAGs were lost, also on export.

After: the move list shows an imported game's comments, NAG symbols and side lines (nested ones in place). Clicking a side-line move shows that position on the read-only board with a "Side line" banner and a Back to game button. Exporting the game keeps the side lines, comments and NAGs. Playing a move off the imported main line, starting a new game or restoring a saved game drops them.

How: the session keeps the checked tree from #83 in memory (`pgnAnnotations`); `pgnAnnotations.ts` and `SideLineView` render it; App reuses the review snapshot path for side-line positions.

No dependency, Tauri, CSP or workflow changes. Side lines are not saved across an app restart.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS, see PR body for counts, 0 skips
- `npm run build`: PASS
- `npm run test:e2e`: runs in CI (`tests/e2e/pgn-variations.spec.ts`)
