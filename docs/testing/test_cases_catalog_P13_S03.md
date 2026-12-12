# Test Cases Catalog — Phase 13 · Sprint 03: Post-Game Analysis

**Sprint:** `P13-S03` (`claude/p13-s03-post-game-analysis`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S03-post-game-analysis.md` (v1.1 backlog `BL-1106`, part A)

---

## 1. Test Cases Matrix

| Test ID              | Tier                | Scenario & Expected Outcome                                                                                               | Location                                                           |
| :------------------- | :------------------ | :------------------------------------------------------------------------------------------------------------------------ | :----------------------------------------------------------------- |
| **TC-P13S03-01**     | Tier 1 (Vitest)     | Winning chances: 50% at 0, symmetric, about 59.1% at +100, 100/0 for mates, flipped for Black.                            | `src/features/analysis/__tests__/moveClassification.test.ts`       |
| **TC-P13S03-02**     | Tier 1              | Inaccuracy, mistake and blunder start exactly at 5, 10 and 15 points.                                                     | same                                                               |
| **TC-P13S03-03**     | Tier 1              | Move accuracy is about 100 with no loss, about 63.6 at 10 points, 0 for large losses, and decreasing.                     | same                                                               |
| **TC-P13S03-04**     | Tier 1              | Fool's mate: 1. f3?! and 2. g4?? marked with the engine's move; Black's moves unmarked; per-side counts and accuracy.     | same                                                               |
| **TC-P13S03-05**     | Tier 1              | Mismatched position count gives no report; an empty game gives empty summaries.                                           | same                                                               |
| **TC-P13S03-06**     | Tier 2 (fast-check) | For any scores, losses are never negative, accuracy stays in 0–100, marks follow the thresholds, and counts add up.       | same                                                               |
| **TC-P13S03-07**     | Tier 4 (RTL hook)   | Each position is searched in order at skill 20 and 300 ms; checkmate is scored locally; progress; final report.           | `src/features/analysis/__tests__/useGameAnalysis.test.tsx`         |
| **TC-P13S03-08**     | Tier 4              | A new move stops the running search at once (engine ready again) and resets to idle.                                      | same                                                               |
| **TC-P13S03-09**     | Tier 4              | Losing availability or cancelling stops at once; a finished report goes stale when the game changes.                      | same                                                               |
| **TC-P13S03-10**     | Tier 4              | A silent engine is stopped by the watchdog and the analysis reports an error.                                             | same                                                               |
| **TC-P13S03-11**     | Tier 4              | No moves, or not available: starting does nothing.                                                                        | same                                                               |
| **TC-P13S03-12**     | Tier 4 (RTL)        | The panel offers to start, shows progress with cancel, and explains a failure.                                            | `src/features/analysis/__tests__/gameAnalysisIntegration.test.tsx` |
| **TC-P13S03-13**     | Tier 4              | Summary per player, marked moves with symbols and the engine's move; selecting one calls back with its ply.               | same                                                               |
| **TC-P13S03-14**     | Tier 4 (App)        | In a two-player game the panel appears, analysis runs, a marked move opens review, and a new move makes the report stale. | same                                                               |
| **TC-P13S03-15**     | Tier 4              | The evaluation bar pauses (its search stopped) during analysis; a game in progress against the engine offers no analysis. | same                                                               |
| **TC-P13S03-E2E-01** | Tier 5 (Playwright) | Real Stockfish marks 2. g4?? in Fool's mate; Black has no blunders; selecting the move opens review.                      | `tests/e2e/game-analysis.spec.ts`                                  |
| **TC-P13S03-E2E-02** | Tier 5              | Cancel stops a running analysis, the board still takes moves, a rerun finishes, and nothing overflows at 1200×800.        | same                                                               |

---

## 2. Notes

- Thresholds and the accuracy formula follow lichess's published method; per-side accuracy here is a plain mean of move accuracies.
- Analysis uses 300 ms per position (about 25 s for a 40-move game).
