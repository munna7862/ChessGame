# Pull Request: Phase 13 · Sprint 11 — Book Moves (BL-1102, part B)

**Branch:** `claude/p13-s11-book-moves` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 11, v1.1 backlog `BL-1102` (part B)  
**Catalog Reference:** [test_cases_catalog_P13_S11.md](docs/testing/test_cases_catalog_P13_S11.md)  
**Coordination:** claimed in #69 (Claim 15)

---

## Summary

Before: the move list named the opening of the position on the board, but gave no hint which moves stay in known theory.

After: under the opening label, a collapsed "Book moves (n)" section lists every legal move that leads to a named opening position, with its ECO code and name (after 1.e4: c5 B20 Sicilian Defense, e6 C00 French Defense, and so on). It follows the live position, history review and side-line view. Chess960 games show none. The list is read-only.

How: `bookMoves.ts` checks each legal move's resulting position against the existing offline ECO table. With no game statistics available, openings with more named lines in the table come first, then ECO code and SAN. `useBookMoves` shares the lazily loaded table with the opening label.

No new data, dependency, Tauri, CSP or workflow changes.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS, 171 files, 1,271 tests, 0 skips
- `npm run build`: PASS
- `npm run test:e2e`: runs in CI (`tests/e2e/book-moves.spec.ts`)
