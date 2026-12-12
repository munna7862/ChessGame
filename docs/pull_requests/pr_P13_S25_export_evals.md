# Pull Request: Phase 13 · Sprint 25 — Export Engine Evaluations into the PGN

**Branch:** `claude/p13-s25-export-evals` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 25  
**Catalog Reference:** [test_cases_catalog_P13_S25.md](docs/testing/test_cases_catalog_P13_S25.md)  
**Coordination:** claimed in #69 (Claim 29)

---

## Summary

Before: after "Analyze game", the exported PGN held only the moves, so the review's scores were lost with the session.

After: once an engine review is done, the export dialog shows "Include engine evaluations from the game review" (off by default). Ticked, each main-line move gets an `[%eval]` command, as lichess writes it, replacing any older one and keeping the comment's words and other commands. With Sprint 24, that file imports back with its review. Without a review, or unticked, the export is unchanged.

How: `MoveAnalysis.scoreAfter` keeps each move's score and `reportPgnEvals` turns the review into evaluations from White's side; `GameSessionController.exportPgn(tags, { evaluations })` writes them with `withPgnEval`, and ignores a list that does not match the moves played.

No engine, dependency, Tauri, CSP or workflow changes.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS (186 files, 1,363 tests)
- `npm run build`: PASS
- `npm run test:e2e`: runs in CI (`tests/e2e/export-evaluations.spec.ts`)
