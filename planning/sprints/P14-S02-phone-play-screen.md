# Phase 14 · Sprint 02: Phone Play Screen

**Status:** Approved by the owner on 2026-12-22 with [Phase 14](../phases/14-phase-android-app.md).

## Sprint Objective

Put a whole game on one phone screen: the board, both players and clocks, the moves, and New Game, Undo and Hint, without scrolling, upright and on its side. The Windows app does not change.

## Current State (verified on Sprint 1's branch)

- The page is as wide as the phone, but about 1,050 px long: the move list and most buttons need scrolling, and on its side the board (257 px) runs off the bottom.
- The desktop puts the board and the players in `.board-section` and everything else in `.sidebar-section`, one below the other up to 1024 px.
- Nothing in the app knows the size of the window; only style sheets do.
- **Owner's phone, 2026-12-22, Sprint 1's test app:** it works, but the screen moves up and down as the turns change. Measured in Chromium at 360×640 to 412×860: the line above the board ("White to move", the last move, the chosen square) takes a second row when a piece is chosen and when the computer has moved, which pushes the board 28 px down and back, up to twice a turn. The phone layout has no such line during play.

## Scope

1. **`usePhoneLayout()`:** true up to 720 px wide or 500 px high. The Windows app's smallest window is 800×600, so it never applies there. It follows rotation. Every phone style hangs on one class that only this hook sets.
2. **The first screen** is exactly the window's height. The board takes the full width, and gives way when a bar needs room. On its side, the board takes the full height on the left and the rest stands beside it.
3. **No header.** Settings, About and the version move to the menu.
4. **Move strip** under the board: the moves as running text, a step back and forward, and a button to the full list. It shows one line on a short phone and more on a tall one. It shares its stepping rules with the desktop's move list (`useMoveNavigation`).
5. **Bottom bar:** New Game, Undo, Hint (Flip when there is no hint) and More. **More** is a sheet with the desktop's other buttons (`GameActionDock`, not a copy of it), Settings and About.
6. **Below the first screen:** the full move list and the game analysis. Choosing a move there brings the board back.
7. **The bars that come and go** (error, puzzle, drill, Computer vs Computer, library game, blindfold, review, side line, engine lines) stand on the first screen. In a puzzle or a drill the players' panels are left out, because the bar says who plays. The hint card lies over the moves, so the board does not jump when a hint arrives, and a check shows on the player's panel instead of a bar. An engine error lies over the board until it is answered. On a short phone, studying a game with engine lines leaves the players' panels out.

## Out of Scope

- The size of buttons inside dialogs, dialogs' own layout, long press, and hiding what needs a keyboard (Sprint 3)
- The back button (Sprint 4)
- Tablets: they keep today's layout for their width

## Expected Files

- New: `src/hooks/usePhoneLayout.ts`, `src/App.phone.css`, `MoveStrip`, `PhoneActionBar`, `PhoneMenu` and `useMoveNavigation` in `src/features/game/`, `src/test/phoneLayout.test.tsx`, `tests/e2e/phone-layout.spec.ts`, `tests/e2e/visual/phone.visual.ts` with its reference images
- Changed: `App.tsx`, `GameActionDock.tsx`, `MoveHistoryPanel.tsx`, `phone-header.spec.ts`, `scripts/android/smoke.mjs`, the packaging guide

## Acceptance Criteria

**Merge gate:**

- [ ] At 360×568, 360×640, 360×800, 412×915, 673×841, 640×360 and 844×390 a new game, a 60-ply game, its review, Computer vs Computer with the evaluation bar, a puzzle and a drill fit one screen, with nothing over anything else.
- [ ] Nothing on the first screen moves while turns are played.
- [ ] A new game's board takes the phone's width upright and its height on its side.
- [ ] Everything the desktop's dock and header offer can be reached, except the keyboard shortcuts.
- [ ] Every Windows reference screenshot matches without being retaken.
- [ ] Both APKs pass the emulator test with the new screen.
- [ ] Independent review done, findings fixed, all gates green.

**Phone gate (owner, before v1.5.0):** the owner plays a game upright and on its side with one hand and says what is hard to reach or read.

## Effort

2 to 3 hours for us, 15 minutes for the owner.
