# Pull Request: Phase 13 · Sprint 05 — Blindfold Mode (BL-1109, part B)

**Branch:** `claude/p13-s05-blindfold-mode` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 05, v1.1 backlog `BL-1109` (part B)  
**Catalog Reference:** [test_cases_catalog_P13_S05.md](docs/testing/test_cases_catalog_P13_S05.md)  
**Coordination:** claimed in #69

---

## Summary

Before: there was no way to practise playing without seeing the pieces.

After: a **Blindfold** toggle in the action dock hides every piece on the main board. A bar above the board says the pieces are hidden and offers **Hold to peek** (mouse, touch, or Space/Enter held) and **Show pieces**. Moves still play by click, drag or keyboard, the move history still lists them, and screen-reader labels still name the pieces. The mode is not saved, so every launch starts with pieces showing.

How: `useBlindfold` (state and peek), `BlindfoldBar`, a `board--blindfold` class on the board wrapper that sets `visibility: hidden` on `.chess-piece` (the drag ghost included), and the dock toggle.

No dependency, Tauri, CSP or workflow changes; nothing persisted.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS, see PR body for counts, 0 skips
- `npm run build`: PASS
- `npm run test:e2e`: runs in CI (`tests/e2e/blindfold-mode.spec.ts`)
