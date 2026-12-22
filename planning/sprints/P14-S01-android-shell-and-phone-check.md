# Phase 14 · Sprint 01: Android Shell and Real Phone Check

**Status:** Approved by the owner on 2026-12-22 with [Phase 14](../phases/14-phase-android-app.md).

## Sprint Objective

Put today's ChessForge in an Android app, get it onto the owner's phone, and find out whether the engine, storage and sound work there, before any time goes into a phone design.

## Origin

First sprint of Phase 14, asked for by the owner on 2026-12-22. It comes first because it can change the route: everything measured so far was in a desktop browser at phone sizes, not on a phone.

## Dependencies

- `v1.4.0` is tagged and published (done on 2026-12-22).
- The owner's yes to Phase 14 (given), which authorizes the files named in its "Rules This Phase Changes".
- For the phone gate only: a phone with Android 8 or newer and System WebView 91 or newer.

## Current State (verified on `main` at `5704c95`)

- **No shell calls:** nothing in `src/` imports `@tauri-apps/api`, so the web build already runs without Tauri.
- **The engine's worker:** `new Worker("/vendor/stockfish/stockfish-19-lite-single.js")` (`StockfishWorkerBridge.ts:55`). In a browser it loads the `.wasm` with `instantiateStreaming` and has no second way, so the app's local server must answer with `application/wasm`. Capacitor's does.
- **Content security policy:** a `<meta>` tag in `index.html` and `tauri.conf.json`: scripts from `'self'` plus `'wasm-unsafe-eval'`. Capacitor adds its own script to the page, so this must be checked.
- **The header** needs 616 px and does not wrap (`Header.css`), so on a phone Settings and About are off the screen. The phone check needs them.
- **Node.js:** CI runs Node 22. Capacitor 9's command-line tool needs Node 24. The README allows 20 or 24.

## Scope

1. **ADR-006** and the rule changes listed in the phase plan.
2. **Capacitor 9 project:** `capacitor.config.ts` (`webDir: "dist"`, the app id from decision 3, the dark page colour as background) and the generated `android/` folder. Versions pinned exactly, as `.npmrc` asks.
3. **Version from one place:** `versionName` is read from `package.json`; `versionCode` is `major × 10000 + minor × 100 + patch`, as in Power. `scripts/android/check_apk.sh` checks both on the built APK.
4. **App icon and splash** from `app-icon.svg`.
5. **`src/platform/`:** `isPhoneApp()` and nothing else yet, with a test that no other folder imports `@capacitor/*`. The `app`, `filesystem` and `share` plugins wait for Sprint 4.
6. **The header wraps** up to 640 px (it needs 616 in one row, and the smallest Windows window is 800), so every button can be reached. The real phone header is Sprint 2's.
7. **CI:** `.github/workflows/android.yml` on pull requests: Node 24, Java 21, the web build, `cap sync android`, then two APKs kept as artifacts for 30 days. Actions pinned to commit SHAs. No secrets.
   - **Test app** (`assembleDebug`): app id with `.debug`, named "ChessForge Test", signed with the fixed test key, built from the web build's test mode (scope 8).
   - **Release shape** (`assembleRelease`): shrunk by R8 as a real release is, from the normal web build, without the `INTERNET` permission, signed with the test key and never handed out.
8. **A measuring page in the test app only,** opened by five taps on the version number: runs the three fixed positions below and shows depth, time, positions per second and the WebView version, with a Copy button. It is compiled in only by `vite build --mode phone-test`; CI checks that the normal build does not contain it.
9. **Emulator smoke test in CI,** on both APKs, with the network off: the board appears, a move against the computer gets a reply, the app is closed and reopened, and the game is offered again.
10. **WebView 91 or newer** (`minWebViewVersion`), with a page that says what to update. **Backup off** (`allowBackup="false"`).
11. **The phone check** (CHK-P14-01) with a one-page script for the owner.

## Out of Scope

- Any phone layout beyond the wrapping header.
- Back button, pausing and sharing (Sprint 4). They are checked and noted here, not fixed.
- A signed build and any store account.

## Go or No-Go

