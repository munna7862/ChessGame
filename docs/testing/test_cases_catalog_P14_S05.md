# Test Cases Catalog — Phase 14 · Sprint 05: Mobile Quality Gate

**Sprint:** `P14-S05`  
**Owner:** SDET Architect  
**Reference:** [P14-S05-mobile-quality-gate.md](../../planning/sprints/P14-S05-mobile-quality-gate.md)

---

## 1. Test Cases Matrix

| Test ID              | Tier     | Scenario & Expected Outcome                                                                                                                                                                                                |
| :------------------- | :------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **TC-P14S05-01**     | Tier 4   | A move is spoken with its piece and squares, and with capture, promotion, castling, check and checkmate; the player's own promotion too.                                                                                   |
| **TC-P14S05-02**     | Tier 4   | The computer's move is spoken, also when it ends a review; a move that comes back after Undo and an imported game's last move are not.                                                                                     |
| **TC-P14S05-03**     | Tier 4   | In the phone app nothing speaks of keys or a desktop, in a wide window too, and an export and the library name the place as ChessForge.                                                                                    |
| **TC-P14S05-04**     | Tier 3   | The long test notes and stores every minute, and says whether it finished, was stopped, failed, was ended by the phone or was paused by it; closing the page ends its engine; the last result can be shown again.          |
| **TC-P14S05-05**     | Tier 6   | The battery plugin is in the test app's sources only, and the emulator job covers the oldest and newest Android.                                                                                                           |
| **TC-P14S05-E2E-01** | Tier 5   | A whole game by touch: New Game, moves, checkmate, a result with its name and the focus in it, and the game in the library.                                                                                                |
| **TC-P14S05-E2E-02** | Tier 5   | In eight windows one after another (upright, on its side, two halves of a split screen, unfolded both ways, folded) the chosen piece stays chosen, what is drawn on a square is that square, and the touch plays the move. |
| **TC-P14S05-E2E-03** | Tier 5   | At 412×400, 422×390 and 360×330 the board, both players with clocks and the buttons are in sight and apart.                                                                                                                |
| **TC-P14S05-E2E-04** | Tier 5   | With text at 130% the play screen with a long game and clocks fits at three sizes, and no word leaves its button; the menu too.                                                                                            |
| **TC-P14S05-E2E-05** | Tier 5   | The same for every dialog, with its last button in reach.                                                                                                                                                                  |
| **TC-P14S05-E2E-06** | Tier 5   | In every dialog each control has a name, and no name or hint speaks of keys, clicking or a desktop.                                                                                                                        |
| **TC-P14S05-E2E-07** | Tier 5   | The same for the play screen, a review, the menu and a promotion.                                                                                                                                                          |
| **TC-P14S05-E2E-08** | Tier 5   | With clicks alone, as TalkBack sends them, a move is played, and both sides' moves are spoken.                                                                                                                             |
| **TC-P14S05-E2E-09** | Tier 5   | In half of a split screen an engine error leaves the buttons free, and it can be answered.                                                                                                                                 |
| **TC-P14S05-AND-01** | Emulator | Turned on its side and back, the page has the new shape, the board and buttons fit, and touches play moves.                                                                                                                |
| **TC-P14S05-AND-02** | Emulator | The same as an unfolded phone and as half of a split screen.                                                                                                                                                               |
| **TC-P14S05-AND-03** | Emulator | Text at 130%: changing it during a game keeps the game; after a new start the text is larger and the board and buttons fit.                                                                                                |
| **TC-P14S05-AND-04** | Emulator | A game to checkmate shows its result.                                                                                                                                                                                      |
| **TC-P14S05-AND-05** | Emulator | On Android 8, whose WebView is too old, the app says what to update.                                                                                                                                                       |
| **TC-P14S05-AND-06** | Emulator | The test app's long test starts and shows the phone's battery and free memory.                                                                                                                                             |

AND-01 to -04 and all earlier emulator tests run on Android 16 with both packages, and on Android 13 with the test app, where the test fails if the WebView is not version 109. AND-06 runs with the test app. All `phone-*.spec.ts` run in the `phone` project.

**Text at 130% in a browser** is made by enlarging every element's font by 1.3, which is what Android's setting does in a WebView. AND-03 uses the real setting.

## 2. Owner's Phone Check (CHK-P14-05)

The long test in the [Android packaging guide](../release/android_packaging_guide.md#4-the-long-test-chk-p14-05). **Not run yet.**
