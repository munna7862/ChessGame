# Test Cases Catalog — Phase 14 · Sprint 01: Android Shell and Real Phone Check

**Sprint:** `P14-S01`  
**Owner:** SDET Architect  
**Reference:** [P14-S01-android-shell-and-phone-check.md](../../planning/sprints/P14-S01-android-shell-and-phone-check.md)

---

## 1. Test Cases Matrix

| Test ID              | Tier               | Scenario & Expected Outcome                                                                                                                                                                                                                                    |
| :------------------- | :----------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **TC-P14S01-01**     | Tier 1             | Version: the built APK's `versionName` equals `package.json`, and its `versionCode` is major × 10000 + minor × 100 + patch (10400 for `1.4.0`); the Android project holds no version of its own.                                                               |
| **TC-P14S01-02**     | Tier 3             | Boundary: no file in `src/` outside `src/platform/` imports `@capacitor/*`, and nothing in `src/domain/` imports `src/platform/`.                                                                                                                              |
| **TC-P14S01-03**     | Tier 3             | `isPhoneApp()` is false in the browser and in Tauri, and true when Capacitor reports a native platform.                                                                                                                                                        |
| **TC-P14S01-04**     | Tier 3             | The measuring page is reachable by five taps on the version in the test mode only; in the normal mode five taps do nothing, and CI finds no trace of the page in `dist`.                                                                                       |
| **TC-P14S01-05**     | Tier 6             | Security, on the built release-shaped APK: no permission except the app-private `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` that AndroidX adds, backup off, not debuggable; the content security policy is the same text in `index.html` and `tauri.conf.json`. |
| **TC-P14S01-06**     | Tier 6             | `android.yml` has read-only permissions, uses no secret, and pins every action to a commit SHA.                                                                                                                                                                |
| **TC-P14S01-AND-01** | Emulator           | Both APKs, network off: the app opens to the board, a move against the computer is answered.                                                                                                                                                                   |
| **TC-P14S01-AND-02** | Emulator           | The app is closed and reopened: the unfinished game is offered.                                                                                                                                                                                                |
| **TC-P14S01-AND-03** | Emulator           | Installing the test app again over itself succeeds and the game is still offered.                                                                                                                                                                              |
| **TC-P14S01-AND-04** | Emulator           | Memory of the app and its WebView renderer after an engine reply is printed; over 600 MB is reported as a warning.                                                                                                                                             |
| **TC-P14S01-E2E-01** | Tier 5             | At 360×640, 360×800 and 412×915 the page is as wide as the window, and Shortcuts, Settings and About are inside it and open their dialogs.                                                                                                                     |
| **TC-P14S01-E2E-02** | Tier 5             | At 1200×800 and 800×600 the header is one row, as today.                                                                                                                                                                                                       |
| **TC-P14S01-VIS**    | Tier 5 (container) | Every Windows reference screenshot matches without being retaken.                                                                                                                                                                                              |

## 2. Owner's Phone Check (CHK-P14-01)

Written down with the phone's model and Android version. Everything after step 1 is done in flight mode.

| Step | Do                                                                                                          | Expect                                                                                       |
| :--- | :---------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------- |
| 1    | Download the test app (a zip, signed in to GitHub), open the APK inside, allow the install and open the app | The board appears; note the seconds from tap to board                                        |
| 2    | Play a full game against Level 3                                                                            | Every reply comes; sounds play                                                               |
| 3    | Play ten moves against Elo 1600 with the evaluation bar on                                                  | Replies come; the board stays smooth while the engine thinks                                 |
| 4    | Tap the version five times, run the measurement, press Copy                                                 | Three positions with depth, time and speed; paste them on the pull request                   |
| 5    | During step 3, read the app's memory in Developer options                                                   | Note the number                                                                              |
| 6    | Make a move, close the app from the recent apps list, open it                                               | The game is offered again with that move                                                     |
| 7    | Press Back inside Settings; export a PGN; paste into Import                                                 | Note what happens. Back does nothing yet, and the export probably fails: both are Sprint 4's |

## 3. Results

Filled in when the sprint is built. No figure is entered before it is measured on a phone.

## 4. Notes

- No skips, no real-time sleeps, no weakened assertions.
- An emulator has no useful speed figure, so the measurement counts only on a phone.
