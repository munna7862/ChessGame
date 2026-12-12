# Test Cases Catalog — Phase 13 · Sprint 06: Advantage Graph and Move Marks

**Sprint:** `P13-S06` (`claude/p13-s06-analysis-graph`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S06-analysis-graph.md` (v1.1 backlog `BL-1106`, part B)

---

## 1. Test Cases Matrix

| Test ID              | Tier                | Scenario & Expected Outcome                                                                                                      | Location                                                            |
| :------------------- | :------------------ | :------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------ |
| **TC-P13S06-01**     | Tier 1 (Vitest)     | Fool's mate: White's chances before the first move and after each of the four moves, reaching 0 at the blunder.                  | `src/features/analysis/__tests__/advantageSeries.test.ts`           |
| **TC-P13S06-02**     | Tier 1              | A game where Black moves first is converted to White's chances correctly.                                                        | same                                                                |
| **TC-P13S06-03**     | Tier 1              | An empty game gives no series and no marks.                                                                                      | same                                                                |
| **TC-P13S06-04**     | Tier 1              | Marks contain only the inaccuracy and the blunder, by ply.                                                                       | same                                                                |
| **TC-P13S06-05**     | Tier 2 (fast-check) | For any scores the series has one point per position, each within 0–100 and equal to White's chances.                            | same                                                                |
| **TC-P13S06-06**     | Tier 4 (RTL)        | The graph draws one point per position and a labelled, placed button on each marked move; a marker click selects its ply.        | `src/features/analysis/__tests__/AdvantageGraph.test.tsx`           |
| **TC-P13S06-07**     | Tier 4              | The cursor sits on the reviewed ply, or the last ply when live, or the start.                                                    | same                                                                |
| **TC-P13S06-08**     | Tier 4              | A click on the graph opens the nearest move, clamped to the ends.                                                                | same                                                                |
| **TC-P13S06-09**     | Tier 4              | No graph for a game with no moves.                                                                                               | same                                                                |
| **TC-P13S06-10**     | Tier 4 (RTL)        | The move list shows ?!, ? and ?? after marked moves and adds the quality to their names.                                         | `src/features/game/__tests__/MoveHistoryMarks.test.tsx`             |
| **TC-P13S06-11**     | Tier 4              | Without marks the move list text and names are unchanged.                                                                        | same                                                                |
| **TC-P13S06-12**     | Tier 4 (App)        | A finished analysis marks the move list and draws the graph; a marker opens review and moves the cursor; a new move clears both. | `src/features/analysis/__tests__/analysisGraphIntegration.test.tsx` |
| **TC-P13S06-E2E-01** | Tier 5 (Playwright) | Real Stockfish: `g4??` in the move list and a blunder marker on the graph that opens review.                                     | `tests/e2e/analysis-graph.spec.ts`                                  |
| **TC-P13S06-E2E-02** | Tier 5              | At 1200×800 the graph fits the panel; a click at its left edge opens the starting position; no overflow.                         | same                                                                |
