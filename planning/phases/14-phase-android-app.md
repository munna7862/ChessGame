# Phase 14: ChessForge on Android Phones

**Target Version:** `v1.5.0` (Windows and Android from the same code and version number)  
**Prerequisites:** `v1.4.0` tagged and published.  
**Status:** Proposed. Nothing is built until the owner says yes to this plan.

## Objective

Put ChessForge on an Android phone as an installable, offline app that is comfortable to play with one hand, using the same code as the Windows app and without changing how the Windows app looks or works.

## Origin

Asked for by the owner on 2026-12-22: "in parallel, the chess game, where we can plan to work on mobile version". Phase 13's sprints (P13-S01 to S40) are in [planning/sprints](../sprints/). The master plan names a mobile client as a long-term goal (§39) and left it out of the first version (§37).

## Outcome

An APK that anyone with an Android 8 or newer phone can install from the project's GitHub Releases, playing the same games, puzzles, analysis and library as the Windows app, with no network use.

## Recommended Route

**Capacitor 9 around the existing Vite build, Android first.** The Windows app stays on Tauri.

| Route                     | Reuses today's code                                | Engine                                        | Needs on a Windows laptop                                                      | Testing                                                                                | Money                                     | Verdict                                                                                                                          |
| :------------------------ | :------------------------------------------------- | :-------------------------------------------- | :----------------------------------------------------------------------------- | :------------------------------------------------------------------------------------- | :---------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------- |
| **Capacitor 9** (Android) | All of it: same React build in the phone's WebView | The same `.wasm` file, served as a local file | Nothing to install: CI builds the APK. Android Studio only for local debugging | Playwright at phone sizes, Maestro on an emulator (the owner's repos already use both) | Free. Google Play is optional, US$25 once | **Recommended.** Official plugins cover back button, pause, files and sharing, and the owner's Power repo already works this way |
| **Tauri 2 mobile**        | All of it, and one shell for both platforms        | The same                                      | Android Studio, the NDK and four Rust targets, or a slower CI build            | The same, but Tauri's own test docs cover desktop only                                 | The same                                  | **Fallback.** Back button is supported since 2.9; pausing and Android file sharing need community plugins                        |
| **Web app (PWA)**         | All of it, plus a service worker and hosting       | The same                                      | Nothing                                                                        | Playwright                                                                             | Free on GitHub Pages                      | Cheapest way to reach an iPhone later. It means publishing the game as a website, which today's rules exclude                    |
| **Native rewrite**        | Chess rules only at best                           | A native Stockfish build, usually much faster | Android Studio                                                                 | A new test stack                                                                       | Free tools                                | Rejected: months of work to rebuild what exists                                                                                  |

**Why not Tauri again?** The page calls no Tauri function: `@tauri-apps/api` is a dependency, but nothing in `src/` imports it. So Tauri's main advantage, sharing the native code, saves nothing here, while its cost (a Rust cross-build and thinner Android support) is real. If Sprint 1 finds a blocker in Capacitor, the fallback costs one sprint, because nothing in `src/` outside `src/platform/` may know which shell is running.

### Android first, iPhone later

- **Android:** builds on free Linux runners, installs directly from a file, and needs no account to try on the owner's own phone.
- **iPhone:** Apple's tools run only on a Mac (a macOS runner in CI could stand in), and installing on other people's phones needs the Apple Developer Program at US$99 a year. The bundled engine is a second problem: Stockfish is GPL-3.0, and in 2010 the Free Software Foundation held that the App Store's terms conflict with the GPL. GPL chess apps are in the App Store today, Lichess's among them, so it is a risk to weigh and not a certain rejection.
- Capacitor supports iOS from the same project, so choosing it now keeps the iPhone possible.

## What Works on a Phone Today

Measured on 2026-12-22 on `main` at `5704c95`, in Chromium with touch at 360×640, 360×800, 412×915 and 844×390, in this repository's CI (runs 50968292474 and 50970111106; the temporary measuring test is in this branch's history at `2b543f4` and is not kept). **Nothing has run on a real phone yet**; Sprint 1 does that.

