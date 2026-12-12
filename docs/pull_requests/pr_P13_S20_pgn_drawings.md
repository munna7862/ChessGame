# Pull Request: Phase 13 · Sprint 20 — PGN Comment Commands and Drawings

**Branch:** `claude/p13-s20-pgn-drawings` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 20  
**Catalog Reference:** [test_cases_catalog_P13_S20.md](docs/testing/test_cases_catalog_P13_S20.md)  
**Coordination:** claimed in #69 (Claim 24)

---

## Summary

Before: a PGN from Lichess or ChessBase showed `[%clk 0:05:00]`, `[%eval 0.3]`, `[%cal Ge2e4]` and `[%csl Rd5]` as raw text after every move, and the arrows and highlights they describe were never drawn.

After: the move list and side lines show only a comment's own words. The shown move's `[%cal]` arrows and `[%csl]` highlights appear on the board in the same colours as right-click drawings (G green, R red, Y amber, B cyan), while the user has drawn none of their own. Export keeps every command, and editing a comment in the Annotate dialog changes its words only.

How: `src/domain/chess/pgnCommentCommands.ts` splits a comment; `MoveHistoryPanel` and `SideLineView` show its words; `Board` takes `moveDrawings`; `App` passes the drawings of the reviewed move, the shown side-line move or the last move (none while trying moves or in blindfold mode) and keeps commands when a comment is saved.

The 2,000-character comment limit counts only the words the player sees, so imported commands never block a save, and a refused save keeps the Annotate dialog open with the draft (found in Kira's review on #69).

No dependency, Tauri, CSP or workflow changes; saved data keeps its shape.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS (181 files, 1,329 tests)
- `npm run build`: PASS
- `npm run test:e2e`: runs in CI (`tests/e2e/pgn-drawings.spec.ts`)
