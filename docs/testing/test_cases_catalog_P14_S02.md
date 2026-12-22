# Test Cases Catalog — Phase 14 · Sprint 02: Phone Play Screen

**Sprint:** `P14-S02`  
**Owner:** SDET Architect  
**Reference:** [P14-S02-phone-play-screen.md](../../planning/sprints/P14-S02-phone-play-screen.md)

---

## 1. Test Cases Matrix

| Test ID                     | Tier               | Scenario & Expected Outcome                                                                                                                                                                                          |
| :-------------------------- | :----------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **TC-P14S02-01**            | Tier 4             | At phone size the header and the dock give way to the bottom bar; made wide again, the desktop layout returns with the same game.                                                                                    |
| **TC-P14S02-02**            | Tier 4             | The move strip lists the moves, marks the one shown, steps back and forward and ends at the live position; in a side line, the move that it replaces stays marked.                                                   |
| **TC-P14S02-03**            | Tier 4             | More holds every action that the bottom bar does not, none twice, also when Flip takes Hint's place; it closes with Escape, its button and a tap beside it; the focus returns to More after a dialog opened from it. |
| **TC-P14S02-04**            | Tier 4             | A move tapped in the full list brings the board and the focus back on a phone, the list's own steps do not, and a desktop scrolls nothing.                                                                           |
| **TC-P14S02-05**            | Tier 4             | The status bar shows only for the end of a game and review; a check shows on the player's panel; the turn is always there for screen readers.                                                                        |
| **TC-P14S02-06**            | Tier 6             | Every selector in `App.phone.css` starts at the phone class; the Windows app's smallest window is above the phone sizes, and the Windows app never gets the phone layout.                                            |
| **TC-P14S02-07**            | Tier 4             | While More is open, the game's shortcuts do nothing and Escape only closes the menu; it gives way to a result and does not come back after a change of layout.                                                       |
| **TC-P14S02-E2E-01**        | Tier 5             | A new game fits one screen at seven sizes; the board takes the width upright and the height on its side.                                                                                                             |
| **TC-P14S02-E2E-02**        | Tier 5             | A 60-ply game and its review fit; the latest move shows in the strip.                                                                                                                                                |
| **TC-P14S02-E2E-03**        | Tier 5             | Computer vs Computer with the evaluation bar fits.                                                                                                                                                                   |
| **TC-P14S02-E2E-04**        | Tier 5             | A puzzle and a drill fit, with squares of at least 39 px, the board's border not counted.                                                                                                                            |
| **TC-P14S02-E2E-05**        | Tier 5             | By touch: a game against the computer, a hint that does not resize the board, and Undo.                                                                                                                              |
| **TC-P14S02-E2E-06**        | Tier 5             | The strip's button shows the full list; choosing a move there returns to the board.                                                                                                                                  |
| **TC-P14S02-E2E-07**        | Tier 5             | Turning the phone keeps the game and fits; a wide window has the Windows layout.                                                                                                                                     |
| **TC-P14S02-E2E-08**        | Tier 5             | An imported game played blindfold fits at 360×800.                                                                                                                                                                   |
| **TC-P14S02-E2E-09**        | Tier 5             | A running clock fits its panel at 360×568.                                                                                                                                                                           |
| **TC-P14S02-E2E-10**        | Tier 5             | A library game in review with three engine lines and the evaluation bar fits at three sizes, with squares of at least 30 px.                                                                                         |
| **TC-P14S02-E2E-11**        | Tier 5             | An engine error's three answers are on the first screen at three sizes; after one, the game fits as before.                                                                                                          |
| **TC-P14S02-E2E-12**        | Tier 5             | A panel with a dozen captures, a clock and a thinking computer keeps every part inside at 360×568.                                                                                                                   |
| **TC-P14S02-E2E-13**        | Tier 5             | A check does not move the board.                                                                                                                                                                                     |
| **TC-P14S02-E2E-14**        | Tier 5             | Four turns against the computer with a clock: neither the page nor any part of the first screen moves in any frame, at three sizes.                                                                                  |
| **TC-P14S01-E2E-01**        | Tier 5             | Changed: Settings and About open from the More menu.                                                                                                                                                                 |
| **TC-P14S02-VIS**           | Tier 5 (container) | Seven phone reference screenshots; every Windows reference unchanged.                                                                                                                                                |
| **TC-P14S01-AND-01 to -04** | Emulator           | Sprint 1's smoke test on the new screen.                                                                                                                                                                             |

## 2. Owner's Phone Check (CHK-P14-02)

Part of the script in the [Android packaging guide](../release/android_packaging_guide.md#3-trying-it-on-a-phone-chk-p14-01): a game upright and on its side. **Not run yet.**

## 3. Notes

- The layout guards measure positions in the page, so they need no reference images. No skips, no real-time sleeps, no weakened assertions.
