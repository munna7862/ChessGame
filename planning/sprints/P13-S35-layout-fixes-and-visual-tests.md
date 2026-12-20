# Phase 13 · Sprint 35: Layout Fixes and Visual Tests

## Sprint Objective

Fix the layout bugs found by watching Computer vs Computer games and checking every dialog at six window sizes, and add tests that catch this kind of bug before it ships. Today no test looks at layout: the existing "visual" suite (`tests/e2e/visual-regression-and-ux.spec.ts`) only checks that elements are visible and that the page has no horizontal overflow.

## Origin

Asked by the owner on 2026-12-20: open the app locally, watch Computer vs Computer games, find the UI issues that need fixing, validate the UI thoroughly, and plan visual tests for Playwright and CI if they are needed.

## Dependencies

Sprint 34 (Puzzle Mode), merged as #110 (`4bcc24c`) with CI green.

## How the Findings Were Made (2026-12-20, `main` at `4bcc24c`)

The app ran on the Vite dev server in Playwright's Chromium, driven by scripts that played and measured the page. Window sizes: 1920×1080, 1440×900, 1366×768, 1200×800 (the desktop app's default window), 1024×768 and 800×600 (its minimum window, `src-tauri/tauri.conf.json`).

- **Computer vs Computer:** a full level-4 game to checkmate (114 plies), pause and resume in a 5+3 game, all three speeds, flipping the board, a mate in one from a custom position, the result dialog, Review Board, Game Analysis, PGN export, Rematch, stepping back during play, reopening the app mid-game, a Chess960 game, keyboard focus on the playback bar and the Daylight Paper theme.
- **Every dialog at every size:** New Game (each mode), Settings, Shortcuts, About, Import PGN, FEN, Export PGN, Coordinate Training, Endgame Training and Puzzles. The scripts measured each dialog against the window, its scroll areas, and whether its buttons could be seen or reached.
- **Two-player games:** 12 moves played by clicking at 1200×800 and 1024×768, and a 31-ply game with captures at 1440×900, 1366×768 and 1200×800.

No console error or page error occurred in any run.

## Confirmed Defects

1. **Every move scrolls the whole page (all modes).** `MoveHistoryPanel.tsx:302-316` keeps the newest move visible with `scrollIntoView({ block: "nearest" })`. That also scrolls every scrollable ancestor, so once the page is taller than the window, each move or step through the history scrolls the page itself.
   - The page grows taller than the window on desktop sizes because the sidebar is not bounded to the window. The move list's height is capped by a fixed `max-height: min(540px, calc(66vh + 10px))` (`MoveHistoryPanel.css:12`), not by the space that is left. The captured-pieces rows, the playback bar and, after a game, the Game Analysis panel and View Result button then push the page past the window.
   - Measured after 30 engine plies in Computer vs Computer:

     | Window   | Page scrolled by | What is off screen                                                |
     | :------- | :--------------- | :---------------------------------------------------------------- |
     | 1440×900 | 53 px            | the app header                                                    |
     | 1366×768 | 162 px           | the header, Pause and the speed buttons, the top player and clock |
     | 1200×800 | 151 px           | the header, Pause and the speed buttons, the top player and clock |
     | 1024×768 | 705 px           | the whole board                                                   |
     | 800×600  | 762 px           | the whole board and the playback bar                              |

   - Two-player games: at 1024×768, after the first two moves the page had scrolled by 473 px, leaving 198 px of the board in view, and it scrolled further with later moves (590 px after 12). At 1200×800, after a 31-ply game with captures was imported, the next move scrolled the page by 36 px.
   - Scrolling back up works, but the next move scrolls the page down again.
2. **The New Game dialog hides Start Game, and on smaller windows its first half.**
   - The whole dialog scrolls, footer included (`.modal-dialog { max-height: 90vh; overflow-y: auto }`, `NewGameModal.css:14-22`), and its content is 1,097 px tall (1,119 px in Computer vs Computer). So Cancel and Start Game are below the visible part of the dialog when it opens, at every size, 1920×1080 included.
   - Opening it focuses the Player 1 Name field (`firstInputRef`, `NewGameModal.tsx:172, 203, 550`). Where that field is below the fold, at 1366×768, 1200×800, 1024×768 and 800×600, the dialog opens scrolled down to it, and the title, the Game Mode choice and most time controls are hidden above.
