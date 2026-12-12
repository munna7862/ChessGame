# Pull Request: Phase 13 · Sprint 22 — Make a Side Line the Main Line

**Branch:** `claude/p13-s22-make-main-line` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 22  
**Catalog Reference:** [test_cases_catalog_P13_S22.md](docs/testing/test_cases_catalog_P13_S22.md)  
**Coordination:** claimed in #69 (Claim 26)

---

## Summary

Before: a side line could be viewed, annotated and deleted, but not made the game's own moves.

After: "Make main line" on the side-line banner plays the shown line as the game. The game goes back to where the line starts and plays its moves; the old continuation becomes a side line with its comments and marks, and doing the same on it restores the game. Nested lines play through their parents. It is not offered against the computer (it would answer at once), once the game is over, or while trying moves.

How: `sideLineWholeLine` in `pgnAnnotations.ts`; `GameSessionController.promoteSideLine` checks the whole line on a separate board first, then undoes to the branch point and plays the line, and `followHistory` (Sprint 19) rebuilds the tree. A failure changes nothing.

Promotion follows the exact branch chosen at every level, so a nested line or one of two lines that start with the same move keeps its own comments and marks (found in Kira's review on #69).

With the new button the side-line banner holds up to five buttons, so it now wraps inside the board column; before, it ran under the sidebar at 1200×800 and the sidebar covered “Delete from here” (caught by `delete-side-line.spec.ts` in CI).

No dependency, Tauri, CSP or workflow changes.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS (183 files, 1,343 tests)
- `npm run build`: PASS
- `npm run test:e2e`: runs in CI (`tests/e2e/make-main-line.spec.ts`)
