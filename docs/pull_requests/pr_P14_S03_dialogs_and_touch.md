# Pull Request: Phase 14 · Sprint 03 — Dialogs and Touch

**Branch:** `claude/p14-s03-dialogs-and-touch` → `main`  
**Plan:** [P14-S03](../../planning/sprints/P14-S03-dialogs-and-touch.md)  
**Catalog:** [test_cases_catalog_P14_S03.md](../testing/test_cases_catalog_P14_S03.md)  
**Coordination:** Claim 43 on #69

---

## Summary

- **Dialogs:** large ones fill the phone's screen with the title and buttons fixed; every control is at least 48 px; the library shows cards.
- **Touch marks:** resting a finger on a square marks it, moving on draws an arrow. The mouse gestures are unchanged. A touchscreen or a pen on Windows gets the long press too.
- **The Windows app looks the same:** all styles hang on the phone class, and no Windows reference screenshot was retaken.

## Review Log

**Independent review (2026-12-22, `9c308bc`)** by a separate Claude reviewer that did not write the code and was given only the branch and the plan: 2 blocking, 8 non-blocking, 5 suggestions.

- [Reviewer] -> [SDE]: BLOCKING - The 48 px rule turned the dots on the advantage graph into large discs. **Fixed** (E2E-09).
- [Reviewer] -> [SDE]: BLOCKING - At 360 px wide a promotion on the d or e file cut off a piece. **Fixed**: the choice stands in the middle of the board (E2E-04 on three files).
- [Reviewer] -> [SDE]: NON-BLOCKING - The marks in the comment editor were 22 px high. **Fixed**; the editor and the result are now in E2E-01.
- [Reviewer] -> [SDE]: NON-BLOCKING - A resting finger that moved 5 to 8 px could play a move. **Fixed**: touch drags start past 8 px (TC-P14S03-05).
- [Reviewer] -> [SDE]: NON-BLOCKING - A second finger could end a drag. **Fixed**: only the first finger draws (TC-P14S03-06).
- [Reviewer] -> [SDE]: NON-BLOCKING - A long press on the promotion choice marked the square behind it. **Fixed** (TC-P14S03-07).
- [Reviewer] -> [SDE]: NON-BLOCKING - Buttons of the engine error and of messages were small. **Fixed**.
- [Reviewer] -> [SDE]: NON-BLOCKING - Names for screen readers still mention keys. **Moved** to Sprint 5, and the plan now says so.
- [Reviewer] -> [SDET]: NON-BLOCKING - "Can be reached" would have passed with a body that cannot be scrolled. **Fixed**: the test looks for clipped boxes.
- [Reviewer] -> [SM]: NON-BLOCKING - Touch on Windows, the phone script and the guide. **Fixed**.
- [Reviewer] -> [SDE]: SUGGESTIONS - Taken: switches in forced colours, the coordinate trainer on its side, a click after a long press. Not taken: "1 moves" on a library card, and the small numbers under the strength slider, which does the same.

## Verification

| Gate                                    | Where | Result                                                                                                                    |
| :-------------------------------------- | :---- | :------------------------------------------------------------------------------------------------------------------------ |
| Format, lint, typecheck, unit, Windows  | CI    | Pass on `25c1123`                                                                                                         |
| Browser tests and screenshots           | CI    | Pass on `25c1123`; the phone's references were looked at one by one, and no Windows reference changed                     |
| Emulator, test and release-shaped build | CI    | Pass on `25c1123`                                                                                                         |
| Phone (CHK-P14-03)                      | Owner | **Not run yet.** It does not hold this merge; the owner has the test build with Sprints 2 to 4 since 2026-12-22 07:05 UTC |
