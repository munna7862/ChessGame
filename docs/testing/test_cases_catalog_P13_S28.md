# Test Cases Catalog — Phase 13 · Sprint 28: Export Only the Main Line

**Sprint:** `P13-S28` (`claude/p13-s28-main-line-export`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S28-main-line-export.md`

---

## 1. Test Cases Matrix

| Test ID              | Tier                | Scenario & Expected Outcome                                                                                                                       | Location                                              |
| :------------------- | :------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------ | :---------------------------------------------------- |
| **TC-P13S28-01**     | Tier 1 (Vitest)     | Side lines leave the line; each move keeps its comments, comment-before and marks; side lines are detected.                                       | `src/features/game/__tests__/mainLineExport.test.tsx` |
| **TC-P13S28-02**     | Tier 1              | The session leaves out side lines only when asked; main line, tags, comments and marks stay; a game without side lines exports exactly as before. | same                                                  |
| **TC-P13S28-03**     | Tier 1              | Together with plain comments and engine evaluations: no side lines, no old commands, the new `[%eval]` written, marks kept.                       | same                                                  |
| **TC-P13S28-04**     | Tier 2 (fast-check) | Any mix of side lines and words exports with the same main line and words and no side lines; with none, byte-for-byte as before.                  | same                                                  |
| **TC-P13S28-05**     | Tier 4 (Component)  | The dialog offers the option only with side lines, off by default; ticking it removes them; closing sets it back off.                             | same                                                  |
| **TC-P13S28-E2E-01** | Tier 5 (Playwright) | After importing a game with side lines, the export leaves them out once the box is ticked.                                                        | `tests/e2e/main-line-export.spec.ts`                  |

---

## 2. Notes

- No skips, no real-time sleeps, no weakened assertions.
