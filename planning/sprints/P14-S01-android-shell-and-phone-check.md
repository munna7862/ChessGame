# Phase 14 · Sprint 01: Android Shell and Real Phone Check

**Status:** Proposed. Waits for the owner's yes to [Phase 14](../phases/14-phase-android-app.md).

## Sprint Objective

Put today's ChessForge in an Android app, get it onto the owner's phone, and find out whether the engine, storage and sound work there, before any time goes into a phone design.

## Origin

First sprint of Phase 14, asked for by the owner on 2026-12-22. It comes first because it can change the route: everything measured so far was in a desktop browser at phone sizes, not on a phone.

## Dependencies

- `v1.4.0` is tagged and published.
- The owner's yes to Phase 14, which authorizes the files named in its "Rules This Phase Changes".
- An Android phone with Android 8 or newer, for the check at the end.

## Current State (verified on `main` at `5704c95`)

- **No shell calls:** nothing in `src/` imports `@tauri-apps/api`, so the web build already runs without Tauri.
- **The engine's worker:** `new Worker("/vendor/stockfish/stockfish-19-lite-single.js")` (`StockfishWorkerBridge.ts:55`). In a browser it loads the `.wasm` with `instantiateStreaming` and has no second way, so the app's local server must answer with `application/wasm`. Capacitor's does.
- **Content security policy:** a `<meta>` tag in `index.html` and `tauri.conf.json`: scripts from `'self'` plus `'wasm-unsafe-eval'`. Capacitor adds its own script to the page, so this must be checked.
- **The header** needs 616 px and does not wrap (`Header.css`), so on a phone Settings and About are off the screen. The phone check needs them.
- **Node.js:** CI runs Node 22. Capacitor 9's command-line tool needs Node 24. The README allows 20 or 24.

## Scope

1. **ADR-006** and the rule changes listed in the phase plan.
2. **Capacitor 9 project:** `capacitor.config.ts` (`webDir: "dist"`, the app id from decision 3, the dark page colour as background) and the generated `android/` folder. Versions pinned exactly, as `.npmrc` asks.
3. **Version from one place:** `versionName` is read from `package.json`; `versionCode` is `major × 10000 + minor × 100 + patch`, as in Power. `releaseVersioning.test.ts` checks it.
4. **App icon and splash** from `app-icon.svg`.
5. **`src/platform/`:** `isPhoneApp()` and nothing else yet, with a test that no other folder imports `@capacitor/*`.
6. **The header wraps** below 600 px, so every button can be reached. The real phone header is Sprint 2's.
7. **CI:** `.github/workflows/android.yml` on pull requests: Node 24, Java from the runner, `npm run build`, `cap sync android`, `gradlew assembleDebug`, and the APK kept as an artifact for 7 days. Actions pinned to commit SHAs. No secrets.
8. **A hidden measuring page** in debug builds only, opened by five taps on the version number: runs the three fixed positions below and shows depth, time and positions per second, with a Copy button.
9. **The phone check** (CHK-P14-01) with a one-page script for the owner.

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

- **Go:** the engine starts offline, reaches at least 100,000 positions a second in the first position, and the app's memory stays under 400 MB in Android's own figure during a game with the evaluation bar on.
- **Go, with a change:** 30,000 to 100,000 positions a second, or 400 to 600 MB. Sprint 4 gets a smaller engine hash and a phone default without the evaluation bar.
- **No-go for this engine build:** worse than that. The owner chooses between a native engine sprint and stopping.
- **No-go for Capacitor:** the worker, WebAssembly or storage does not work and one working session does not solve it. Then the same check is run with Tauri's Android build.

The limits are a judgement from the app's time limits, not a standard. The plan's review may change them before the build, not after the measurement.

## Expected Files

- New: `capacitor.config.ts`, `android/`, `src/platform/`, `.github/workflows/android.yml`, `docs/adr/ADR-006-capacitor-for-android.md`, `docs/release/android_packaging_guide.md`
- Changed: `package.json`, `package-lock.json`, `Header.css`, `releaseVersioning.test.ts`, `AGENTS.md`, `docs/product-requirements.md`, `docs/security-model.md`, `.gitignore` and `.prettierignore` (Android build output), `eslint.config.js` (ignore `android/`)
- `docs/testing/test_cases_catalog_P14_S01.md`, `task.md`, PR record

## Acceptance Criteria

- [ ] CI builds a debug APK on the pull request from the same `dist` that the Windows app uses.
- [ ] The APK installs and opens on the owner's phone, and in flight mode plays a full game against a level and one against an Elo.
- [ ] The engine's speed and the app's memory are recorded in the catalog, and the go or no-go is written down with its reason.
- [ ] A game in progress and the settings are still there after the app is closed and opened again.
- [ ] Moves, captures and checks make their sounds.
- [ ] At 360×640 the page is 360 px wide and every header button can be tapped.
- [ ] The Windows reference screenshots are unchanged and the Windows build passes.
- [ ] The debug APK's permission list is recorded; anything beyond `INTERNET` is removed, and whether the release build can drop `INTERNET` is answered.
- [ ] No `@capacitor/*` import outside `src/platform/`.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, screenshot tests, build, Windows Tauri compilation, Android build.

## Effort

About 2 to 3 hours for us and 30 minutes for the owner: download the APK from the pull request, allow the install, follow the script and paste back the measurements.
