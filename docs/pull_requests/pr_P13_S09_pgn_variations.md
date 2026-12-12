# Pull Request: Phase 13 · Sprint 09 — PGN Variations, Comments and NAGs (BL-1103, part A)

**Branch:** `claude/p13-s09-pgn-variations` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 09, v1.1 backlog `BL-1103` (part A)  
**Catalog Reference:** [test_cases_catalog_P13_S09.md](docs/testing/test_cases_catalog_P13_S09.md)  
**Coordination:** claimed in #69 (Claim 13)

---

## Summary

Before: PGN import kept only the main line; side lines, comments and NAGs were dropped and could not be written back.

After: the chess domain can read annotated PGN into a move tree (variations, nested variations, `{}` and `;` comments, `$n` NAGs and `!`/`?` marks), check every line against the rules, and write the tree back as PGN. Writing then reading gives the same tree.

How: new `pgnTree.ts` (tokenizer, parser, checker, writer); `formatPgnTagSection` shared with `formatPgn`, whose output is unchanged. The app does not use the tree yet; part B shows variations in the move list.

No UI, dependency, Tauri, CSP or workflow changes.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS, see PR body for counts, 0 skips
- `npm run build`: PASS
- `npm run test:e2e`: runs in CI (no new spec in this part)
