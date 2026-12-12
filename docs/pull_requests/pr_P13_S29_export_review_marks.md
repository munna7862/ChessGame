# Pull Request: Phase 13 · Sprint 29 — Export the Game Review's Marks

**Branch:** `claude/p13-s29-export-review-marks` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 29  
**Catalog Reference:** [test_cases_catalog_P13_S29.md](docs/testing/test_cases_catalog_P13_S29.md)  
**Coordination:** claimed in #69 (Claim 33)

---

## Summary

Before: after "Analyze game", the export could carry the review's evaluations but not its `?!`, `?` and `??` marks.

After: once a review with marks is done, the export dialog offers "Include the review's marks (?!, ?, ??)", off by default and off again after the dialog closes. Ticked, each marked main-line move gets its NAG (`$6`, `$2`, `$4`); a move that already has a mark of its own keeps it. It works with the evaluations, plain-comments and main-line options.

How: `reportPgnMarks` in `pgnEvalReport.ts`; `GameSessionController.exportPgn` writes them when `reviewMarks` matches the moves played.

No engine, dependency, Tauri, CSP or workflow changes.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS (190 files, 1,388 tests)
- `npm run build`: PASS
- `npm run test:e2e`: runs in CI (`tests/e2e/export-review-marks.spec.ts`)

No engine, dependency, Tauri, CSP or workflow changes. Export without the box ticked is unchanged.
