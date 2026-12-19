# Test Cases Catalog — Phase 13 · Sprint 31: Computer vs Computer

**Sprint:** `P13-S31` (`claude/youthful-wright-27iijc`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S31-computer-vs-computer.md`

---

## 1. Test Cases Matrix

| Test ID              | Tier                | Scenario & Expected Outcome                                                                                                                   | Location                                                  |
| :------------------- | :------------------ | :-------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------- |
| **TC-P13S31-01**     | Tier 1 (Vitest)     | `engine_vs_engine` resolves to two engine players with their own difficulties, default names, and the board facing White.                     | `src/features/game/__tests__/computerVsComputer.test.tsx` |
| **TC-P13S31-02**     | Tier 1              | A v1.1.0 snapshot (`human_vs_human`, `human_vs_engine`) still parses. An `engine_vs_engine` snapshot round-trips. An unknown mode is refused. | same                                                      |
| **TC-P13S31-03**     | Tier 3 (Vitest)     | With two engines and the mock bridge, each side searches at its own skill level and the game plays on to checkmate from the golden FEN.       | `src/features/engine/__tests__/useEngineOpponent.test.ts` |
| **TC-P13S31-04**     | Tier 3              | `paused` starts no search, cancels a running one and never commits its result. Resuming searches the same position.                           | same                                                      |
| **TC-P13S31-05**     | Tier 3              | With fake timers, no move is played before `moveDelayMs` has passed since the last move. A new delay applies from the next move.              | same                                                      |
| **TC-P13S31-06**     | Tier 3              | A search that ends after a new game, after game over or after a pause commits nothing.                                                        | same                                                      |
| **TC-P13S31-07**     | Tier 4 (Component)  | The dialog shows the third card, a difficulty picker per side and no colour choice. Other modes' fields are unchanged.                        | `src/features/game/__tests__/computerVsComputer.test.tsx` |
| **TC-P13S31-08**     | Tier 4              | The playback bar appears only in this mode. Pause/Resume toggles and pauses the clocks. Speed choices are Fast, Normal, Slow.                 | same                                                      |
| **TC-P13S31-09**     | Tier 4              | Board input is off. Undo, hint, resign and draw offer are hidden. Stepping through moves works while paused.                                  | same                                                      |
| **TC-P13S31-10**     | Tier 4              | A recovered Computer vs Computer game is labelled as such and starts paused.                                                                  | same                                                      |
| **TC-P13S31-11**     | Tier 4              | After an engine error, "Continue as two players" makes both sides human and enables the board.                                                | same                                                      |
| **TC-P13S31-E2E-01** | Tier 5 (Playwright) | With the mock engine, start Computer vs Computer, pause, check no move is played, resume, play to the end and export a PGN with both names.   | `tests/e2e/computer-vs-computer.spec.ts`                  |

---

## 2. Golden FEN Fixtures

- **Back-rank mate (existing fixture, `TC-STATUS-06`):** `6k1/5ppp/4R3/8/8/8/8/6K1 w - - 0 1`. The mock engine answers `e6e8` (`Re8#`), so the game ends after one engine move.
- **Both sides move:** the same fixture plus a black knight, Black to move (`6k1/5ppp/4R3/8/8/8/8/n5K1 b - - 0 1`). The mock answers `a1b3` for Black, which leaves the back rank as it was, then `e6e8` (`Re8#`) for White, so each side plays at its own skill level before mate.

---

## 3. Notes

- No skips, no real-time sleeps (fake timers for the move delay), no weakened assertions.
- Existing Human vs Human and Human vs Computer tests must pass unchanged. That is the regression check.
