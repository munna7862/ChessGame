# Test Cases Catalog — Phase 13 · Sprint 27: Export a PGN Without Comment Commands

**Sprint:** `P13-S27` (`claude/p13-s27-plain-export`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S27-plain-export.md`

---

## 1. Test Cases Matrix

| Test ID              | Tier                | Scenario & Expected Outcome                                                                                                                 | Location                                           |
| :------------------- | :------------------ | :------------------------------------------------------------------------------------------------------------------------------------------ | :------------------------------------------------- |
| **TC-P13S27-01**     | Tier 1 (Vitest)     | Every command leaves comments and comments-before, side lines included; words and marks stay; emptied comments are dropped.                 | `src/features/game/__tests__/plainExport.test.tsx` |
| **TC-P13S27-02**     | Tier 1              | The session leaves out commands only when asked; moves, side lines, marks and tags stay; a game with no commands exports exactly as before. | same                                               |
| **TC-P13S27-03**     | Tier 1              | With engine evaluations asked for too, old commands go and the new `[%eval]` are written; comment words stay.                               | same                                               |
| **TC-P13S27-04**     | Tier 2 (fast-check) | Any mix of words and commands exports plain and imports back with the same moves and words, and no commands.                                | same                                               |
| **TC-P13S27-05**     | Tier 4 (Component)  | The export dialog offers the option only when the export holds a command, off by default; ticking it removes the commands.                  | same                                               |
| **TC-P13S27-06**     | Tier 4 (Component)  | Closing the dialog sets both export options (plain comments, engine evaluations) back off, so the next game opens on the full export.       | same                                               |
| **TC-P13S27-07**     | Tier 1 / Tier 4     | Text like `[%` inside a tag is not a comment command: no checkbox, and the plain export is byte-for-byte the full one.                      | same                                               |
| **TC-P13S27-E2E-01** | Tier 5 (Playwright) | After importing a lichess game, the export leaves out its commands once the box is ticked.                                                  | `tests/e2e/plain-export.spec.ts`                   |

---

## 2. Notes

- No skips, no real-time sleeps, no weakened assertions.