3. **The Settings tabs are cut in half at the minimum window (800×600).** The tab bar (`.settings-tabs-nav`, `SettingsModal.css:23`) is a flex item that shrinks when the dialog is short; with `overflow-x: auto`, its labels are clipped to 23 of their 29 px.
4. **Stepping back during a Computer vs Computer game is undone by the next move.** The review position is tied to the history length (`historyKey`, `App.tsx:560-570`), so the next engine move, at most a few seconds later, returns the board to the live position. The user can only look back after pausing.
5. **Engine names are shown with their colour twice.** The default names already say the colour, and the result and resume dialogs add it again: "Stockfish (White) (White) vs Stockfish (Black) (Black)". The resume dialog cuts the line off ("Stockfish (Bl…").
6. **The resume dialog counts plies as moves.** It says "21 moves played" for 21 plies, which is 11 moves (`GameRecoveryModal.tsx:69, 154`). This is an existing bug in every mode.
7. **The result dialog says "1 plies (1 move)"** (`GameResultModal.tsx:162`). This is an existing bug, logged earlier as a nit.
8. **Found during implementation: a player panel can grow taller and overflow sideways.** The layout guard `TC-P13S35-E2E-02` found it at 1366×768 in a two-player game with a long name ("Duke Karl and Count Isouard"), captured pieces, Check and the untimed clock. The panel had no room for all of them, so Black's captured pieces wrapped into a column five pieces high, the panel grew from 63 to 102 px, the page became 22 px taller than the window, and the clock was pushed out of the panel. Fixed in scope 10.

## Checked and Working

- A full game ends in checkmate with the right result, score and move count.
- Pause stops the moves and both clocks. Resume restarts them.
- The speed buttons change the wait from the next move. Slow averaged 3.2 s a move at level 4: the 2 s wait plus the engine's thinking.
- Flipping the board, Review Board, Game Analysis and Rematch work.
- The exported PGN has the SetUp and FEN tags and the result.
- A game restored at startup is shown as Computer vs Computer and starts paused.
- A Chess960 engine game plays.
- The playback bar has a visible focus ring.
- The Daylight Paper theme is readable.
- No page scrolls sideways at any size, and every other dialog's buttons can be seen or reached by scrolling.
- With one browser running, the main thread never blocked for more than 59 ms in a full game.

## Scope

1. **The move list scrolls only itself (defect 1).** Replace `scrollIntoView` with a scroll of the list's own scroll area (`move-history-scroll-area`) that brings the newest or selected row into view and changes no other scroll position. A smooth scroll is used only when the user has not asked for reduced motion.
2. **The desktop layout fits the window (defect 1).** Above 1024 px wide, the app is exactly the window's height: the header, the board column and the sidebar fit, and the move list takes the space that is left and scrolls inside it, down to a minimum height of 160 px. This holds in every mode and state: Computer vs Computer with the playback bar, a long game with captured pieces, and a finished game with View Result and Game Analysis. At 1024 px wide and below, where the board and sidebar stack, the page still scrolls, but only when the user scrolls it.
3. **The New Game dialog (defect 2).** It gets a fixed header and footer, as the Settings dialog has, so only its body scrolls and Cancel and Start Game are always in view. On opening, focus goes to the selected Game Mode option, which is at the top, so the dialog opens at its top. The Tab order, the focus trap and Escape stay as they are.
4. **The Settings tabs keep their height (defect 3).** The tab bar does not shrink.
5. **Stepping back pauses a Computer vs Computer game (defect 4; decision 1).** Selecting an earlier move, or using the history buttons or keys, while the engines are playing pauses the game. The board stays on the chosen move and the playback bar says Paused. Resume goes back to the live position and continues. While paused, stepping through the history works as it does now.
6. **Names with no repeated colour (defect 5).** The result and resume dialogs add "(White)" or "(Black)" after a name only when the name does not already end with it.
7. **Move counts (defects 6 and 7).** The resume dialog says "21 plies (11 moves)", as the result dialog does, and both say "1 ply (1 move)" for a single ply.
8. **Layout guard tests (layer A).** A new Playwright spec, `tests/e2e/layout-guards.spec.ts`, runs in the existing E2E job. It checks the layout itself with measurements, not images, so it needs no reference files and no change to the Playwright config or CI. It covers:
   - the page not scrolling when a move is played or the history is stepped through;
   - the header, playback bar and both player bars staying in view at desktop sizes;
   - the board staying in view after a move at stacked sizes;
   - each dialog opening at its top with its main button in view;
   - the Settings tabs not being clipped;
   - no page scrolling sideways.

   Its long games come from a saved game written to `localStorage` before the page loads, which the app restores, and from PGN import. A restored Computer vs Computer game starts paused, so no test waits for the engine. The tests these checks replace are listed in the catalog.

