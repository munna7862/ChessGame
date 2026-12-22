# Test Cases Catalog — Phase 14 · Sprint 03: Dialogs and Touch

**Sprint:** `P14-S03`  
**Owner:** SDET Architect  
**Reference:** [P14-S03-dialogs-and-touch.md](../../planning/sprints/P14-S03-dialogs-and-touch.md)

---

## 1. Test Cases Matrix

| Test ID              | Tier               | Scenario & Expected Outcome                                                                                                                       |
| :------------------- | :----------------- | :------------------------------------------------------------------------------------------------------------------------------------------------ |
| **TC-P14S03-01**     | Tier 4             | A long press marks a square; a second one removes the mark.                                                                                       |
| **TC-P14S03-02**     | Tier 4             | Moving on after a long press draws an arrow, and the piece stays.                                                                                 |
| **TC-P14S03-03**     | Tier 4             | A completed tap clears the marks and still selects.                                                                                               |
| **TC-P14S03-04**     | Tier 4             | A drag, a second finger, a cancelled touch, or lifting beside the board draws nothing.                                                            |
| **TC-P14S02-06**     | Tier 6             | Extended: the dialogs' phone styles hang on the phone class too.                                                                                  |
| **TC-P14S03-E2E-01** | Tier 5             | Each of 13 dialogs fits upright and on its side, its last button can be reached, every control is at least 48 px and no button's name is cut off. |
| **TC-P14S03-E2E-02** | Tier 5             | The same sizes on every Settings tab.                                                                                                             |
| **TC-P14S03-E2E-03** | Tier 5             | The same sizes on the play screen, in the More menu and in the move list.                                                                         |
| **TC-P14S03-E2E-04** | Tier 5             | Promotion by touch, with the choice on the screen.                                                                                                |
| **TC-P14S03-E2E-05** | Tier 5             | Real touch input: a long press marks a square and draws an arrow; a tap clears them.                                                              |
| **TC-P14S03-E2E-06** | Tier 5             | Real touch input: a piece dragged at once moves, as before.                                                                                       |
| **TC-P14S03-E2E-07** | Tier 5             | A tap on the hint explains it.                                                                                                                    |
| **TC-P14S03-E2E-08** | Tier 5             | The coordinate trainer shows its whole board, upright and on its side.                                                                            |
| **TC-P14S02-E2E-02** | Tier 5             | Changed: taller review buttons leave squares of at least 34 px in review at 360×568 (37 before).                                                  |
| **TC-P14S03-VIS**    | Tier 5 (container) | Phone reference screenshots of the dialogs; every Windows reference unchanged.                                                                    |

## 2. Owner's Phone Check (CHK-P14-03)

An arrow, a promotion and three dialogs, with the script in the [Android packaging guide](../release/android_packaging_guide.md#3-trying-it-on-a-phone-chk-p14-01). **Not run yet.**
