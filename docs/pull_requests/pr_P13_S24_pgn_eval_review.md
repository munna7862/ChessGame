# Pull Request: Phase 13 · Sprint 24 — Game Review from a PGN's Own Evaluations

**Branch:** `claude/p13-s24-pgn-eval-review` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 24  
**Catalog Reference:** [test_cases_catalog_P13_S24.md](docs/testing/test_cases_catalog_P13_S24.md)  
**Coordination:** claimed in #69 (Claim 28)

---

## Summary

Before: an imported game whose moves carry `[%eval]` commands, as lichess exports do, still needed an engine run in the Game Analysis panel before it showed accuracy, `?!`/`?`/`??` counts and the advantage graph.

After: such a game shows its review as soon as it is imported, with the note "From the evaluations in the imported PGN.". The panel's button reads "Analyze with engine" and runs a fresh engine review, which then replaces it. A game missing any evaluation behaves as before. Move-list marks still come from an engine run only, since such PGNs carry their own.

How: `pgnCommentEval` in `pgnCommentCommands.ts` reads the command from White's side; `pgnEvalReport` builds the report with the existing `buildGameAnalysis`, taking a game-ending move's score from its final position. The first move is judged against its own evaluation, as the PGN has none before it.

No engine, dependency, Tauri, CSP or workflow changes.

---

## Review fixes (Kira, #69)

- A finished position (checkmate or stalemate) now wins over an imported `[%eval]` that says otherwise, so Scholar's mate with `{[%eval #-1]}` on `Qxf7#` scores the mating move as good, 100%, no loss. The comment itself is left as written. (TC-P13S24-07)
- `[%eval]` values too large to hold as whole centipawns (they overflowed to Infinity) and mate counts that are not whole numbers (`#1.9` used to read as mate in 1) now read as no evaluation. (TC-P13S24-08)

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS (185 files, 1,357 tests)
- `npm run build`: PASS
- `npm run test:e2e`: runs in CI (`tests/e2e/pgn-eval-review.spec.ts`)
