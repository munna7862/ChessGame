# Test Cases Catalog — Phase 14 · Sprint 01: Android Shell and Real Phone Check

**Sprint:** `P14-S01` (proposed)  
**Owner:** SDET Architect  
**Reference:** [P14-S01-android-shell-and-phone-check.md](../../planning/sprints/P14-S01-android-shell-and-phone-check.md)

---

## 1. Test Cases Matrix

| Test ID              | Tier               | Scenario & Expected Outcome                                                                                                                                                          |
| :------------------- | :----------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **TC-P14S01-01**     | Tier 1             | Version: `versionCode` computed from `package.json` is 10500 for `1.5.0`, 10503 for `1.5.3` and grows with every later version; the Android project holds no version of its own.     |
| **TC-P14S01-02**     | Tier 3             | Boundary: no file in `src/` outside `src/platform/` imports `@capacitor/*`, and nothing in `src/domain/` imports `src/platform/`.                                                    |
| **TC-P14S01-03**     | Tier 3             | `isPhoneApp()` is false in the browser and in Tauri, and true when Capacitor reports a native platform.                                                                              |
| **TC-P14S01-04**     | Tier 3             | The measuring page exists only in debug builds: a production Windows build does not contain it, and five taps on the version do nothing there.                                       |
| **TC-P14S01-05**     | Tier 6             | Security: the merged Android manifest lists no permission beyond `INTERNET`; the content security policy is the same text in `index.html` and `tauri.conf.json`, with no new source. |
| **TC-P14S01-06**     | Tier 6             | `android.yml` has read-only permissions, uses no secret, and pins every action to a commit SHA.                                                                                      |
| **TC-P14S01-E2E-01** | Tier 5             | At 360×640, 360×800 and 412×915 the page is as wide as the window, and Shortcuts, Settings and About are inside it and open their dialogs.                                           |
| **TC-P14S01-E2E-02** | Tier 5             | At 1200×800 and 800×600 the header is one row, as today.                                                                                                                             |
| **TC-P14S01-VIS**    | Tier 5 (container) | Every Windows reference screenshot matches without being retaken.                                                                                                                    |

## 2. Owner's Phone Check (CHK-P14-01)

Written down with the phone's model and Android version. Everything after step 1 is done in flight mode.

| Step | Do                                                            | Expect                                                                     |
| :--- | :------------------------------------------------------------ | :------------------------------------------------------------------------- |
| 1    | Install the APK from the pull request and open it             | The board appears; note the seconds from tap to board                      |
| 2    | Play a game against Level 3 to its end                        | Every reply comes; sounds play                                             |
| 3    | Play ten moves against Elo 1600 with the evaluation bar on    | Replies come; the board stays smooth while the engine thinks               |
| 4    | Tap the version five times, run the measurement, press Copy   | Three positions with depth, time and speed; paste them on the pull request |
| 5    | During step 3, read the app's memory in Developer options     | Note the number                                                            |
| 6    | Make a move, close the app from the recent apps list, open it | The game is offered again with that move                                   |
| 7    | Press Back inside Settings; export a PGN; paste into Import   | Note what happens. Failures are expected here and go to Sprint 4           |

## 3. Results

Filled in when the sprint is built. No figure is entered before it is measured on a phone.

## 4. Notes

- No skips, no real-time sleeps, no weakened assertions.
- An emulator has no useful speed figure, so steps 3 to 5 are only done on a phone.
