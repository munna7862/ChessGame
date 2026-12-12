# Pull Request: Phase 13 · Sprint 16 — Comments on Moves

**Branch:** `claude/p13-s16-move-comments` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 16  
**Catalog Reference:** [test_cases_catalog_P13_S16.md](docs/testing/test_cases_catalog_P13_S16.md)  
**Coordination:** claimed in #69 (Claim 20)

---

## Summary

Before: comments from an imported PGN could be read but not changed, and the user could not add notes to their own games or side lines.

After: while reviewing a game move or showing a side-line move, a "Comment" button opens a dialog to add, change or remove that move's comment (up to 2,000 characters). The comment shows in the move list, is exported in the PGN and is kept across a restart. The game's moves are not changed.

How: `setMoveComment` in `sideLineEditing.ts` edits the move tree; `GameSessionController.setMoveComment` applies it, building a tree for a plain game when needed; App adds the button and `MoveCommentModal`.

No dependency, Tauri, CSP or workflow changes.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS, 177 files, 1,305 tests, 0 skips
- `npm run build`: PASS
- `npm run test:e2e`: runs in CI (`tests/e2e/move-comments.spec.ts`)
