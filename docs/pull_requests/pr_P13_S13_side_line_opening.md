# Pull Request: Phase 13 · Sprint 13 — Opening Name Follows the Side Line

**Branch:** `claude/p13-s13-side-line-opening` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 13  
**Catalog Reference:** [test_cases_catalog_P13_S13.md](docs/testing/test_cases_catalog_P13_S13.md)  
**Coordination:** claimed in #69 (Claim 17)

---

## Summary

Before: while a side line from an imported PGN was shown on the board, the opening label still named the main-line position.

After: the label names the side line's position (showing `2. f4 exf4` gives C33 King's Gambit Accepted; the nested `2... d5` gives C31 Falkbeer Countergambit) and goes back to the game's opening on Back to game.

How: `sideLinePathNodes` turns a side-line move's id into the moves from the start of the game; App passes their positions to `useOpeningClassification`, which now takes optional `positionFens`.

No data, dependency, Tauri, CSP or workflow changes.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS, 173 files, 1,282 tests, 0 skips
- `npm run build`: PASS
- `npm run test:e2e`: runs in CI (`tests/e2e/side-line-opening.spec.ts`)
