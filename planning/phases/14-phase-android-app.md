# Phase 14: ChessForge on Android Phones

**Target Version:** `v1.5.0` (Windows and Android from the same code and version number)  
**Prerequisites:** `v1.4.0` tagged and published.  
**Status:** Approved by the owner on 2026-12-22 ("yes proceed, complete each sprint by implementing, raising PR, perform independent reviews, fix issues, and merge"). It covers Sprints 1 to 6. Google Play (Sprint 7) is not part of it.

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

**Why not Tauri again?** The page calls no Tauri function: `@tauri-apps/api` is a dependency, but nothing in `src/` imports it. So Tauri's main advantage, sharing the native code, saves nothing here, while its cost (a Rust cross-build and thinner Android support) is real. The fallback helps only against a fault in Capacitor's own bridge, local server or plugins, and costs one sprint, because nothing in `src/` outside `src/platform/` may know which shell is running. Both shells use Android's System WebView, so a WebAssembly, worker or speed problem would be the same in Tauri.

### Android first, iPhone later

- **Android:** builds on free Linux runners, installs directly from a file, and needs no account to try on the owner's own phone.
- **iPhone:** Apple's tools run only on a Mac (a macOS runner in CI could stand in), and installing on other people's phones needs the Apple Developer Program at US$99 a year. The bundled engine is a second problem: Stockfish is GPL-3.0, and in 2010 the Free Software Foundation held that the App Store's terms conflict with the GPL. GPL chess apps are in the App Store today, Lichess's among them, so it is a risk to weigh and not a certain rejection.
- Capacitor supports iOS from the same project, so choosing it now keeps the iPhone possible.

## What Works on a Phone Today

Measured on 2026-12-22 on `main` at `5704c95`, in Chromium with touch at 360×640, 360×800, 412×915 and 844×390, in this repository's CI (run 50968292474, which ended red on the temporary test itself, and run 50970111106, which passed; the temporary measuring test is in this branch's history at `2b543f4` and is not kept). **Nothing has run on a real phone yet**; Sprint 1 does that.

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
| **Storage**              | Settings, the game in progress and the library are in `localStorage`, which the WebView keeps in the app's private data. Chromium writes it to disk with a delay of about 5 seconds, longer when the page writes often, and in a timed game the app saves on every clock tick. So a move made just before Android ends the app can be lost                                                                                                       | S04                 |
| **Offline**              | The app, engine, openings and puzzles are all in the build, about 2.6 MB before the interface code. Nothing is fetched from the network                                                                                                                                                                                                                                                                                                          | Check in S01        |
| **Exporting files**      | PGN, FEN and library exports click a `blob:` link (`PgnFileService.downloadTextFile`). Android's WebView does not save those, and the function would still report success                                                                                                                                                                                                                                                                        | S04                 |
| **Clipboard and import** | Copying should work. Pasting reads the clipboard, which a WebView may refuse; the text box still accepts a long-press paste. Choosing a file uses the standard file picker                                                                                                                                                                                                                                                                       | S04                 |
| **Sounds**               | Made by Web Audio with no files, and resumed on the next sound after a pause                                                                                                                                                                                                                                                                                                                                                                     | Check in S01        |
| **Back button**          | Nothing handles it, so Back does not close a dialog                                                                                                                                                                                                                                                                                                                                                                                              | S04                 |
| **Leaving the app**      | Nothing reacts to the app going to the background: the clock, the coordinate trainer's timer, the engine and a running game analysis would go on. A game between people or against the computer has no paused state today                                                                                                                                                                                                                        | S04                 |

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

- **The Windows app does not change.** Its reference screenshots stay identical; phone styles apply only up to 720 px wide (an unfolded phone is 673) or up to 500 px high, and the smallest Windows window is 800×600, and larger touch targets only at those sizes or inside the phone app. A touch-screen Windows PC keeps today's layout.
- **One door to the phone.** Everything native goes through `src/platform/`. No component, domain or service file imports `@capacitor/*`; a test checks this, as `dependencyInversion.test.ts` does for the domain.
- **No network.** The Android app declares no `INTERNET` permission in release builds if the WebView works without it (checked in Sprint 1). Otherwise the plan's review says why it stays.
- **Least privilege.** No storage, location, camera or notification permission. Files leave through Android's share sheet.
- **Same content security policy**, with no loosening. If Capacitor's bridge needs more, that goes to the Security Officer's review first.
- **No secrets in the repository.** The release signing key stays with the owner and in GitHub secrets. Test builds are signed with a fixed test key in the repository that protects nothing: without it every CI build would have a new signature and Android would refuse to update one test build with the next. Test builds have their own app id (`.debug`) and name, so they sit beside the released app.
- **WebView 109 or newer** (91 until Sprint 5, which found no way to test the versions before 109). The engine uses WebAssembly SIMD. On an older WebView the app shows a page that says to update Android System WebView.
- **No cloud backup.** Android's automatic backup is off, so games stay on the phone, as they stay on the computer. A game leaves only when the user shares it.