Recorded on the owner's phone, and compared with the server figures from 2026-12-22:

| Position                                                           | Server: depth 14 | Server: positions per second |
| :----------------------------------------------------------------- | :--------------- | :--------------------------- |
| Starting position                                                  | 159 ms           | 0.64 million                 |
| `r2q1rk1/pp2bppp/2n1bn2/3p4/3N4/2N1B3/PPP1BPPP/R2Q1RK1 w - - 0 11` | 209 ms           | 0.63 million                 |
| `8/5pk1/6p1/1p2P3/1P3P2/6K1/8/3r1B2 w - - 0 40`                    | 37 ms            | 1.15 million                 |

- **Go:** the engine starts offline, reaches at least 100,000 positions a second in the first position, and a 15-minute game with the evaluation bar on neither stutters nor is ended by Android.
- **Go, with a change:** 30,000 to 100,000 positions a second, or a game that stutters. The phone gets the evaluation bar off by default and one engine line.
- **No-go for this engine build:** worse than that. The owner chooses between a native engine sprint and stopping.
- **No-go for Capacitor:** its bridge, local server or a plugin fails and one working session does not solve it. Then the same check is run with Tauri's Android build. A fault in the WebView itself would be the same there.

**Decided on 2026-12-22: go.** 106,786 positions a second in the first position on the owner's phone, and a smooth game with the evaluation bar on. How long the game lasted was not reported. Figures: [catalog](../../docs/testing/test_cases_catalog_P14_S01.md#2-owners-phone-check-chk-p14-01).

**Memory** is recorded in CI from the emulator with `dumpsys meminfo`, as the sum of the app's process and its WebView renderer, with 600 MB as the point to look for a cause. Developer options on a phone show averages over hours, so the owner is not asked for a figure. The hash is already 16 MB, so making it smaller would save almost nothing.

The limits are a judgement from the app's time limits, not a standard. The plan's review may change them before the build, not after the measurement.

## Expected Files

- New: `capacitor.config.ts`, `android/`, `src/platform/`, `.github/workflows/android.yml`, `docs/adr/ADR-006-capacitor-for-android.md`, `docs/release/android_packaging_guide.md`
- Changed: `package.json`, `package-lock.json`, `Header.css`, `AGENTS.md` and `.agents/AGENTS.md`, `docs/product-requirements.md`, `docs/architecture.md`, `docs/security-model.md`, `docs/testing-strategy.md`, `vite.config.ts`, `.gitignore` and `.prettierignore` (Android build output), `eslint.config.js` (ignore `android/`)
- `docs/testing/test_cases_catalog_P14_S01.md`, `task.md`, PR record

## Acceptance Criteria

**Merge gate** (CI and review):

- [ ] CI builds both APKs on the pull request from the same source and commit as the Windows app.
- [ ] On an emulator with no network, both APKs show the board, answer a move, and offer the game again after being closed and reopened.
- [ ] A second test build installs over the first and keeps its data.
- [ ] The release-shaped APK has no permission except the app-private one that AndroidX adds, no `INTERNET`, and no backup.
- [ ] The measuring page is in the test app and not in the normal web build.
- [ ] At 360×640 the page is 360 px wide and every header button can be tapped.
- [ ] The Windows reference screenshots are unchanged and the Windows build passes.
- [ ] No `@capacitor/*` import outside `src/platform/`.
- [ ] An independent review is done and its findings are fixed.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, screenshot tests, build, Windows Tauri compilation, Android build.

**Phone gate** (CHK-P14-01, the owner's; before v1.5.0 is released):

- [ ] The test app installs and opens on the owner's phone, and in flight mode plays a full game against a level and ten moves against an Elo.
- [x] The engine's speed is recorded in the catalog, and the go or no-go is written down with its reason.
- [ ] A game in progress is still there after the app is closed and opened again.
- [ ] Moves, captures and checks make their sounds.

## Effort

About 2 to 3 hours for us and 30 minutes for the owner: download the test app, allow the install, follow the script and paste back the measurements. GitHub hands artifacts over as a zip and only to someone signed in.
