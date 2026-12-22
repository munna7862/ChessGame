# Test Cases Catalog — Phase 14 · Sprint 01: Android Shell and Real Phone Check

**Sprint:** `P14-S01`  
**Owner:** SDET Architect  
**Reference:** [P14-S01-android-shell-and-phone-check.md](../../planning/sprints/P14-S01-android-shell-and-phone-check.md)

---

## 1. Test Cases Matrix

| Test ID              | Tier               | Scenario & Expected Outcome                                                                                                                                                                                                                                    |
| :------------------- | :----------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **TC-P14S01-01**     | Built APK          | Version: the built APK's `versionName` equals `package.json`, and its `versionCode` is major × 10000 + minor × 100 + patch (10400 for `1.4.0`); the Android project holds no version of its own.                                                               |
| **TC-P14S01-02**     | Tier 3             | Boundary: no file in `src/` outside `src/platform/` imports `@capacitor/*`, and nothing in `src/domain/` imports `src/platform/`.                                                                                                                              |
| **TC-P14S01-03**     | Tier 3             | `isPhoneApp()` is false in the browser and in Tauri, and true when Capacitor reports a native platform.                                                                                                                                                        |
| **TC-P14S01-04**     | Tier 3             | The measuring page is reachable by five taps on the version in the test mode only; in the normal mode five taps do nothing, and CI finds no trace of the page in `dist`.                                                                                       |
| **TC-P14S01-05**     | Tier 6             | Security, on the built release-shaped APK: no permission except the app-private `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` that AndroidX adds, backup off, not debuggable; the content security policy is the same text in `index.html` and `tauri.conf.json`. |
| **TC-P14S01-06**     | Tier 6             | `android.yml` has read-only permissions, uses no secret, and pins every action to a commit SHA.                                                                                                                                                                |
| **TC-P14S01-07**     | Tier 3             | The measurement runs the three fixed positions to depth 14 on its own engine, reports depth, time and positions a second, fails with a message when the engine does not start, and always ends its worker; Copy puts the report on the clipboard.              |
| **TC-P14S01-08**     | Tier 6             | The Android project's app id, `.debug` suffix and WebView floor are as decided, the page for an old WebView exists, and `build.gradle` holds no version number.                                                                                                |
| **TC-SEC-SIGN-05**   | Tier 6             | The repository holds no key file except the public test key, and only while it is that exact file (SHA-256).                                                                                                                                                   |
| **TC-P14S01-AND-01** | Emulator           | Both APKs, network off: the app opens to the board, a move against the computer is answered.                                                                                                                                                                   |
| **TC-P14S01-AND-02** | Emulator           | The app is closed and reopened: the unfinished game is offered.                                                                                                                                                                                                |
| **TC-P14S01-AND-03** | Emulator           | Installing the test app again over itself succeeds and the game is still offered.                                                                                                                                                                              |
| **TC-P14S01-AND-04** | Emulator           | Memory of the app and its WebView renderer after an engine reply is printed; over 600 MB is reported as a warning.                                                                                                                                             |
| **TC-P14S01-E2E-01** | Tier 5             | At 360×640, 360×800 and 412×915 the page is as wide as the window, and Shortcuts, Settings and About are inside it and open their dialogs.                                                                                                                     |
| **TC-P14S01-E2E-02** | Tier 5             | At 1200×800 and 800×600 the header is one row, as today.                                                                                                                                                                                                       |
| **TC-P14S01-VIS**    | Tier 5 (container) | Every Windows reference screenshot matches without being retaken.                                                                                                                                                                                              |

## 2. Owner's Phone Check (CHK-P14-01)

The script for the owner is in the [Android packaging guide](../release/android_packaging_guide.md#3-trying-it-on-a-phone-chk-p14-01). Written down here, with the phone's model and Android version:

| Step | What is recorded                                                                | Passes when                                                                         |
| :--- | :------------------------------------------------------------------------------ | :---------------------------------------------------------------------------------- |
| 1    | The test app installs and opens in flight mode                                  | The board appears                                                                   |
| 2    | The measurement: three positions with depth, time and speed                     | See the plan's go or no-go                                                          |
| 3    | About 15 minutes against Level 3 with the evaluation bar on, with sound         | Every reply comes, no stutter, the app stays open; moves, captures and checks sound |
| 4    | Ten moves against Elo 1600 with the evaluation bar on                           | Replies come and the board stays smooth                                             |
| 5    | A move, ten seconds, the app closed from the recent apps list, and opened again | The game is offered with that move                                                  |
| 6    | Back inside Settings; Export PGN                                                | Only noted: Back leaves the app and nothing is saved, until Sprint 4                |

## 3. Results

**CHK-P14-01: go** (2026-12-22). The owner ran the test app on a phone and sent this measurement:

| Phone    | Android | WebView        | Position   | Depth 14 in | Positions a second |
| :------- | :------ | :------------- | :--------- | :---------- | :----------------- |
| M2101K6I | 13      | 159.0.8154.107 | Start      | 898 ms      | 106,786            |
|          |         |                | Middlegame | 1,488 ms    | 96,219             |
|          |         |                | Endgame    | 261 ms      | 149,276            |

The start position is above the plan's 100,000, by a small margin, and the owner reported the game smooth with the evaluation bar on. So the engine and the evaluation bar's default stay. In a middlegame the bar's 700 ms end before depth 14, so it shows a somewhat shallower evaluation than on Windows.

The owner's one complaint was that the screen moved up and down as the turns changed (cause and fix: Sprint 2). **Not reported, so not known:** how long the owner played, heat, battery, sound, and the game after closing and opening the app. The emulator's results are in the PR record.

## 4. Notes

- No skips and no weakened assertions. No sleeps in the Vitest and Playwright suites; the emulator script polls, and waits a fixed 12 seconds once for Chromium to write `localStorage` to disk (its delay is about 5).
- An emulator has no useful speed figure, so the measurement counts only on a phone.
