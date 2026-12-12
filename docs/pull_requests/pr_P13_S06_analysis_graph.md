# Pull Request: Phase 13 · Sprint 06 — Advantage Graph and Move Marks (BL-1106, part B)

**Branch:** `claude/p13-s06-analysis-graph` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 06, v1.1 backlog `BL-1106` (part B)  
**Catalog Reference:** [test_cases_catalog_P13_S06.md](docs/testing/test_cases_catalog_P13_S06.md)  
**Coordination:** claimed in #69

---

## Summary

Before: the post-game analysis listed the marked moves in its own panel only, with no picture of how the game swung.

After: a finished analysis draws an **advantage graph** of White's winning chances in the Game Analysis panel, with a coloured button on every inaccuracy, mistake and blunder and a cursor on the move being reviewed. Clicking a marker, or anywhere on the graph, opens that move. The move list also shows `?!`, `?` and `??` after marked moves. Both clear as soon as the game changes.

How: `advantageSeries` and `moveQualityMarks` derive everything from the existing report; `AdvantageGraph` (SVG plus HTML marker buttons); optional `moveMarks` on `MoveHistoryPanel`; App wiring.

No dependency, Tauri, CSP or workflow changes; nothing persisted.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS, see PR body for counts, 0 skips
- `npm run build`: PASS
- `npm run test:e2e`: runs in CI (`tests/e2e/analysis-graph.spec.ts`)
