# Test Cases Catalog — Phase 13 · Sprint 02: Multi-Line Engine Analysis

**Sprint:** `P13-S02` (`claude/p13-s02-multipv-analysis`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S02-multipv-analysis.md` (v1.1 backlog `BL-1104`)

---

## 1. Test Cases Matrix

| Test ID              | Tier                | Scenario & Expected Outcome                                                                                                                                         | Location                                                        |
| :------------------- | :------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :-------------------------------------------------------------- |
| **TC-P13S02-01**     | Tier 1 (Vitest)     | `info ... multipv N` lines parse the rank; lines without it, or with 0, carry none.                                                                                 | `src/features/engine/__tests__/multiPvEngine.test.ts`           |
| **TC-P13S02-02**     | Tier 1              | A 3-line search sends `setoption name MultiPV value 3` before `position`; the next plain search sets it back to 1 first.                                            | same                                                            |
| **TC-P13S02-03**     | Tier 1              | No `MultiPV` option is sent when the value does not change.                                                                                                         | same                                                            |
| **TC-P13S02-04**     | Tier 1              | `SEARCH_INFO` carries each line's rank, score and moves.                                                                                                            | same                                                            |
| **TC-P13S02-05**     | Tier 1              | Moves format as numbered SAN from the position (`1. e4 e5 2. Nf3`, `12... c5 13. Nf3 d6`), cut at the ply limit and at an illegal move; a bad FEN gives empty text. | same                                                            |
| **TC-P13S02-06**     | Tier 4 (RTL hook)   | The hook's search asks for the requested line count.                                                                                                                | `src/features/engine/__tests__/multiPvEvaluation.test.tsx`      |
| **TC-P13S02-07**     | Tier 4              | Lines are kept one per rank, best first, and replaced as depth grows; only line 1 moves the score and depth.                                                        | same                                                            |
| **TC-P13S02-08**     | Tier 4              | Lines beyond the requested count and lines without moves are ignored.                                                                                               | same                                                            |
| **TC-P13S02-09**     | Tier 4              | Line scores are from White's side; lines clear when the position changes.                                                                                           | same                                                            |
| **TC-P13S02-10**     | Tier 1              | The line count is clamped to 1–5.                                                                                                                                   | same                                                            |
| **TC-P13S02-11**     | Tier 4 (RTL)        | The panel shows depth, each line's score and numbered moves, and no more rows than lines.                                                                           | same                                                            |
| **TC-P13S02-12**     | Tier 4              | The panel explains paused, engine unavailable and game over states.                                                                                                 | same                                                            |
| **TC-P13S02-13**     | Tier 1              | `engineLines` defaults to 0, accepts integers 0–5, rejects others, and repairs bad stored values to 0.                                                              | `src/features/engine/__tests__/engineLinesIntegration.test.tsx` |
| **TC-P13S02-14**     | Tier 4 (App)        | With lines off there is no panel and no engine search.                                                                                                              | same                                                            |
| **TC-P13S02-15**     | Tier 4              | Choosing 3 lines persists, searches with MultiPV 3, lists the lines, leaves the evaluation bar off; choosing Off hides the panel.                                   | same                                                            |
| **TC-P13S02-16**     | Tier 4              | Against the engine, its search has no MultiPV and the panel shows paused while it thinks.                                                                           | same                                                            |
| **TC-P13S02-E2E-01** | Tier 5 (Playwright) | Real Stockfish fills three numbered lines with a depth; the setting survives a reload.                                                                              | `tests/e2e/engine-lines.spec.ts`                                |
| **TC-P13S02-E2E-02** | Tier 5              | With five lines the engine opponent still replies, the panel returns to ready, and nothing overflows at 1200×800.                                                   | same                                                            |

---

## 2. Notes

- Existing evaluation tests were updated only to expect the new `lines: []` field; their assertions are unchanged.
- Settings fixtures in persistence tests gained `engineLines`, matching the new schema field.
