# Pull Request: Phase 13 · Sprint 04 — Coordinate Training (BL-1109, part A)

**Branch:** `claude/p13-s04-coordinate-trainer` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 04, v1.1 backlog `BL-1109` (part A)  
**Catalog Reference:** [test_cases_catalog_P13_S04.md](docs/testing/test_cases_catalog_P13_S04.md)  
**Coordination:** claimed in #69

---

## Summary

Before: ChessForge had no way to practise reading the board.

After: a **Coordinate Training** button in the action dock opens a timed drill. Each round lasts 30 seconds: the dialog names a square ("Find e4"), the player clicks it on a plain board, and every hit names a new square. Misses are counted and flashed. At the end it shows "N correct, M missed (P% right)" and the best score this session. The board can be drilled from White's or Black's side, with or without coordinates.

How:

- `coordinateTrainer.ts`: squares, random targets that never repeat the last one, board order per side, square colour, accuracy.
- `useCoordinateTrainer`: round state and a clock read from `Date.now()`.
- `CoordinateTrainerModal`: focus-trapped dialog; counts as an open modal so game shortcuts pause.

Blindfold play (part B) is a follow-up. No dependency, Tauri, CSP or workflow changes; nothing is persisted.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS, see PR body for counts, 0 skips
- `npm run build`: PASS
- `npm run test:e2e`: runs in CI (`tests/e2e/coordinate-trainer.spec.ts`)
