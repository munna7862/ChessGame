# ADR-006: Capacitor for the Android App, Tauri for Windows

**Status:** Accepted  
**Date:** 2026-12-22  
**Author:** Dev Architect & Senior SDE  
**Deciders:** The owner (approved the [Phase 14 plan](../../planning/phases/14-phase-android-app.md)), Dev Architect, Security Officer

---

## 1. Context & Problem Statement

[ADR-002](ADR-002-tauri-v2-react-desktop-stack.md) chose Tauri v2 for a Windows app. Phase 14 puts the same game on Android phones. The React build calls no Tauri function today: `@tauri-apps/api` is a dependency, but nothing in `src/` imports it. So the choice for Android is which shell carries that build with the least native code of our own.

## 2. Decision

1. **Android uses Capacitor 9** around the same Vite build. Windows stays on Tauri v2.
2. **One door:** only `src/platform/` imports `@capacitor/*`. A test checks it. The rest of the code does not know which shell is running.
3. **One version:** `versionName` is `package.json`'s; `versionCode` is major × 10000 + minor × 100 + patch.
4. **No permission,** `INTERNET` included, and no backup.
5. **WebView 109 or newer** (January 2023; 91 until Sprint 5). Stockfish 19 Lite needs 91 for WebAssembly SIMD, but 109 is the oldest that an emulator test can read and play whole. An older one shows a page that says what to update; Android 8 gets versions far newer from the Play Store.
6. **CI builds the packages,** so nobody has to install the Android SDK to change the game. Versions of Capacitor are pinned exactly.
7. **CI's builds are signed with a public key in the repository** (`android/app/chessforge-test.keystore`). The test app has its own app id, `.debug`; the release-shaped build has the real one, is only for CI's checks and is kept for one day. Without a fixed key each CI build would be signed differently and could not install over the last one, which would also delete the tester's games. The release key is a different one and never enters the repository.

## 3. Considered Alternatives & Rejected Rationale

- **Tauri v2 on Android:** one shell for both platforms, but with no Tauri calls in `src/` that shares nothing, and it needs the NDK and four Rust targets. Pausing and file sharing need community plugins. It stays the fallback if Capacitor's own bridge, local server or a plugin fails.
- **A website that installs (PWA):** cheapest, but publishes the game as a website, which the product requirements exclude.
- **A native app:** months of work to rebuild what exists.

Both shells use Android's System WebView, so a WebAssembly or speed problem would be the same in Tauri. The Phase 14 plan has the full comparison.

## 4. Consequences & Trade-offs

- **Positive:** the same code, tests and version for both platforms; official plugins for the back button, pausing, the clipboard and sharing; changing the shell later touches `src/platform/` and `android/` only.
- **Negative:** two shells to keep up to date; Capacitor's command-line tool needs Node.js 24 while `ci.yml` stays on 22; the phone's WebView version is outside our control.
- **Own native code:** one small plugin for saves and the screen (Sprint 4), because the official one needs two calls for a safe save.
- **Measured on 2026-12-22** on the owner's phone (Android 13, WebView 159): 106,786 positions a second in the first position, which is a go under the plan's rule. The decision stands.
