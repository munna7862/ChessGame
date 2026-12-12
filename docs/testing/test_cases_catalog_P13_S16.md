# Test Cases Catalog — Phase 13 · Sprint 16: Comments on Moves

**Sprint:** `P13-S16` (`claude/p13-s16-move-comments`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S16-move-comments.md`

---

## 1. Test Cases Matrix

| Test ID              | Tier                | Scenario & Expected Outcome                                                                           | Location                                            |
| :------------------- | :------------------ | :---------------------------------------------------------------------------------------------------- | :-------------------------------------------------- |
| **TC-P13S16-01**     | Tier 1 (Vitest)     | A game move's comment is added (whitespace folded), changed and removed; export follows.              | `src/features/game/__tests__/moveComments.test.tsx` |
| **TC-P13S16-02**     | Tier 1              | A side-line move's comment is set; a `}` in it does not break the exported PGN, which re-imports.     | same                                                |
| **TC-P13S16-03**     | Tier 1              | A plain game gets a move tree for its first comment, kept across a restart.                           | same                                                |
| **TC-P13S16-04**     | Tier 1              | Unknown moves and comments over 2,000 characters are refused and change nothing.                      | same                                                |
| **TC-P13S16-05**     | Tier 4 (App)        | Reviewing a move: add a comment, see it; edit shows the current comment; Cancel keeps; empty removes. | same                                                |
| **TC-P13S16-06**     | Tier 4 (App)        | A side-line move's comment is saved and shown; a too-long comment shows an error and cannot be saved. | same                                                |
| **TC-P13S16-07**     | Tier 4 (App)        | The start position has no Comment button; the first move does.                                        | same                                                |
| **TC-P13S16-E2E-01** | Tier 5 (Playwright) | A comment on a reviewed move is shown, kept after reload and continue, and exported.                  | `tests/e2e/move-comments.spec.ts`                   |

---

## 2. Notes

- No skips, no real-time sleeps, no weakened assertions.
