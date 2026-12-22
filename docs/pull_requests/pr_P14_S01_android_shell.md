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

Filled in below as reviews come in.

## Verification

| Gate                          | Where | Result  |
| :---------------------------- | :---- | :------ |
| Format, lint, typecheck, unit | Local | Pending |
| E2E, screenshots, Windows     | CI    | Pending |
| Android build and emulator    | CI    | Pending |

**Phone check (CHK-P14-01): not run yet.** It is the owner's, and it does not hold this merge.
