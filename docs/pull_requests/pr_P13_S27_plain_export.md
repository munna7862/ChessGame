# Pull Request: Phase 13 · Sprint 27 — Export a PGN Without Comment Commands

**Branch:** `claude/p13-s27-plain-export` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 27  
**Catalog Reference:** [test_cases_catalog_P13_S27.md](docs/testing/test_cases_catalog_P13_S27.md)  
**Coordination:** claimed in #69 (Claim 31)

---

## Summary

Before: exporting an imported lichess game always kept its `[%clk]`, `[%eval]`, `[%cal]` and `[%csl]` commands, which some PGN readers show as raw text.

After: when the export holds such commands, the export dialog offers "Leave out clock times, evaluations and arrows written in comments", off by default. Ticked, every `[%…]` command leaves every comment, side lines included; the moves, side lines, marks and each comment's own words stay, and a comment left empty is dropped. Engine evaluations ticked in the same dialog are still written.

How: `plainPgnLine` in `pgnAnnotations.ts` maps the move tree through the existing `pgnCommentText`; `GameSessionController.exportPgn` applies it when `plainComments` is set and the PGN holds a command, then writes any engine evaluations.

No engine, dependency, Tauri, CSP or workflow changes.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS (188 files, 1,377 tests)
- `npm run build`: PASS
- `npm run test:e2e`: runs in CI (`tests/e2e/plain-export.spec.ts`)

No engine, dependency, Tauri, CSP or workflow changes. Export without the box ticked is unchanged.