| Area                     | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                          | Work                |
| :----------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------ |
| **Page width**           | The header does not wrap, so it needs 616 px. On a 360 px phone the page becomes 616 px wide, and Settings and About are off the screen. With the header wrapping (tried in the second run), the page is exactly as wide as the phone at every size                                                                                                                                                                                              | S01                 |
| **Dialogs**              | With that fix all 11 dialogs opened and fit the width at all four sizes. The close and action buttons are smaller than a finger needs                                                                                                                                                                                                                                                                                                            | S03                 |
| **Page length**          | The board is fully visible in portrait (306 px wide at 360, 350 px at 412), but at 360×640 New Game sits at the very bottom edge, and at every size the utility buttons and the move list (about 1,050 px down) need scrolling. In landscape at 844×390 the board is only 257 px and runs off the bottom                                                                                                                                         | S02                 |
| **Tapping**              | Tap-to-move works. All 23 buttons on the main page are under 44 px, the main ones 32 to 34 px high; Android's guidance is 48                                                                                                                                                                                                                                                                                                                     | S02, S03            |
| **Dragging**             | Dragging a piece by touch works and does not scroll the page                                                                                                                                                                                                                                                                                                                                                                                     | None                |
| **Arrows and marks**     | Drawn with the right mouse button only (`Board.tsx`, `handleGridPointerDown`), so a phone cannot draw them; a long press does nothing                                                                                                                                                                                                                                                                                                            | S03                 |
| **Hover and keys**       | The hint card explains itself on hover or focus, so a tap should open it, but that needs checking. The Shortcuts dialog is no use without a keyboard                                                                                                                                                                                                                                                                                             | S03                 |
| **Engine speed**         | Stockfish 19 Lite, single-threaded, needs no cross-origin isolation, so it can run in a phone's WebView. In Node.js on a server CPU it reached depth 14 in 37 to 209 ms in three positions, at 0.6 to 1.1 million positions a second; the evaluation bar allows 700 ms. A phone several times slower still has room. Every move the computer plays has a time limit, so a slow phone plays Levels 6 to 8 and high Elo a little weaker, not later | Measure in S01      |
| **Engine memory**        | The whole Node.js process running the engine took 135 MB. Chromium grew by 250 MB when the engine started (CHK-40-01, in issue #69). Android closes large apps in the background first                                                                                                                                                                                                                                                           | Measure in S01, S04 |
| **App speed**            | With the processor slowed 6 times, the app opened in 1.8 to 2.3 s and imported a 31-ply game in 1.2 to 1.6 s (development build)                                                                                                                                                                                                                                                                                                                 | Watch in S05        |
| **Storage**              | Settings, the game in progress and the library are in `localStorage`, which the WebView keeps in the app's private data. Android can end the app without warning, so a save right before that must be shown to survive                                                                                                                                                                                                                           | S04                 |
| **Offline**              | The app, engine, openings and puzzles are all in the build, about 2.6 MB before the interface code. Nothing is fetched from the network                                                                                                                                                                                                                                                                                                          | Check in S01        |
| **Exporting files**      | PGN, FEN and library exports click a `blob:` link (`PgnFileService.downloadTextFile`). Android's WebView does not save those, and the function would still report success                                                                                                                                                                                                                                                                        | S04                 |
| **Clipboard and import** | Copying should work. Pasting reads the clipboard, which a WebView may refuse; the text box still accepts a long-press paste. Choosing a file uses the standard file picker                                                                                                                                                                                                                                                                       | S04                 |
| **Sounds**               | Made by Web Audio with no files, and resumed on the next sound after a pause                                                                                                                                                                                                                                                                                                                                                                     | Check in S01        |
| **Back button**          | Nothing handles it. Android's default would leave the app from inside a dialog                                                                                                                                                                                                                                                                                                                                                                   | S04                 |
| **Leaving the app**      | Nothing reacts to the app going to the background: the clock would keep running and the engine keep searching                                                                                                                                                                                                                                                                                                                                    | S04                 |

## Scope

- One Android app for phones, Android 8.0 (API 26) and newer, portrait and landscape, from the same source as Windows
- Every feature the Windows app has: both game modes, Computer vs Computer, levels and Elo, hints, clocks, Chess960, analysis and review, puzzles, trainers, blindfold, the library, PGN and FEN
- A phone layout that keeps the board and the main buttons on one screen without scrolling
- Android behaviour: back button, pausing, sharing files, status bar and camera cut-out
- An APK built by CI on every PR, and a signed APK on GitHub Releases

## Out of Scope

- iPhone and iPad; a published web version
- Online play, accounts, sync between the phone and the computer (a game moves between them as a PGN file)
- Ads, purchases, analytics or any network use
- A native engine build. It is worth a later sprint only if Sprint 1 measures the WebAssembly engine as too slow
- Tablet-specific layouts. Folding phones and tablets must work, with the layout for their width
- New chess features

## Architectural & Guardrail Constraints

- **The Windows app does not change.** Its reference screenshots stay identical; phone styles apply only below 600 px wide or, in landscape, below 500 px high.
- **One door to the phone.** Everything native goes through `src/platform/`. No component, domain or service file imports `@capacitor/*`; a test checks this, as `dependencyInversion.test.ts` does for the domain.
- **No network.** The Android app declares no `INTERNET` permission in release builds if the WebView works without it (checked in Sprint 1). Otherwise the plan's review says why it stays.
- **Least privilege.** No storage, location, camera or notification permission. Files leave through Android's share sheet.
- **Same content security policy**, with no loosening. If Capacitor's bridge needs more, that goes to the Security Officer's review first.
- **No secrets in the repository.** The signing key stays with the owner and in GitHub secrets.

### Rules This Phase Changes

Today's contract says ChessForge is a Windows app only. The owner's yes to this plan authorizes these changes in Sprint 1, and no others:

| File                                      | Change                                                                                               |
| :---------------------------------------- | :--------------------------------------------------------------------------------------------------- |
| `AGENTS.md` §1                            | "Local-First Windows Desktop Application" also names Android; a separate memory budget for the phone |
| `docs/product-requirements.md` §8, item 6 | "No Mobile / Web Deployments" becomes "No Web Deployments"                                           |
| `docs/adr/ADR-006` (new)                  | Capacitor for Android beside Tauri for Windows, with the comparison above                            |
| `docs/security-model.md`                  | The Android app's permissions and file sharing                                                       |
| `package.json`, `package-lock.json`       | `@capacitor/core`, `android`, `app`, `filesystem`, `share` and, for building, `cli`                  |
| `.github/workflows/`                      | A new `android.yml`; `ci.yml` unchanged                                                              |

## Sprint Decomposition

| Sprint      | Goal                               | Exit criterion                                                                                                                                                    | Us       | Owner                            |
| :---------- | :--------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------- | :------------------------------- |
| **P14-S01** | Android shell and real phone check | The owner plays a full game against the engine on a phone from a CI-built APK, offline, and the engine's speed and memory are recorded. Go or no-go for Capacitor | 2 to 3 h | 30 min with a phone              |
| **P14-S02** | Phone play screen                  | Board, clocks, New Game, Undo, Hint and the move strip on one screen without scrolling, portrait and landscape; Windows screenshots unchanged                     | 2 to 3 h | 15 min                           |
| **P14-S03** | Dialogs and touch                  | Every control at least 48 px on touch screens; arrows and marks by long press; hints explained by tap; all dialogs usable at 360×640                              | 2 to 3 h | 15 min                           |
| **P14-S04** | Behaving like an Android app       | Back closes the innermost thing first; leaving the app pauses the clock and engine; no move is lost when Android ends the app; exports open the share sheet       | 2 to 3 h | 20 min                           |
| **P14-S05** | Mobile quality gate                | Phone screenshots, an emulator smoke test, folding and rotation, TalkBack, and a 30-minute soak all pass                                                          | 2 to 3 h | 30 min                           |
| **P14-S06** | Release `v1.5.0`                   | A signed APK with its checksum on GitHub Releases beside the Windows installers, installed and played by the owner                                                | 1 to 2 h | 45 min (creates the signing key) |
| **P14-S07** | Google Play (optional)             | The app is in production on Google Play                                                                                                                           | 2 h      | About 3 h, plus the 14-day test  |

**In total, six sprints:** roughly 11 to 17 hours of agent work and about 2.5 hours of the owner's. The agent hours are an estimate from Sprints 37 to 39, which took under 4 hours together on 2026-12-20, doubled for a platform that is new to this repo. The owner's checks between sprints set the calendar pace.

Only Sprint 1 has a full plan now: [P14-S01](../sprints/P14-S01-android-shell-and-phone-check.md). Its measurements can change the rest, so each later sprint is planned from the outlines below when the one before it merges.

### P14-S02: Phone Play Screen

- A compact header: logo and one menu button that holds Settings, About and the utilities.
- Portrait, top to bottom: opponent and clock, board across the full width, player and clock, a one-line move strip, and a bottom bar with New Game, Undo, Hint and More.
- Landscape: board at full height on the left, clocks, moves and buttons on the right.
- Evaluation bar, engine lines, review and puzzle bars fit the same slots.
- Room for the camera cut-out and the gesture bar (`viewport-fit=cover`, safe-area insets).
- **Tests:** layout guards at the four phone sizes, for a new game, a 60-ply game, review, a puzzle and a drill.

### P14-S03: Dialogs and Touch

- 48 px targets where the pointer is coarse, so the Windows layout keeps its density.
- Dialogs fill the screen on a phone, with the title and actions fixed and the middle scrolling.
- Long press starts an arrow or mark; a tap elsewhere clears, as a click does on Windows. A short vibration is not included.
- The Shortcuts entry is hidden when there is no keyboard, and labels stop naming keys.
- **Tests:** touch gestures through Playwright's touch input, target sizes measured on every screen.

### P14-S04: Behaving Like an Android App

- **Back button order:** promotion picker or tooltip, dialog, exploring a side line or review, puzzle or drill (asks first), then send the app to the background. The pattern is tested in the owner's Power repo.
- **Leaving the app:** pause the clock, stop the search, save. On return, the clock waits for a tap.
- **Saving:** after a move, end the app with Android's force-stop and reopen it: the game is there. If `localStorage` loses the move, the active game moves to a file written on pause.
- **Files:** PGN, FEN and library exports write to the app's cache and open the share sheet. `downloadTextFile` stops reporting success it cannot know.
- **Clipboard:** a refused paste says so and points to the text box.
- **Tests:** unit tests with a fake platform, and the emulator test for force-stop.

### P14-S05: Mobile Quality Gate

- A `phone` Playwright project and phone reference screenshots beside the Windows ones.
- Maestro on an Android emulator in CI, nightly and on a label, as buggy-books does: start, one engine game, back button, export, force-stop and resume.
- Rotation, split screen and a folding phone's two widths keep the game and the touch alignment. Google Play requires this of games from August 2027.
- TalkBack reads the board, moves and results. Text at 130% size still fits.
- 30 minutes of analysis on the owner's phone: memory, heat and battery recorded, and no restart by Android.

### P14-S06: Release v1.5.0

- The owner creates the signing key with a script that prints each step, stores it safely twice, and adds it to GitHub secrets. **Losing the key means no more updates to installed copies.**
- `release.yml` also builds, signs and publishes the APK with its SHA-256.
- Release notes, README and an install guide with Android's "unknown app" steps.

### P14-S07: Google Play (optional)

- **Owner's:** a Play Console account (US$25 once, with identity check), its terms and declarations, and 12 testers who stay opted in for 14 days in a row, which Google asks of personal accounts created after 13 November 2023.
- **Ours:** the app bundle, listing text, phone and folding-phone screenshots, a privacy page saying that nothing is collected, and answers drafted for the content rating.
- Google Play accepts new apps that target Android 16 (API 36) or newer; from August 2027 it asks for API 37, which Capacitor 9 already targets.

## Testing & Verification Strategy

| Tier                                    | What it adds                                                                                              |
| :-------------------------------------- | :-------------------------------------------------------------------------------------------------------- |
| **Unit and component (Vitest, RTL)**    | `src/platform/` with a fake phone: back order, pause, save, share. No `@capacitor/*` import elsewhere     |
| **Browser at phone sizes (Playwright)** | Layout guards, touch gestures and target sizes at 360×640, 360×800, 412×915 and 844×390, on every PR      |
| **Screenshots**                         | Phone references; every Windows reference unchanged                                                       |
| **Emulator (Maestro)**                  | The things only Android shows: WebView, back button, force-stop, share sheet, no network                  |
| **Real phone (owner)**                  | One check per sprint with a short script: speed, sound, feel, heat. An emulator cannot stand in for these |

## Risks

| Risk                                                          | Likelihood | Impact | What we do                                                                                                   |
| :------------------------------------------------------------ | :--------- | :----- | :----------------------------------------------------------------------------------------------------------- |
| The engine is too slow or heavy on a mid-range phone          | Low        | High   | Measured first, in Sprint 1. Then a smaller hash and one engine line; last, a native build in its own sprint |
| Android ends the app and the latest move is lost              | Medium     | High   | Force-stop test in S04, with a file save ready as the fallback                                               |
| Phone styles change the Windows layout                        | Medium     | Medium | All Windows screenshots run on every PR; phone rules are behind size queries                                 |
| Capacitor's bridge conflicts with the content security policy | Low        | Medium | Checked in Sprint 1 before anything is built on it                                                           |
| Two shells to keep up to date                                 | Certain    | Low    | The Android shell is configuration plus `src/platform/`; Dependabot covers both                              |
| Android limits installs from unregistered developers          | Medium     | Medium | See "Installing outside Google Play" below                                                                   |
| The licence is not settled before a store release             | Medium     | High   | Owner decision 2                                                                                             |

**Installing outside Google Play.** Android is starting to require apps to come from verified developers on certified phones. It began in September 2026 in Brazil, Indonesia, Singapore and Thailand, and Google gives "2027 and beyond" for everywhere else, with no date for India. Installing from a computer with `adb` stays as it is. After that, sharing an APK needs one of: a verified account, Google's free account for hobbyists (up to 20 phones, no identity check), or the user going through Android's extra warnings.

## What Costs Money or Needs the Owner's Account

| Item                            | Cost            | When                                                       |
| :------------------------------ | :-------------- | :--------------------------------------------------------- |
| Everything in Sprints 1 to 6    | Free            | GitHub's standard runners are free for public repositories |
| An Android phone for the checks | The owner's own | From Sprint 1                                              |
| Signing key                     | Free            | Sprint 6; the owner makes and keeps it                     |
| Google Play Console account     | US$25 once      | Only for Sprint 7                                          |
| Apple Developer Program         | US$99 a year    | Only if an iPhone app is chosen later                      |

## Owner Decisions

Each lists the recommended answer first. Decisions 1 and 2 are the ones that matter; the rest take the recommendation unless the owner says otherwise.

1. **Where the app is released:** a signed APK on GitHub Releases first, and Google Play decided after Sprint 6 (recommended). Or aim for Google Play from the start: then the account and 12 testers should be lined up during Sprint 5, because the 14-day test sets the date.
2. **The licence:** the repository is public but has no licence file, while the app bundles Stockfish under GPL-3.0. Publish ChessForge under GPL-3.0 too (recommended: it is the clearest way to meet Stockfish's terms, and the source is already public). Or keep ChessForge's own code under other terms: the engine runs separately and is spoken to by text commands, which the GPL's authors describe as normal between separate programs, but that reading should be checked by someone qualified before a store release. Either way the app shows Stockfish's licence and where to get its source. GPL-3.0 allows charging or ads, and also lets anyone republish the app. This is needed before Sprint 6, and it applies to the Windows releases as well.
3. **App id:** `io.github.munna7862.chessforge` (recommended: it matches Power's pattern and an address the owner controls). Or `com.chessforge.app`, the Windows identifier, which implies a domain. It cannot change after the first release without becoming a different app.
4. **Oldest Android:** 8.0, Capacitor 9's own minimum (recommended).
5. **Clock when the app is left:** pause, since every game is local (recommended). Or keep it running, as in a tournament.
6. **Version:** `1.5.0` for both platforms (recommended). Or `2.0.0` to mark the new platform.

## Acceptance Criteria

- [ ] The same commit builds the Windows installers and the Android APK, both as the same version.
- [ ] On a phone in flight mode: install, play a full game against an Elo, take a hint, solve a puzzle, analyse the game, find it in the library, share its PGN.
- [ ] At all four phone sizes the page is never wider than the screen, and the board and main buttons need no scrolling.
- [ ] Every control is at least 48 px on touch screens.
- [ ] No move is lost when Android ends the app.
- [ ] The Windows reference screenshots are unchanged.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, screenshot tests, build, Windows Tauri compilation, Android build.

## Exit Criteria

A signed ChessForge `v1.5.0` APK is on GitHub Releases, and the owner has played it on a phone.

## Sources

Read on 2026-12-22 unless dated:

- Capacitor: [Android](https://capacitorjs.com/docs/v8/android), [version 9 requirements](https://capacitorjs.com/docs/updating/9-0) (Android 8, target API 37, Node 24), [App plugin](https://capacitorjs.com/docs/next/apis/app); its Android server returns `application/wasm` for `.wasm` files (`WebViewLocalServer.java`), which the engine's worker needs
- Tauri: [prerequisites](https://v2.tauri.app/start/prerequisites), [Google Play](https://v2.tauri.app/distribute/google-play/), [tests](https://v2.tauri.app/develop/tests/), [API 2.9.0](https://v2.tauri.app/release/@tauri-apps/api/v2.9.0/)
- Google: [target API levels](https://developer.android.com/google/play/requirements/target-sdk?hl=en), [testing for new personal accounts](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en), [foldable quality for games](https://developer.android.com/blog/posts/elevating-game-quality-foldables-large-screens-google-play), [developer verification](https://developer.android.com/developer-verification/guides)
- Target API 37 from August 2027: [9to5Google](https://9to5google.com/2026/11/18/android-foldable-apps-google-play/), 18 November 2026. Google's own page does not list it yet
- Store fees: [Magora](https://magora-systems.com/google-play-developer-account-cost/), October 2026
- Licences: [GNU GPL questions](https://www.gnu.org/licenses/gpl-faq), [FSF and the App Store, 2010](https://lwn.net/Articles/391423)
- Earlier work by the owner: Power (`planning/Phases/phase_7_apex_mobile.md`, `src/platform/mobile.ts`) and buggy-books (`.github/workflows/mobile-ci.yml`)
