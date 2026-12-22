# Pull Request: Phase 14 · Sprint 01 — Android Shell and Real Phone Check

**Branch:** `claude/p14-s01-android-shell` → `main`  
**Plan:** [P14-S01](../../planning/sprints/P14-S01-android-shell-and-phone-check.md)  
**Catalog:** [test_cases_catalog_P14_S01.md](../testing/test_cases_catalog_P14_S01.md)  
**Coordination:** Claim 43 on #69

---

## Summary

- **Android app:** Capacitor 9.2.0 around the same Vite build ([ADR-006](../adr/ADR-006-capacitor-for-android.md)). Version from `package.json`, no permission, no backup, WebView 91 or newer with a page for older ones.
- **Two packages in CI** (`android.yml`): the test app, kept 30 days for the owner's phone, and a release-shaped one that is checked and never handed out. Both play a move on an emulator with the network off, and offer the game again after being closed and after an update.
- **`src/platform/`:** the only folder that imports `@capacitor/*`; `isPhoneApp()` and nothing else yet.
- **Header:** wraps up to 640 px, so the page is as wide as the phone and Settings and About can be reached. Above that it is unchanged.
- **Measuring page:** five taps on the version, in the test app only.
- **Rule changes** named in the phase plan: `AGENTS.md` (both copies), product requirements, architecture, security model, testing strategy, README.

## Worth a Look

- **A key file in the repository.** `android/app/chessforge-test.keystore` signs test builds only and is public on purpose, so one test build can install over the last. TC-SEC-SIGN-05 forbade every key file; it now allows this one file by its SHA-256 and still forbids all others.
- **Node.js:** `android.yml` uses Node 24, which Capacitor's tool needs. `ci.yml` stays on 22.

## Review Log

**Independent review (2026-12-22, `b432502`)** by a separate Claude reviewer that did not write the code and was given only the branch and the plan: 1 blocking, 9 non-blocking, 8 suggestions. All are fixed.

- [Reviewer] -> [SDET]: BLOCKING - `uiautomator dump` fails without an exit code, so the emulator test could read the screen before and pass. **Fixed**: the old file is removed first.
- [Reviewer] -> [DO]: NON-BLOCKING - The APK check printed the signature and compared it with nothing. **Fixed**: any key but the test key fails.
- [Reviewer] -> [SDET]: NON-BLOCKING - TC-P14S01-04 looked for the measuring page before it could have loaded, so it could not fail. **Fixed**: it waits for the page; changing the tap count or enabling the page in every mode now fails it.
- [Reviewer] -> [SDE]: NON-BLOCKING - Newer WebViews hide the phone and version in the user agent. **Fixed**: the page asks for them (`userAgentData`), and the script asks the owner for the Android version.
- [Reviewer] -> [SDE]: NON-BLOCKING - Android 8 and 9 in light mode could show white navigation icons on a white bar. **Fixed**: dark bars are set whatever the phone's theme. Not seen on such a phone.
- [Reviewer] -> [PO]: NON-BLOCKING - The owner's script did not include the 15-minute game with the evaluation bar that the go or no-go needs, and described Back wrongly. **Fixed**.
- [Reviewer] -> [SEC]: NON-BLOCKING - Device transfer being off was claimed but not checked. **Fixed** in the manifest test and the APK check.
- [Reviewer] -> [SDET]: NON-BLOCKING - A memory figure of 0 MB would have passed. **Fixed**: it is an error.
- [Reviewer] -> [SM]: NON-BLOCKING - The plan named a version test that was not written, and 600 px where the header wraps up to 640. **Fixed** in the plan and catalog: the version is checked on the built APK, and 640 is right because the header needs 616 in one row.
- [Reviewer] -> [SEC]: NON-BLOCKING - The documents said that the public key signs only `.debug` builds; the release-shaped one has the real app id. **Fixed**: the exception and what it means are written down.
- [Reviewer] -> [SDE]: SUGGESTIONS - All taken: closing the page ends the engine, failed copying says so, airplane mode and the saved moves are checked, the APK's WebView floor and its page are checked, the boundary test compares whole folder names, and the CI guide covers this workflow.

## Verification

| Gate                          | Where | Result                                                                                                        |
| :---------------------------- | :---- | :------------------------------------------------------------------------------------------------------------ |
| Format, lint, typecheck, unit | Local | Pass (Node 22)                                                                                                |
| E2E, screenshots, Windows     | CI    | Passed on `b432502`; run again on the final head                                                              |
| Android build and emulator    | CI    | Passed on `b432502` (memory 206 MB in the test app, 189 MB in the release shape); run again on the final head |

**Phone check (CHK-P14-01): not run yet.** It is the owner's, and it does not hold this merge.