9. **Screenshot comparison tests (layer B; decision 2).** A separate Playwright project, `visual`, compares about 20 screenshots with stored reference images using `toHaveScreenshot`:
   - **Windows and screens:** 1200×800 is the main window size. The main screens are the start position, a paused Computer vs Computer game, the result dialog, New Game in each mode, Settings, Puzzles, Endgame Training, the resume dialog and the Daylight Paper theme. A few of these are also taken at 800×600 and 1920×1080.
   - **Repeatable screens:** each screen is built from a fixed saved game or PGN, with no engine running. Animations and the text caret are turned off and reduced motion is on. The saved-game time and the version badge are masked.
   - **Pinned environment:** the app uses the system's fonts (Segoe UI on Windows), so the reference images are for Linux only. They are taken and compared in the official Playwright container image pinned to 1.62.1 (`mcr.microsoft.com/playwright:v1.62.1-noble`), so CI and anyone with Docker render the same pixels. They guard layout and styling, not Windows font rendering.
   - **CI:** a new job runs the project on every push and pull request and uploads the differences when it fails.
   - **Reference images:** a manual workflow (`workflow_dispatch`) takes new images on a chosen branch and commits them there, never to `main`, so an intended UI change is a reviewed commit.
   - **Protected files:** this needs changes to protected files (`playwright.config.ts`, `package.json` scripts, `.github/workflows/ci.yml` and a new workflow file) and the owner's approval (decision 3).

10. **Player panels stay one line high (defect 8).** The panel is a two-column grid. The left column grows to the full name first, from a minimum that fits the avatar, a short name and the player badge. The right column starts at its minimum, where the captured pieces wrap onto two rows, which fit in the clock's height, and takes the space left. So a long name shortens only once the pieces have wrapped, and the pieces never wrap into a column. In check, the Check badge stands in for the Turn badge, and "Untimed" takes less room than a running clock.

## As Built (2026-12-20)

Scopes 1 to 10 were built as described, with these differences from the plan:

- **Screenshot tests have their own config.** Scope 9 planned a `visual` project in `playwright.config.ts`. It is a separate file, `playwright.visual.config.ts`, so `npm run test:e2e` and `npx playwright test` stay as they were and never run Linux-only image comparisons on a Windows machine. `tsconfig.node.json` includes the new file so that it is type-checked.
- **The tests live in `tests/e2e/visual/`** (`app.visual.ts`, with the reference images in `__screenshots__/`), where the existing E2E type check covers them; the default E2E project only runs `*.spec.ts` files.
- **15 screens.** At 1200×800: start position, resume dialog, paused Computer vs Computer game, result dialog after checkmate, New Game in each mode, Settings, Puzzles, Endgame Training and the Daylight Paper theme. Also the start position at 800×600 (whole page) and 1920×1080, New Game at 800×600 and the paused engine game at 1920×1080.
- **Repeatable screens.** The date is fixed with Playwright's clock (20 December 2026, so the Daily Puzzle and saved-game times are the same on every run), the time zone is UTC and the locale en-US. The version badge and toasts are hidden with a screenshot stylesheet rather than masked. Dialogs are clicked only after their opening animation has finished: clicking during it sometimes left the New Game dialog's body scrolled by 25 to 49 px in the screenshots.
- **Tolerance.** A pixel counts as different above a colour distance of 0.1, and at most 100 pixels may differ. Locally, an unchanged run matched 45 of 45 times under load, a 1 px change of the player panel's padding changed 27,261 pixels, and an opaque change of its border colour changed 1,175. A one-letter change in a small label changes too few pixels to count; text is covered by the component tests.
- **Taking the reference images.** `workflow_dispatch` only works once a workflow is on the default branch, so `visual-baselines.yml` also runs when a pull request from this repository gets the label `update-visual-baselines`. Its first job takes the images in the container with read-only access and uploads them. Its second job, the only one with `contents: write`, runs none of the branch's code: it checks that the branch has not moved, accepts only PNG files and commits them, never to `main`. A commit pushed by the workflow does not start CI, so CI runs again with the next push.

## Out of Scope

