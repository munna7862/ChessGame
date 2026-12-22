# Phase 14 · Sprint 05: Mobile Quality Gate

**Status:** Approved by the owner on 2026-12-22 with [Phase 14](../phases/14-phase-android-app.md).

## Sprint Objective

Every pull request shows that the phone app works in every window a phone can give it, with large text, with a screen reader, and on the oldest and newest Android it claims to support. The Windows app's look does not change.

## Current State (verified on Sprint 4's branch)

- The phone tests run in Playwright's desktop project with touch switched on, at one pixel per dot.
- The emulator job uses Android 15 only. The app claims to run from WebView 91 on, and nothing has run there. The source uses `Array.prototype.at`, which came with Chromium 92, among others in the handler of the Back button.
- Half of a split screen gives the board about 150 px of 400.
- With Android's text at 130%, words stick out of buttons in the More menu, and About scrolls sideways.
- Screen readers hear the player's own move, but not the computer's. Many names mention keys ("Previous (Left arrow)", "Promote to Queen (Q)"), and About and the PGN export call the phone app a desktop one.
- The 30-minute check of the phase plan has no way to be measured on the owner's phone.

## Scope

1. **A `phone` Playwright project:** a Pixel's pixel density, touch and Chromium's mobile mode, for every `phone-*.spec.ts`. The Windows project no longer runs them.
2. **Windows of every size:** a layout for half of a split screen; turning, folding and splitting keep the game, the chosen piece and the touch on its square.
3. **Text at 130%** fits on the play screen, in the menu and in every dialog.
4. **Screen readers:** the computer's move is spoken, on Windows too; castling and promotion are spoken by name; on a phone no name speaks of keys, clicking or a desktop.
5. **The emulator plays more, on three versions:** Android 16, Android 13 with its WebView 109, and Android 8, whose old WebView must lead to the page that says what to update.
6. **The oldest WebView becomes 109** (January 2023), the oldest that plays the whole emulator test. TypeScript's ES2022 library lets nothing newer than that pass.
7. **The long test:** the test app's measuring page analyses for 30 minutes and notes speed, battery, heat and free memory every minute. A run that Android ended says so afterwards. The plugin that reads the battery is in the test app only.

## Out of Scope

- A tablet layout, and larger controls in the wide layout of an unfolded phone on its side
- Running TalkBack itself: the emulator's image does not have it. The tests check what TalkBack is given, and the emulator test finds everything through that same tree

## Expected Files

- New: `src/hooks/useOnPhone.ts`, `src/features/board/moveAnnouncement.ts`, `src/features/phoneTest/longTest.ts`, `src/platform/phoneCondition.ts`, `android/app/src/{debug,release}/.../TestPlugins.java`, `PhoneConditionPlugin.java` (debug), `tests/e2e/phone-quality.spec.ts`, `tests/e2e/helpers/phoneDialogs.ts`
- Changed: `App.tsx`, `App.phone.css`, `App.phone-dialogs.css`, the dialogs whose words change, `playwright.config.ts`, `capacitor.config.ts`, `webview-update.html`, `android.yml`, `phone.mjs`, `smoke.mjs`

## Acceptance Criteria

**Merge gate:**

- [ ] The phone project passes on every pull request, with the board, both players and the buttons in sight at 412×400, 422×390 and 360×330.
- [ ] On an emulator a game goes on, and a touch lands on its square, after turning, unfolding, splitting and enlarging the text.
- [ ] The whole flow passes on Android 16 and on Android 13, and Android 8 shows the page about the WebView.
- [ ] No control on a phone is without a name, and none names a key.
- [ ] No Windows reference screenshot changes; the release-shaped APK holds neither the measuring page nor its plugin.
- [ ] Independent review done, findings fixed, all gates green.

**Phone gate (CHK-P14-05, owner, before v1.5.0):** the long test finishes on the owner's phone with the app never ended by Android, and its text is recorded.

## Effort

2 to 3 hours for us, 30 minutes of the owner's phone, unattended.
