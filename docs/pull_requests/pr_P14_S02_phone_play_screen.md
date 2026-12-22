# Pull Request: Phase 14 · Sprint 02 — Phone Play Screen

**Branch:** `claude/p14-s02-phone-play-screen` → `main`  
**Plan:** [P14-S02](../../planning/sprints/P14-S02-phone-play-screen.md)  
**Catalog:** [test_cases_catalog_P14_S02.md](../testing/test_cases_catalog_P14_S02.md)  
**Coordination:** Claim 43 on #69

---

## Summary

- **One screen:** board, players, clocks, moves and the main buttons fit without scrolling at seven phone sizes, upright and on its side. The board takes the phone's width, or its height on its side.
- **Move strip, bottom bar and More menu** replace the header and the dock on a phone. More reuses `GameActionDock`, so an action added there reaches both layouts.
- **The Windows app is unchanged:** the phone layout starts below its smallest window, and every phone style hangs on one class.
- **`useMoveNavigation`** now holds the stepping rules that were inside `MoveHistoryPanel`; the panel behaves as before.

## Review Log

**Independent review (2026-12-22, `44ee93e`)** by a separate Claude reviewer that did not write the code and was given only the branch and the plan: nothing blocking, 8 non-blocking, 7 suggestions.

- [Reviewer] -> [SDE]: NON-BLOCKING - The game's shortcuts stayed active behind the More menu, and Escape did two things. **Fixed** (TC-P14S02-07).
- [Reviewer] -> [SDE]: NON-BLOCKING - The menu came back by itself after the layout changed, and covered a result that arrived while it was open. **Fixed** (TC-P14S02-07).
- [Reviewer] -> [SDE]: NON-BLOCKING - Engine lines with a second bar did not fit, the engine error had no phone styles, and no test covered either. **Fixed**: the lines shrink first; the error lies over the board (E2E-10, E2E-11).
- [Reviewer] -> [SDE]: NON-BLOCKING - Every check moved the board under the finger. **Fixed**: a check shows on the player's panel and the board (E2E-13).
- [Reviewer] -> [SDE]: NON-BLOCKING - Captures, a clock and "Thinking..." overflowed a panel. **Fixed**: a dot, smaller pieces and avatar (E2E-12).
- [Reviewer] -> [SDE]: NON-BLOCKING - In a side line the strip lost its place and could jump to the first move. **Fixed**: the move that the line replaces stays marked and in view.
- [Reviewer] -> [SDE]: NON-BLOCKING - The full list's own steps left the list, side-line steps did not. **Fixed**: only tapping a move brings the board back.
- [Reviewer] -> [SDET]: NON-BLOCKING - Catalog and tests differed in four places. **Fixed**; Flip is no longer in two places, and squares are measured without the board's border.
- [Reviewer] -> [SDE]: SUGGESTIONS - Taken: the evaluation bar's width on wide phones, the focus follows to the list and back, the bottom bar's role, the reason for a disabled Hint, the colour of an active Hint, the strip's smooth scrolling, no phone layout inside the Windows app whatever its text size, the note on folding phones, the header's unused wrap rule. Review buttons grow in Sprint 3.
- [Reviewer] -> [SDE]: SUGGESTION - A tall hint card can cover part of the lower player's panel on a tall phone. **Kept**: it closes with one tap, and moving the board would be worse.

## Verification

| Gate                          | Where | Result                                                                                                                                                                                                                |
| :---------------------------- | :---- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Format, lint, typecheck, unit | Local | Pass (Node 22)                                                                                                                                                                                                        |
| Phone tests without retries   | CI    | Pass on the head before this record: all of `tests/e2e/phone-*`                                                                                                                                                       |
| Screenshots                   | CI    | Phone references taken and looked at one by one; no Windows reference changed                                                                                                                                         |
| Emulator                      | CI    | Plays its move on both packages. Twice the emulator itself was at fault, a launcher that stopped responding and a service that had not started; the test now waits for both, and still fails on the app's own trouble |

**Owner's first trial (2026-12-22, Sprint 1's build):** works, but the screen moved with every turn. Reproduced and removed here (TC-P14S02-E2E-14). **CHK-P14-02: not run yet**, and it does not hold this merge.
