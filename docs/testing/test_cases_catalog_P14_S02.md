# Test Cases Catalog — Phase 14 · Sprint 02: Phone Play Screen

**Sprint:** `P14-S02`  
**Owner:** SDET Architect  
**Reference:** [P14-S02-phone-play-screen.md](../../planning/sprints/P14-S02-phone-play-screen.md)

---

## 1. Test Cases Matrix

| Test ID                     | Tier               | Scenario & Expected Outcome                                                                                                                                                       |
| :-------------------------- | :----------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **TC-P14S02-01**            | Tier 4             | At phone size the header and the dock give way to the bottom bar; made wide again, the desktop layout returns with the same game.                                                 |
| **TC-P14S02-02**            | Tier 4             | The move strip lists the moves, marks the one shown, steps back and forward and ends at the live position.                                                                        |
| **TC-P14S02-03**            | Tier 4             | More holds every action that the bottom bar does not, none twice; it closes with Escape, its button and a tap beside it; the focus returns to More after a dialog opened from it. |
| **TC-P14S02-04**            | Tier 4             | A move chosen in the full list scrolls to the board on a phone and scrolls nothing on a desktop.                                                                                  |
| **TC-P14S02-05**            | Tier 4             | The status bar shows only for check, the end of a game and review; the turn is always there for screen readers.                                                                   |
| **TC-P14S02-06**            | Tier 6             | Every selector in `App.phone.css` starts at the phone class, and the Windows app's smallest window is above the phone sizes.                                                      |
| **TC-P14S02-E2E-01**        | Tier 5             | A new game fits one screen at seven sizes; the board takes the width upright and the height on its side.                                                                          |
| **TC-P14S02-E2E-02**        | Tier 5             | A 60-ply game and its review fit; the latest move shows in the strip.                                                                                                             |
| **TC-P14S02-E2E-03**        | Tier 5             | Computer vs Computer with the evaluation bar fits.                                                                                                                                |
| **TC-P14S02-E2E-04**        | Tier 5             | A puzzle and a drill fit, with squares of at least 40 px.                                                                                                                         |
| **TC-P14S02-E2E-05**        | Tier 5             | By touch: a game against the computer, a hint that does not resize the board, and Undo.                                                                                           |
| **TC-P14S02-E2E-06**        | Tier 5             | The strip's button shows the full list; choosing a move there returns to the board.                                                                                               |
| **TC-P14S02-E2E-07**        | Tier 5             | Turning the phone keeps the game and fits; a wide window has the Windows layout.                                                                                                  |
| **TC-P14S02-E2E-08**        | Tier 5             | An imported game with blindfold on fits at 360×800.                                                                                                                               |
| **TC-P14S01-E2E-01**        | Tier 5             | Changed: Settings and About open from the More menu.                                                                                                                              |
| **TC-P14S02-VIS**           | Tier 5 (container) | Seven phone reference screenshots; every Windows reference unchanged.                                                                                                             |
| **TC-P14S01-AND-01 to -04** | Emulator           | Sprint 1's smoke test on the new screen.                                                                                                                                          |

## 2. Owner's Phone Check (CHK-P14-02)

Part of the script in the [Android packaging guide](../release/android_packaging_guide.md#3-trying-it-on-a-phone-chk-p14-01): a game upright and on its side. **Not run yet.**

## 3. Notes

- The layout guards measure positions in the page, so they need no reference images. No skips, no real-time sleeps, no weakened assertions.
