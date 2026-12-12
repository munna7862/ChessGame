# Pull Request: Phase 13 · Sprint 23 — Chess960 Positions by FEN

**Branch:** `claude/p13-s23-chess960-fen` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 23  
**Catalog Reference:** [test_cases_catalog_P13_S23.md](docs/testing/test_cases_catalog_P13_S23.md)  
**Coordination:** claimed in #69 (Claim 27)

---

## Summary

Before: the FEN dialog and the new-game dialog's custom position rejected a Chess960 FEN such as `bbqnnrkr/pppppppp/8/8/8/8/PPPPPPPP/BBQNNRKR w HFhf - 0 1` (the "Out of Scope" item of Sprint 8).

After: both dialogs accept it and the FEN dialog says "Valid Chess960 Position". "Load into Game" and "Start Game with FEN" play it under Chess960 rules, castling included, and the game survives a restart. Loading a FEN now also drops the previous game's move tree, which does not belong to the new position. Standard FEN validation is unchanged.

How: `validatePositionFen` in `variantAdapter.ts` checks a FEN whose castling needs Chess960 rules with the Chess960 adapter; `GameSessionController.loadFen` and `resolveNewGameSession` switch to Chess960 for such a FEN.

No dependency, Tauri, CSP or workflow changes.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS (184 files, 1,349 tests)
- `npm run build`: PASS
- `npm run test:e2e`: runs in CI (`tests/e2e/chess960-fen.spec.ts`)
