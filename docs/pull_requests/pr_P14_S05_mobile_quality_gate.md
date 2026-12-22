# Pull Request: Phase 14 · Sprint 05 — Mobile Quality Gate

**Branch:** `claude/p14-s05-mobile-quality` → `main`  
**Plan:** [P14-S05](../../planning/sprints/P14-S05-mobile-quality-gate.md)  
**Catalog:** [test_cases_catalog_P14_S05.md](../testing/test_cases_catalog_P14_S05.md)  
**Coordination:** Claim 43 on #69

---

## Summary

- **Split screen:** the board and the buttons are in sight in half a phone's screen.
- **Large text:** at 130% nothing leaves its button and nothing scrolls sideways.
- **Screen readers:** the computer's moves are spoken, on Windows too, and on a phone no name speaks of keys or a desktop.
- **The oldest WebView is now 109** instead of 91. The source used functions that 91 does not have, among others for the Back button, and no emulator test could show that 91 works.
- **The tests:** a `phone` project in Playwright, and emulators with Android 16, 13 and 8 that turn, fold and split the window and enlarge the text.
- **The long test** in the test app: 30 minutes of analysis with speed, battery, heat and memory, for the owner's phone.

## Review Log

**Independent review (2026-12-22, `31ed2ec`)** by a separate Claude reviewer that did not write the code and was given only the branch and the plan: 3 blocking, 13 non-blocking, 5 suggestions.

- [Reviewer] -> [SDE]: BLOCKING - The player's own promotion was spoken as "promoted to q". **Fixed** (TC-P14S05-01, through the board).
- [Reviewer] -> [SDET]: BLOCKING - The check for names of keys could not see "Start (Home)" and its like. **Fixed**; the pattern is now tested against the old names.
- [Reviewer] -> [SDET]: BLOCKING - The emulator's turning, folding and large text passed also when nothing had changed. **Fixed**: the page's shape and the text's height are checked, all boxes come from one look, and two looks must agree.
- [Reviewer] -> [SDE]: NON-BLOCKING - In half a screen the engine error and the hint covered the buttons or the board, and the menu and the coordinate trainer kept their wide layout. **Fixed** (E2E-04, -05, -09).
- [Reviewer] -> [SDE]: NON-BLOCKING - The spoken move replaced "Game resumed" and "Game imported", and was lost during a review. **Fixed** (TC-P14S05-02).
- [Reviewer] -> [SDET]: NON-BLOCKING - The test about an undone move could not fail. **Fixed**; checked with a deliberate fault.
- [Reviewer] -> [SDE]: NON-BLOCKING - Games in a phone's library still said "ChessForge Desktop". **Fixed** (TC-P14S05-03).
- [Reviewer] -> [SDE]: NON-BLOCKING - The long test could finish although the phone had paused it, hung when the engine could not start, showed an older result, and could lose the screen to the game's clock. **Fixed** (TC-P14S05-04).
- [Reviewer] -> [SDET]: NON-BLOCKING - Nothing checked the battery plugin in a built app. **Fixed**: in both packages, and once on an emulator (AND-06).
- [Reviewer] -> [SDET]: NON-BLOCKING - Unnamed fields that hold a value passed. **Fixed**.
- [Reviewer] -> [SDE]: SUGGESTIONS - All taken: the version of the oldest WebView is checked, a review's bar no longer moves the buttons under the finger, nothing is spoken at full speed between computers, and every search of the long test starts empty. The lint rule for old WebViews is gone, since the oldest is now 109.

## Verification

- **CI on the pull request's last commit** is the record: lint, types, Vitest, Playwright E2E with the `phone` project, screenshots, the Windows build, the APK checks, and the emulators with Android 16 (both packages), 13 and 8. It merges only when all are green.
- **Screenshots:** four phone references are retaken, for words that changed (no "arrow keys", "Site ChessForge", the menu). They were looked at one by one. No Windows reference changed.
- **Found by the emulator during the sprint:** the new check of large text asked the whole version badge to grow by a fifth, but its padding stays, so 82 px became 92. The check now allows for that; the text itself grew by 30%.
- **CHK-P14-05 on the owner's phone: not run yet.** It holds v1.5.0, not this merge.
