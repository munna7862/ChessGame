# Android Packaging Guide

How the Android app is built, checked and tried on a phone. Why it is built this way: [ADR-006](../adr/ADR-006-capacitor-for-android.md).

## 1. The Two Packages

| Package           | Built from                                  | App id                                 | For                                                        |
| :---------------- | :------------------------------------------ | :------------------------------------- | :--------------------------------------------------------- |
| **Test app**      | `npm run build:phone-test`, `assembleDebug` | `io.github.munna7862.chessforge.debug` | Phones. Named "ChessForge Test"; has a measuring page      |
| **Release shape** | `npm run build`, `assembleRelease`          | `io.github.munna7862.chessforge`       | CI only, to check what a release will be. Never handed out |

Both are signed with the public test key. A real release is built in Sprint 6 with the owner's key.

## 2. Building

CI (`.github/workflows/android.yml`) builds and checks both on every pull request, then plays them on emulators from Android 8 to 16 with the network off.

On your own computer you need Node.js 24, Java 21 and the Android SDK (platform 37):

```bash
npm run android:sync                          # web build, then copy it into android/
./android/gradlew -p android assembleDebug    # android\gradlew.bat on Windows
```

The APK is in `android/app/build/outputs/apk/debug/`. For the measuring page, run `npm run build:phone-test`, set `CHESSFORGE_WEB_DIR=dist-phone-test`, then `npx cap sync android` in place of the first line.

With an emulator running, or a phone connected with USB debugging:

```bash
node scripts/android/smoke.mjs <path to the APK> test
```

It turns on airplane mode and leaves it on. On a phone of your own the steps that change the screen's size, its rotation and the text size leave traces too when the test stops half-way: `adb shell wm size reset`, `adb shell wm user-rotation free` and `adb shell settings put system font_scale 1.0` undo them.

## 3. Trying It on a Phone (CHK-P14-01)

About 30 minutes. The phone needs Android 8 or newer.

1. **Get it.** On the phone, signed in to GitHub, open the newest green run of the **Android** workflow, and download **ChessForge-Test** under Artifacts. It is a zip; open it in the Files app and tap `ChessForge-Test.apk`.
2. **Allow it.** Android asks to allow installs from that app, and may warn that it does not know the developer. That is expected for an app that is not from a store.
3. **Turn on flight mode,** then open **ChessForge Test**. The board should appear within a few seconds.
4. **Measure.** Tap **More**, then the version number at the top of the menu five times, then **Run the measurement**, then **Copy**. Paste it in a note.
5. **Turn on the evaluation bar:** More, then Settings, then Gameplay, then the evaluation bar switch.
6. **Play for about 15 minutes** against Level 3 with the sound on, to the end of the game if you can. Every reply should come, and moves, captures and checks should make a sound. Note whether the board stutters, or the app closes by itself.
7. **Play ten moves** against Elo 1600, with the bar still on.
8. **Close it.** Make a move, close the app at once from the recent apps list, and open it again. It should offer the game with that move.
9. **Turn the phone** on its side during a game and back. The board and the buttons should all be on the screen both ways.
10. **Behave like a phone's owner (CHK-P14-04).** Press Back inside Settings: only Settings closes. Press it at the board: the app goes away and is still there when you open it. In a game with a clock, switch to another app for a minute: the clock should not have moved, and it starts when you tap the board. More, then Export PGN, then Share, and send the game to yourself.

11. **Touch (CHK-P14-03).** Rest a finger on a square until a green mark appears, then lift it. Do it again and move to another square before lifting: that draws an arrow. A tap clears both. Promote a pawn if a game gets that far, and open New Game, Settings and Library.

Send back the measurement, the phone's model and Android version, and anything that looked wrong, moved by itself or was hard to hit.

A later test build installs over this one and keeps its games.

## 4. The Long Test (CHK-P14-05)

The phone does this alone. It shows whether 30 minutes of analysis heat the phone, slow the engine down or make Android end the app.

1. Charge the phone above 50%, unplug it, and close other apps.
2. Open **ChessForge Test**, tap **More**, then the version number five times, then **Run the long test**.
3. Leave the phone on a table with the page open. The screen stays on by itself.
4. After 30 minutes tap **Copy** and paste the text on the pull request or to Claude.

If the app closed by itself, open the same page and tap **Show the last long test**: it says how many minutes it reached. That is a result too.
