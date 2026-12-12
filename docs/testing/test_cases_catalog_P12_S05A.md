# Test Cases Catalog — Phase 12 · Sprint 05 (Part A): Board Tactical Arrows & Square Highlights

**Sprint:** `P12-S05` part A (`claude/p12-s05a-board-annotations`). Part B (evaluation bar) ships separately.  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P12-S05-board-arrows-and-eval-bar.md` (task 1, `BL-1108`)

---

## 1. Test Cases Matrix

| Test ID                    | Tier                | Scenario & Expected Outcome                                                                                             | Location                                                 |
| :------------------------- | :------------------ | :---------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------- |
| **TC-P12S05A-01**          | Tier 1 (Vitest)     | Modifier colours: none = green, Shift = red, Alt = amber, Ctrl/Cmd = cyan, priority Shift > Alt > Ctrl.                 | `src/features/board/__tests__/annotations.test.ts`       |
| **TC-P12S05A-02**          | Tier 1              | Highlight toggle adds, recolours with a different colour, removes with the same colour; inputs are not mutated.         | same                                                     |
| **TC-P12S05A-03**          | Tier 1              | Arrow toggle is direction-aware, recolours, removes, and ignores same-square arrows.                                    | same                                                     |
| **TC-P12S05A-04**          | Tier 1              | Square centres in board units follow orientation (`a1` bottom-left for White, top-right for Black).                     | same                                                     |
| **TC-P12S05A-05**          | Tier 1              | Arrow geometry is a 7-point tapered polygon whose tip stops short of the target centre; flipped orientation mirrors it. | same                                                     |
| **TC-P12S05A-06**          | Tier 4 (RTL)        | Right-click toggles a square highlight; Shift/Alt/Ctrl select red/amber/cyan.                                           | `src/features/board/__tests__/BoardAnnotations.test.tsx` |
| **TC-P12S05A-07**          | Tier 4              | Right-drag between two squares toggles an arrow.                                                                        | same                                                     |
| **TC-P12S05A-08**          | Tier 4              | Left-click on the board clears annotations and still performs the normal square click.                                  | same                                                     |
| **TC-P12S05A-09**          | Tier 4              | Escape clears annotations regardless of focus.                                                                          | same                                                     |
| **TC-P12S05A-10**          | Tier 4              | Flipping orientation keeps annotations on the same squares (coordinates mirror).                                        | same                                                     |
| **TC-P12S05A-11**          | Tier 4              | Annotations reset when the position (FEN) changes; the browser context menu is suppressed on the board.                 | same                                                     |
| **TC-P12S05A-12**          | Tier 4              | Annotations work on a disabled board (engine turn, history review) without proposing moves; overlay is `aria-hidden`.   | same                                                     |
| **TC-P12S05A-E2E-01 – 02** | Tier 5 (Playwright) | Real right-click / right-drag in Chromium, left-click and Escape clearing, reset after a move.                          | `tests/e2e/board-annotations.spec.ts`                    |

---

## 2. Invariants & Guardrails

1. **UI-only:** annotations live in `Board` component state; no domain, persistence, engine or IPC involvement.
2. **Keyed to the position:** state is keyed to `position.fen`, so moves, undo, reset and history review clear annotations without effects.
3. **No interference with play:** right-button gestures never start a drag or call `onSquareClick` / `onPieceDrop`; left-button behaviour is unchanged.
4. **Accessibility:** the SVG overlay is `pointer-events: none` and `aria-hidden`; forced-colors mode uses system `Highlight`.
