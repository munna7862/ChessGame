# Phase 14 · Sprint 04: Behaving Like an Android App

**Status:** Approved by the owner on 2026-12-22 with [Phase 14](../phases/14-phase-android-app.md).

## Sprint Objective

The app does what a phone's owner expects: Back goes back, leaving it costs neither time nor moves, and a game can be sent to another app. The Windows app does not change.

## Current State (verified on Sprint 3's branch)

- Back leaves the app from everywhere, also from an open dialog.
- The clock, the engine and the coordinate trainer go on while another app is in front.
- Games are in web storage, which Chromium writes to disk seconds later. Android can end an app in the background at any time.
- Exports use a browser download, which the WebView ignores while the app says "PGN exported".
- Android may know no type for `.pgn`; its file picker then greys such files out.

## Scope

1. **Back:** promotion, then the dialog in front (as Escape does; with a saved game to resume the app goes to the background instead, so the game is not lost), then the board when the list below is shown, a hint, trying moves, a side line, review, and a puzzle or drill, which asks first. At the board it puts the app in the background without ending it.
2. **Leaving the app,** also for the share sheet and the file picker: the computer's search, the evaluation and a running analysis stop, the game is saved, and after a minute the engine's worker ends. A running clock stops and **waits for a tap** on return. Computer vs Computer waits for Resume. A round of the coordinate trainer waits for Continue. Without a clock, the computer goes on by itself.
3. **Saving:** the game with the settings, and the library, are also written to a file at once. Each write has a number, and at start the copy with the higher one wins. The clock's balance is saved with every move, every ten seconds and on leaving.
4. **Exports** open the share sheet. In every version the app no longer says that a file was saved when it only started a download that failed.
5. **Clipboard** through the phone. A refused paste points to the text box.
6. **Any file can be chosen** for an import on a phone.
7. **The screen stays on** while a clock runs.

## Changed from the Phase Plan

The plan named four official plugins. The `filesystem` plugin is left out: a small plugin of our own, `ChessForgePhonePlugin.java`, writes a save in one step instead of two, so there is less to lose when Android ends the app, and it can reach two private folders only. It also keeps the screen on, which no official plugin does.

## Out of Scope

- Opening a `.pgn` file from another app
- Names that a screen reader hears, and larger system text (Sprint 5)

## Expected Files

- New: `ChessForgePhonePlugin.java`, `file_paths.xml`, `src/platform/{capacitorPhone,safeStorage,startOnPhone}.ts`, `src/domain/persistence/deviceFiles.ts`, `src/features/phone/usePhoneEvents.ts`, `ClockWaitNotice`, `src/test/phoneApp.test.tsx`, `src/platform/__tests__/safeStorage.test.ts`
- Changed: `main.tsx`, `App.tsx`, `useGameRecovery.ts`, `useCoordinateTrainer.ts`, the two file services and their dialogs, the engine service (`release`), the manifest, `smoke.mjs`, `package.json` (`@capacitor/app`, `clipboard`, `share`)

## Acceptance Criteria

**Merge gate:**

- [ ] On an emulator a move is still there after the app was force-stopped a second after it, and after Android ended the app in the background.
- [ ] On an emulator Back closes a dialog and then leaves the app running in the background, and an export opens the share sheet.
- [ ] With a clock, no time passes while the app is away, and none before the tap.
- [ ] The computer's interrupted move starts again.
- [ ] The APKs still ask for no permission.
- [ ] Every existing test passes; the Windows build does not contain the phone's code in its main file.
- [ ] Independent review done, findings fixed, all gates green.

**Phone gate (owner, before v1.5.0):** the owner takes a call or switches apps during a timed game, sends a game to another app, and uses Back for a while.

## Effort

2 to 3 hours for us, 20 minutes for the owner.
