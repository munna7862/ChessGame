# Test Cases Catalog — Phase 12 · Sprint 04: Move History Replay Scrubbing & Toast Feedback

**Sprint:** `P12-S04` (`claude/p12-s04-move-review-scrubbing-and-toasts`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P12-S04-move-review-scrubbing-and-toasts.md`

---

## 1. Test Cases Matrix

| Test ID                   | Tier                 | Category                     | Scenario & Expected Outcome                                                                                                                                     | Location                                                  |
| :------------------------ | :------------------- | :--------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------- |
| **TC-P12S04-01 / 01b**    | Tier 1 (Vitest)      | Ply snapshot: start position | `derivePositionAtPly(history, fen, -1)` returns the starting position with no last move; empty history falls back to the start FEN.                             | `src/features/game/__tests__/derivePositionAtPly.test.ts` |
| **TC-P12S04-02**          | Tier 1               | Ply snapshot: captures       | Mid-game ply reproduces the exact `afterFen`, side to move and capture-flagged last-move highlight.                                                             | same                                                      |
| **TC-P12S04-03**          | Tier 1               | Ply snapshot: special moves  | En passant ply removes the captured pawn; castling ply shows king `g1` and rook `f1`.                                                                           | same                                                      |
| **TC-P12S04-04**          | Tier 1               | Ply snapshot: promotion      | Promotion ply shows the promoted queen; ply -1 shows the custom starting FEN.                                                                                   | same                                                      |
| **TC-P12S04-05**          | Tier 1               | Custom FEN & check square    | Custom-FEN games start from that FEN; a checking ply reports the checked king's square.                                                                         | same                                                      |
| **TC-P12S04-06**          | Tier 1               | Clamping & immutability      | Out-of-range and non-integer indices clamp to `[-1, len-1]`; frozen history is never mutated.                                                                   | same                                                      |
| **TC-P12S04-07**          | Tier 4 (RTL)         | Transport visibility & state | Transport toolbar renders only with `onSelectMove`; at live, `>` and `>\|` are disabled.                                                                        | `src/features/game/__tests__/MoveHistoryReview.test.tsx`  |
| **TC-P12S04-08**          | Tier 4               | Transport buttons            | `\|<` requests ply -1, `<` previous ply, `>` next ply, `>\|` and stepping onto the last ply call `onJumpToLive`; the reviewed cell has `aria-current="step"`.   | same                                                      |
| **TC-P12S04-09**          | Tier 4               | Keyboard scrubbing           | `ArrowLeft` / `ArrowRight` / `Home` / `End` inside the move list scrub; forward keys are inert at live.                                                         | same                                                      |
| **TC-P12S04-10**          | Tier 4               | SAN cell selection           | Clicking any SAN cell requests that ply.                                                                                                                        | same                                                      |
| **TC-P12S04-11 – 15**     | Tier 4 (fake timers) | Toast system                 | Polite live region mounted up front; auto-dismiss at exact duration; manual close; custom duration and stack cap; reduced-motion class; no-op outside provider. | `src/components/__tests__/Toast.test.tsx`                 |
| **TC-P12S04-16**          | Tier 4 (App)         | Historical preview           | Selecting a past move shows that ply's pieces and the `Reviewing ply N of M` indicator; `\|<` shows the start position.                                         | `MoveHistoryReview.test.tsx`                              |
| **TC-P12S04-17**          | Tier 4 (App)         | Read-only guard              | While reviewing, the board is `aria-disabled` and move attempts do not change the live game.                                                                    | same                                                      |
| **TC-P12S04-18**          | Tier 4 (App)         | Jump to Live                 | `Jump to Live` restores the authoritative position and re-enables input.                                                                                        | same                                                      |
| **TC-P12S04-19**          | Tier 4 (App)         | Deterministic reset          | Undo during review returns to live (history change invalidates the review).                                                                                     | same                                                      |
| **TC-P12S04-20**          | Tier 4 (App)         | Board flipped toast          | Flip shows `Board flipped to Black`, auto-dismissed under fake timers.                                                                                          | same                                                      |
| **TC-P12S04-21 – 23**     | Tier 4               | Action toasts                | Copy FEN, Copy PGN and PGN download announce toasts; a failed copy shows none.                                                                                  | `src/features/game/__tests__/actionToasts.test.tsx`       |
| **TC-P12S04-E2E-01 – 03** | Tier 5 (Playwright)  | E2E scrubbing & toast        | Transport scrubbing + Jump to Live, keyboard scrubbing in the move list, and a flip toast that does not move the board.                                         | `tests/e2e/move-review-and-toasts.spec.ts`                |

---

## 2. Invariants & Guardrails

1. **Live state is authoritative:** review never calls `GameSessionController`; the preview position is rebuilt from `Move.afterFen` through `createChessAdapter`.
2. **Deterministic exit from review:** the review is keyed to `session id | move count | latest afterFen`; any new move, undo, import, FEN load or reset invalidates it without effects or timers.
3. **Auto-jump notice:** if a new move lands (e.g. the engine replies) during review, the board returns to live with an announcement and an info toast.
4. **No layout shift:** the review indicator replaces the last-move pill in the existing status bar; toasts are `position: fixed`.
5. **Zero real-time sleeps:** all toast tests use `vi.useFakeTimers()`.