- Windows-rendered screenshots. Windows CI runs the Tauri build only. Rendering there would need the desktop app driven by WebDriver, which is a separate piece of work.
- Redesigning the New Game dialog's content (for example a more compact time-control grid). Scope 3 fixes how it scrolls and opens, not what it holds.
- The dock buttons "Flip Board (White)" and "Motion: Standard", whose text runs 7 to 10 px into the button padding at widths above 1024 px but is not cut off.
- Pixel tests for the board animations and the engine's live output, which are not repeatable.

## Expected Files / Areas

- `src/features/game/MoveHistoryPanel.tsx` and `MoveHistoryPanel.css`: the list's own scroll; no fixed `max-height` on desktop.
- `src/App.css`: the app's height on desktop; the sidebar takes the space left.
- `src/features/game/NewGameModal.tsx` and `NewGameModal.css`: fixed header and footer; initial focus.
- `src/features/settings/components/SettingsModal.css`: the tab bar keeps its height.
- `src/App.tsx`: stepping back pauses a Computer vs Computer game.
- `src/features/game/GameResultModal.tsx` and `src/features/game/GameRecoveryModal.tsx`: names and move counts.
- Tests: `MoveHistoryPanel` and `NewGameModal` component tests, the result and resume dialog tests, a Computer vs Computer review test in the app tests, and `tests/e2e/layout-guards.spec.ts`, with a saved-game fixture in `tests/e2e/helpers/`.
- Layer B, if approved:
  - Tests: `tests/visual/*.visual.ts` and reference images in `tests/visual/__screenshots__/`.
  - Protected files: `playwright.config.ts` (a `visual` project and its screenshot settings), `package.json` (`test:visual` and `test:visual:update`), `.github/workflows/ci.yml` (the visual job) and `.github/workflows/visual-baselines.yml` (the manual workflow).
- Docs: this plan, `docs/testing/test_cases_catalog_P13_S35.md`, `task.md` and the PR record.
- As built (see above): `playwright.visual.config.ts` instead of a project in `playwright.config.ts`, `tsconfig.node.json`, `tests/e2e/visual/`, `src/features/game/PlayerPanel.tsx` and `PlayerPanel.css`, `src/features/game/CapturedPiecesView.tsx`, `src/features/game/scrollRowIntoContainer.ts`, `src/features/game/playerLabels.ts`, and the guides `docs/guides/e2e_testing_guide.md` and `docs/guides/ci_workflow_guide.md`.

## Acceptance Criteria

- In every mode, at 1920×1080, 1440×900, 1366×768 and 1200×800, the page height equals the window height. This includes after a 60-ply game with captures, in Computer vs Computer, and after the game ends. Playing or stepping through moves never scrolls the page.
- At 1024×768 and 800×600 the page scrolls only when the user scrolls it, and the board does not move after a move.
- The newest move is always in view in the move list. At 1200×800 the move list is at least 160 px tall in every state.
- The New Game dialog opens at its top, with its title, the Game Mode choice and Start Game in view, at every size from 1920×1080 to 800×600.
- The Settings tabs show their full labels at 800×600.
- Stepping back during a Computer vs Computer game pauses it and keeps the chosen move on the board. Resume continues from the live position.
- The result and resume dialogs show each name once with its colour, and count plies and moves correctly.
- The layout guards pass in CI. Each one fails against `main` as it is today, where it covers a defect.
- If layer B is approved:
  - the visual job passes in CI on its stored reference images;
  - a deliberate one-pixel style change makes it fail;
  - the manual workflow commits new images to a branch other than `main`.
- Format, lint, typecheck, `npm test`, build and the full Playwright suite pass.

## Owner Decisions

Approved by the owner on 2026-12-20 ("Approve and implement"): all three as recommended.

1. **Stepping back during a Computer vs Computer game.** Recommended: it pauses the game, and Resume returns to the live position. Alternative: the board stays on the chosen move while the engines keep playing.
2. **Screenshot tests (layer B).** Recommended: yes, in this sprint, after the fixes, so the reference images show the fixed layout. Alternative: only the layout guards (layer A) now, and screenshots later.
3. **Changes to protected files for layer B.** Recommended: approve the changes to `playwright.config.ts`, the `package.json` scripts, `.github/workflows/ci.yml` and a new `.github/workflows/visual-baselines.yml`. The new workflow commits reference images to the branch it is run on. It needs write access to the repository's contents in that workflow only, and it refuses to run on `main`.
