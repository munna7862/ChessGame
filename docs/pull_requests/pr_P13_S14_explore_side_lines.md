# Pull Request: Phase 13 · Sprint 14 — Try a Move from a Reviewed Position

**Branch:** `claude/p13-s14-explore-side-lines` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 14  
**Catalog Reference:** [test_cases_catalog_P13_S14.md](docs/testing/test_cases_catalog_P13_S14.md)  
**Coordination:** claimed in #69 (Claim 18)

---

## Summary

Before: the board was read-only while reviewing an earlier position or a side line, so the only side lines were the ones in an imported PGN.

After: a "Try a move" button on the review and side-line banners lets the user play moves on the board. Each move is added to the game's move tree as a side line (or continues, branches inside, or follows an existing line) and shown in the move list; it is kept on PGN export and across a restart. Playing the game's own move goes back to it. The live game, clock and engine are not touched.

How: `sideLineEditing.ts` builds a move tree for any game and places a move in it; `GameSessionController.addSideLineMove` checks the move from the shown position and updates the tree. App runs a second board interaction on a scratch game of the shown position while trying moves.

No dependency, Tauri, CSP or workflow changes.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS, 175 files, 1,292 tests, 0 skips
- `npm run build`: PASS
- `npm run test:e2e`: runs in CI (`tests/e2e/explore-side-lines.spec.ts`)
