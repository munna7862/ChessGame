# Pull Request: Phase 14 · Sprint 04 — Behaving Like an Android App

**Branch:** `claude/p14-s04-android-behaviour` → `main`  
**Plan:** [P14-S04](../../planning/sprints/P14-S04-behaving-like-an-android-app.md)  
**Catalog:** [test_cases_catalog_P14_S04.md](../testing/test_cases_catalog_P14_S04.md)  
**Coordination:** Claim 43 on #69

---

## Summary

- **Back** closes the innermost thing first and then leaves the app running in the background.
- **Leaving the app** stops the clock and the engine and saves. The clock waits for a tap on return.
- **Saves are also files,** written at once, so Android can end the app at any time.
- **Exports** open the share sheet; copying and pasting go through the phone.
- **A plugin of our own** takes the place of the official `filesystem` plugin, for the reason in the sprint plan.

## Review Log

**Independent review (2026-12-22, `9bf3852`)** by a separate Claude reviewer that did not write the code and was given only the branch and the plan: nothing blocking, 9 non-blocking, 3 suggestions. All are fixed.

- [Reviewer] -> [SDE]: NON-BLOCKING - Undo while the clock waited took back two moves instead of one. **Fixed**; Hint waits for the clock too.
- [Reviewer] -> [SDE]: NON-BLOCKING - Time that ran out in the last tenth of a second before leaving never ended the game. **Fixed**, also for pausing Computer vs Computer.
- [Reviewer] -> [SDE]: NON-BLOCKING - Back closed two dialogs at once. **Fixed** in `useFocusTrap`, so Escape on Windows closes only the front one as well.
- [Reviewer] -> [SDE]: NON-BLOCKING - Back did nothing on a tablet once the page was scrolled. **Fixed**.
- [Reviewer] -> [SDE]: NON-BLOCKING - On a tablet the "Clock stopped" notice covered a part of the page that it was not made for. **Fixed**: it covers the whole screen there, the board on a phone.
- [Reviewer] -> [SDE]: NON-BLOCKING - Back on the question about a saved game could lead to losing it. **Fixed**: the app goes to the background and the question stays.
- [Reviewer] -> [SDE]: NON-BLOCKING - A second tap on Share reported a failure and could delete the file in use. **Fixed**: one share at a time, and exported files are kept for an hour.
- [Reviewer] -> [SDET]: NON-BLOCKING - The emulator's share test passed without a file. **Fixed** for the test app.
- [Reviewer] -> [SDET]: NON-BLOCKING - 13 of 17 deliberate faults were not caught. **Fixed**: tests for the library's file, Computer vs Computer, the analysis, the engine's worker, the order of Back, and the Capacitor side.
- [Reviewer] -> [SDE]: SUGGESTIONS - Taken: a limit on waiting for the phone at start, the message about a stopped analysis comes on return, and the documents.

## Verification

| Gate                                    | Where | Result                                                                                                                                |
| :-------------------------------------- | :---- | :------------------------------------------------------------------------------------------------------------------------------------ |
| Format, lint, typecheck, unit, Windows  | CI    | Pass on `5abb56d`                                                                                                                     |
| Browser tests and screenshots           | CI    | Pass on `5abb56d`; no reference changed                                                                                               |
| Emulator, test and release-shaped build | CI    | Pass on `5abb56d`: a move a second before a forced stop, Back, the share sheet and an app that Android ended (TC-P14S04-AND-01 to 04) |
| Phone (CHK-P14-04)                      | Owner | **Not run yet.** It does not hold this merge; the owner has the test build with Sprints 2 to 4 since 2026-12-22                       |