### Rules This Phase Changes

Today's contract says ChessForge is a Windows app only. The owner's yes to this plan authorizes these changes:

| File                                                                                                   | Sprint   | Change                                                                                                                                                      |
| :----------------------------------------------------------------------------------------------------- | :------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AGENTS.md` and `.agents/AGENTS.md` (kept identical)                                                   | S01      | §1 names Android and gives the phone its own memory budget; §2 adds the phone platform layer; §9 protects `android/`; §10.1 allows `cap sync` and `gradlew` |
| `docs/product-requirements.md`                                                                         | S01      | Target platform, §8 item 6 ("No Mobile / Web Deployments" becomes "No Web Deployments") and phone figures beside the desktop ones                           |
| `docs/adr/ADR-006` (new), `docs/architecture.md`, `docs/security-model.md`, `docs/testing-strategy.md` | S01      | Capacitor for Android beside Tauri for Windows; the Android app's permissions, backup and file sharing; the emulator tier                                   |
| `package.json`, `package-lock.json`                                                                    | S01, S04 | `@capacitor/core`, `android` and, for building, `cli` in S01; `app`, `share` and `clipboard` in S04                                                         |
| `.github/workflows/`                                                                                   | S01, S06 | A new `android.yml`; `release.yml` also builds the Android app in S06; `ci.yml` unchanged                                                                   |
| `vite.config.ts`, `eslint.config.js`, `playwright*.config.ts`                                          | S01, S05 | A build mode for test builds; `android/` ignored; a phone project                                                                                           |

## Sprint Decomposition

| Sprint      | Goal                               | Exit criterion                                                                                                                                                                           | Us       | Owner                            |
| :---------- | :--------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------- | :------------------------------- |
| **P14-S01** | Android shell and real phone check | **Merge:** CI builds the test app and an emulator plays a move against the engine offline. **Phone:** the owner plays a full game offline and the engine's speed and memory are recorded | 2 to 3 h | 30 min with a phone              |
| **P14-S02** | Phone play screen                  | Board, clocks, New Game, Undo, Hint and the move strip on one screen without scrolling, portrait and landscape; Windows screenshots unchanged                                            | 2 to 3 h | 15 min                           |
| **P14-S03** | Dialogs and touch                  | Every control at least 48 px on phones, squares of a board at least 40 px at 360 px wide; arrows and marks by long press; hints explained by tap; all dialogs usable at 360×640          | 2 to 3 h | 15 min                           |
| **P14-S04** | Behaving like an Android app       | Back closes the innermost thing first; leaving the app pauses the clock and engine; no move is lost when Android ends the app; exports open the share sheet                              | 2 to 3 h | 20 min                           |
| **P14-S05** | Mobile quality gate                | Phone screenshots, folding, rotation, large text and screen-reader checks pass on every PR; the 30-minute soak passes on the owner's phone                                               | 2 to 3 h | 30 min                           |
| **P14-S06** | Release `v1.5.0`                   | A signed APK with its checksum on GitHub Releases beside the Windows installers, installed and played by the owner                                                                       | 1 to 2 h | 45 min (creates the signing key) |
| **P14-S07** | Google Play (optional)             | The app is in production on Google Play                                                                                                                                                  | 2 h      | About 3 h, plus the 14-day test  |

**In total, six sprints:** roughly 11 to 17 hours of agent work and about 2.5 hours of the owner's. The agent hours are an estimate from Sprints 37 to 39, which took under 4 hours together on 2026-12-20, doubled for a platform that is new to this repo. The owner's checks do not hold up the sprints (see below).

Sprint 1 has a full plan: [P14-S01](../sprints/P14-S01-android-shell-and-phone-check.md). Each later sprint gets its plan and test catalog in its own pull request, from the outlines below.

### What Waits for a Real Phone

Every sprint has a **merge gate** (CI, the emulator and an independent review) and may have a **phone gate** (the owner's check). A sprint merges on the first. The phone gates must all pass before v1.5.0 is released.

| Sprint | Holds whatever the phone shows                | Depends on the phone                        |
| :----- | :-------------------------------------------- | :------------------------------------------ |
| S02    | The layout                                    | Whether the evaluation bar is on by default |
| S03    | All of it                                     | How the long press feels                    |
| S04    | Back button, pausing, saving, sharing         | How long an idle engine is kept             |
| S05    | Screenshots, folding, rotation, screen reader | The 30-minute soak                          |
| S06    | Workflow, documents, licence page             | Publishing                                  |

Only a "no-go for this engine build" would change the scope, by adding a native engine sprint. The layout and touch work would stand.

### P14-S02: Phone Play Screen

- No header: the board needs its room. Settings, About and the utilities are in the bottom bar's More menu.
- Portrait, top to bottom: opponent and clock, board across the full width, player and clock, a one-line move strip, and a bottom bar with New Game, Undo, Hint and More.
- Landscape: board at full height on the left, clocks, moves and buttons on the right.
- Evaluation bar, engine lines, review and puzzle bars fit the same slots.
- Room for the camera cut-out and the gesture bar. Capacitor 9 already keeps the page clear of both, so the page needs nothing for it.
- **Tests:** layout guards for a new game, a 60-ply game, review, a puzzle and a drill at the four phone sizes, at 640×360 and at 673×841 (an unfolded phone), and at 360×568, which is 360×640 less the status and navigation bars.

### P14-S03: Dialogs and Touch

- 48 px targets at phone sizes, so the Windows layout keeps its density. Squares of the main board and the coordinate trainer are exempt: eight across a 360 px phone cannot reach 48, so they get at least 40.
- Dialogs fill the screen on a phone, with the title and actions fixed and the middle scrolling.
- Long press starts an arrow or mark and cancels the piece drag. Marks clear on a completed tap, not when the finger lands, so a second arrow does not erase the first.
- The Shortcuts entry is hidden in the phone app, and labels stop naming keys there.
- **Tests:** touch gestures through Playwright's touch input, target sizes measured on every screen.

### P14-S04: Behaving Like an Android App

- **Back button order:** promotion picker or tooltip, dialog, exploring a side line or review, puzzle or drill (asks first), then send the app to the background. The pattern is tested in the owner's Power repo.
- **Leaving the app:** pause the clock and the trainer's timer, stop the search and a running analysis, save, and end the engine's worker if the app stays away. On return the clock waits for a tap, and an interrupted computer move starts again. The share sheet and the file picker count as leaving. The screen stays on while a clock runs.
- **Saving:** the active game is also written to a file after every move and on leaving, and the newer copy wins at start. In a timed game the phone saves on moves, not on every clock tick. Tested by a force-stop within a second of a move, and by Home followed by a kill.
- **Changed in the sprint:** a small plugin of our own takes the place of the official `filesystem` plugin ([why](../sprints/P14-S04-behaving-like-an-android-app.md#changed-from-the-phase-plan)).
- **Files:** PGN, FEN and library exports write to the app's cache and open the share sheet. `downloadTextFile` stops reporting success it cannot know.
- **Clipboard:** a refused paste says so and points to the text box.
- **Importing:** a `.pgn` file can be chosen in Android's file picker.
- **Tests:** unit tests with a fake platform, and the emulator for force-stop, back button and sharing.

### P14-S05: Mobile Quality Gate

- A `phone` Playwright project and phone reference screenshots beside the Windows ones.
- The emulator run grows from Sprint 1's smoke test to a full flow: start, a game, back button, export, force-stop and resume, on the oldest and newest supported Android.
- Rotation, split screen and a folding phone's two widths keep the game and the touch alignment. Google Play requires this of games from August 2027.
- TalkBack reads the board, moves and results. Text at 130% size still fits, and changing it does not lose the game.
- 30 minutes of analysis on the owner's phone: memory, heat and battery recorded, and no restart by Android.

### P14-S06: Release v1.5.0

- The owner creates the signing key with a script that prints each step, stores it safely twice, and adds it to GitHub secrets. **Losing the key means no more updates to installed copies.**
- `release.yml` also builds, signs and publishes the APK with its SHA-256.
- The app shows Stockfish's GPL-3.0 licence and where to get its source, on Windows too.
- A later build signed with the same key updates v1.5.0 and keeps its data.
- Release notes, README and an install guide with Android's "unknown app" steps.

### P14-S07: Google Play (optional)

- **Owner's:** a Play Console account (US$25 once, with identity check), its terms and declarations, and 12 testers who stay opted in for 14 days in a row, which Google asks of personal accounts created after 13 November 2023.
- **Ours:** the app bundle, listing text, phone and folding-phone screenshots, a privacy page saying that nothing is collected, and answers drafted for the content rating.
- From April 2027 the listing needs at least three folding-phone screenshots.
- Google Play accepts new apps that target Android 16 (API 36) or newer; from August 2027 it asks for API 37, which Capacitor 9 already targets.

## Testing & Verification Strategy

| Tier                                    | What it adds                                                                                              |
| :-------------------------------------- | :-------------------------------------------------------------------------------------------------------- |
| **Unit and component (Vitest, RTL)**    | `src/platform/` with a fake phone: back order, pause, save, share. No `@capacitor/*` import elsewhere     |
| **Browser at phone sizes (Playwright)** | Layout guards, touch gestures and target sizes at 360×640, 360×800, 412×915 and 844×390, on every PR      |
| **Screenshots**                         | Phone references; every Windows reference unchanged                                                       |
| **Emulator**                            | The things only Android shows: WebView, back button, force-stop, share sheet, no network                  |
| **Real phone (owner)**                  | One check per sprint with a short script: speed, sound, feel, heat. An emulator cannot stand in for these |

## Risks

| Risk                                                          | Likelihood | Impact | What we do                                                                                                                                                     |
| :------------------------------------------------------------ | :--------- | :----- | :------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The engine is too slow or heavy on a mid-range phone          | Low        | High   | Measured first, in Sprint 1. Then the evaluation bar off by default, one engine line and an engine that ends when idle; last, a native build in its own sprint |
| Android ends the app and the latest move is lost              | Medium     | High   | Force-stop test in S04, with a file written after every move                                                                                                   |
| Phone styles change the Windows layout                        | Medium     | Medium | All Windows screenshots run on every PR; phone rules are behind size queries                                                                                   |
| Capacitor's bridge conflicts with the content security policy | Low        | Medium | Checked in Sprint 1 before anything is built on it                                                                                                             |
| Two shells to keep up to date                                 | Certain    | Low    | The Android shell is configuration plus `src/platform/`; Dependabot covers both                                                                                |
| Android limits installs from unregistered developers          | Medium     | Medium | See "Installing outside Google Play" below                                                                                                                     |
| The licence is not settled before a store release             | Medium     | High   | Owner decision 2                                                                                                                                               |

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

Each lists the recommended answer first. The owner said yes to the plan on 2026-12-22 without naming decisions 1 and 2, and answered both later that day with the recommendation: GitHub Releases first, and GPL-3.0. Decisions 3 to 6 take the recommendation.

1. **Where the app is released:** a signed APK on GitHub Releases first, and Google Play decided after Sprint 6 (recommended). Or aim for Google Play from the start: then the account and 12 testers should be lined up during Sprint 5, because the 14-day test sets the date.
2. **The licence:** the repository is public but has no licence file, while the app bundles Stockfish under GPL-3.0. Publish ChessForge under GPL-3.0 too (recommended: it is the clearest way to meet Stockfish's terms, and the source is already public). Or keep ChessForge's own code under other terms: the engine runs separately and is spoken to by text commands, which the GPL's authors describe as normal between separate programs, but that reading should be checked by someone qualified before a store release. Either way the app shows Stockfish's licence and where to get its source. GPL-3.0 allows charging or ads, and also lets anyone republish the app. This is needed before Sprint 6, and it applies to the Windows releases as well.
3. **App id:** `io.github.munna7862.chessforge` (taken: it matches Power's pattern and an address the owner controls). Or `com.chessforge.app`, the Windows identifier, which implies a domain. It cannot change after the first release without becoming a different app.
4. **Oldest Android:** 8.0, Capacitor 9's own minimum (recommended).
5. **Clock when the app is left:** pause, since every game is local (recommended). Or keep it running, as in a tournament.
6. **Version:** `1.5.0` for both platforms (recommended). Or `2.0.0` to mark the new platform.

## Acceptance Criteria

- [ ] The same commit builds the Windows installers and the Android APK, both as the same version.
- [ ] On a phone in flight mode: install, play a full game against an Elo, take a hint, solve a puzzle, analyse the game, find it in the library, share its PGN.
- [ ] At all four phone sizes the page is never wider than the screen, and the board and main buttons need no scrolling.
- [ ] Every control is at least 48 px at phone sizes, except board squares, which are at least 40.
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
