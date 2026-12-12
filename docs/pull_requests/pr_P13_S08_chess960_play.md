# Pull Request: Phase 13 · Sprint 08 — Chess960 in the App (BL-1101, part B)

**Branch:** `claude/p13-s08-chess960-play` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 08, v1.1 backlog `BL-1101` (part B)  
**Catalog Reference:** [test_cases_catalog_P13_S08.md](docs/testing/test_cases_catalog_P13_S08.md)  
**Coordination:** claimed in #69 (Claim 12); builds on #81

---

## Summary

Before: the Chess960 rules existed only in the domain layer; the app could not start, save, import or analyse a Chess960 game.

After: New Game has a Rules choice. Chess960 starts a chosen position (0–959, with a back-rank preview) or a random one. Castling works by moving the king onto its own rook or to its g/c square. Games save and resume with their moves, export and import as PGN with `Variant "Chess960"`, and Stockfish searches them in `UCI_Chess960` mode.

How:

- `createVariantAdapter` picks the adapter for a session; `GameSessionController` tracks `variant` and swaps adapters on reset, restore and PGN import (only after an import succeeds).
- Saves gain optional `variant` and `startFen`; older saves are unchanged and load as standard.
- `createAdapterForFen` serves single-position work (game-over check, engine-line and best-move SAN, review positions, recovery): it uses the Chess960 adapter only when the position's castling rights need it, so standard games are untouched.
- The engine service sets `chess960` on a search when the position needs it; the bridge sends `UCI_Chess960` only when that changes.
- The board treats castling onto the own rook as a move and also offers the king's castling square.

Not included: opening names for non-standard Chess960 starts (the ECO table finds no match), and loading a Chess960 FEN through the FEN dialog.

No dependency, Tier 1 config, Tauri, CSP or workflow changes.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS (counts in the PR description)
- `npm run build`: PASS
- `npm run test:e2e`: runs in CI (new `tests/e2e/chess960.spec.ts`)
