# Test Cases Catalog — Phase 14 · Sprint 04: Behaving Like an Android App

**Sprint:** `P14-S04`  
**Owner:** SDET Architect  
**Reference:** [P14-S04-behaving-like-an-android-app.md](../../planning/sprints/P14-S04-behaving-like-an-android-app.md)

---

## 1. Test Cases Matrix

| Test ID              | Tier     | Scenario & Expected Outcome                                                                                                                                                                                                                                        |
| :------------------- | :------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **TC-P14S04-01**     | Tier 3   | What web storage lost comes back from the file, the next save is newer than both, and a removed entry stays removed.                                                                                                                                               |
| **TC-P14S04-02**     | Tier 3   | Web storage wins when the file is older, missing, damaged or cannot be read; a phone that does not answer delays the start by three seconds at most per file.                                                                                                      |
| **TC-P14S04-03**     | Tier 3   | One write at a time, only the newest text waits, a failed write does not stop the next, and clearing clears the files.                                                                                                                                             |
| **TC-P14S04-04**     | Tier 4   | Leaving stops a running clock; on return it and the board wait for a tap; Undo then takes back one move; a new game does not wait; time that ran out just before leaving ends the game; the screen stays on only while a clock runs.                               |
| **TC-P14S04-05**     | Tier 4   | Leaving stops the computer's search and returning starts it again, with a clock only after the tap; Computer vs Computer waits for Resume; a running analysis stops and the app says so on return; the engine's worker ends after a minute away and not before.    |
| **TC-P14S04-06**     | Tier 4   | Back closes a promotion, only the front one of two dialogs, trying moves, a side line, the review, and then leaves the app; it asks before it ends a drill; it leaves the question about a saved game open; it scrolls back to the board only in the phone layout. |
| **TC-P14S04-07**     | Tier 4   | Every move is in the file at once, a clock's ticks are not, a game that web storage lost is offered at start, and a finished game is in the library's file and not offered.                                                                                        |
| **TC-P14S04-08**     | Tier 4   | An export opens the share sheet, and only a failed one says something, in the library too.                                                                                                                                                                         |
| **TC-P14S04-09**     | Tier 4   | A refused paste points to the text box; copying goes through the phone; a phone's file picker offers every file.                                                                                                                                                   |
| **TC-P14S04-10**     | Tier 4   | A round of the coordinate trainer waits while the app is away.                                                                                                                                                                                                     |
| **TC-P14S04-11**     | Tier 6   | Other apps can read exported files and no others; the plugins are the planned ones at exact versions.                                                                                                                                                              |
| **TC-P14S04-12**     | Tier 3   | The Capacitor side: one share at a time, a closed sheet is not a failure, a refused clipboard is reported, and the three events.                                                                                                                                   |
| **TC-P14S04-AND-01** | Emulator | A move is offered again after the app is force-stopped a second later.                                                                                                                                                                                             |
| **TC-P14S04-AND-02** | Emulator | Back closes Settings; at the board it leaves the app, which keeps running.                                                                                                                                                                                         |
| **TC-P14S04-AND-03** | Emulator | Sharing a game opens Android's share sheet; in the test app, with a file that is not empty.                                                                                                                                                                        |
| **TC-P14S04-AND-04** | Emulator | A game is offered again after Android ended the app in the background.                                                                                                                                                                                             |

Both packages run the emulator tests. **TC-P14S01-05** still reads the finished APK for permissions.

## 2. Owner's Phone Check (CHK-P14-04)

In the [Android packaging guide](../release/android_packaging_guide.md#3-trying-it-on-a-phone-chk-p14-01). **Not run yet.**
