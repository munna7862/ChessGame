# Test Cases Catalog — Phase 13 · Sprint 05: Blindfold Mode

**Sprint:** `P13-S05` (`claude/p13-s05-blindfold-mode`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S05-blindfold-mode.md` (v1.1 backlog `BL-1109`, part B)

---

## 1. Test Cases Matrix

| Test ID              | Tier                | Scenario & Expected Outcome                                                                            | Location                                                         |
| :------------------- | :------------------ | :----------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------- |
| **TC-P13S05-01**     | Tier 4 (RTL hook)   | The mode starts off and toggles on and off.                                                            | `src/features/blindfold/__tests__/useBlindfold.test.tsx`         |
| **TC-P13S05-02**     | Tier 4              | Peek shows pieces only while held, and only when the mode is on.                                       | same                                                             |
| **TC-P13S05-03**     | Tier 4              | Turning the mode off clears a peek; turning it back on hides again.                                    | same                                                             |
| **TC-P13S05-04**     | Tier 4 (RTL)        | The bar says the pieces are hidden, or that the player is peeking; Peek reports its pressed state.     | `src/features/blindfold/__tests__/BlindfoldBar.test.tsx`         |
| **TC-P13S05-05**     | Tier 4              | Primary-button press peeks; right button ignored; release, leave and cancel stop.                      | same                                                             |
| **TC-P13S05-06**     | Tier 4              | Space or Enter held on Peek peeks, key repeat ignored, blur stops; other keys do nothing.              | same                                                             |
| **TC-P13S05-07**     | Tier 4              | Show pieces turns the mode off.                                                                        | same                                                             |
| **TC-P13S05-08**     | Tier 4 (App)        | The dock toggle hides pieces and shows the bar; Peek shows them while held; Show pieces ends the mode. | `src/features/blindfold/__tests__/blindfoldIntegration.test.tsx` |
| **TC-P13S05-09**     | Tier 4              | A move plays with pieces hidden, and squares keep their piece names for screen readers.                | same                                                             |
| **TC-P13S05-10**     | Tier 4              | The mode is not saved: a new launch shows the pieces.                                                  | same                                                             |
| **TC-P13S05-E2E-01** | Tier 5 (Playwright) | Pieces compute as hidden, e2–e4 plays, Peek shows them while the mouse is held, Show pieces restores.  | `tests/e2e/blindfold-mode.spec.ts`                               |
| **TC-P13S05-E2E-02** | Tier 5              | At 1200×800 the bar sits above the board with no horizontal overflow.                                  | same                                                             |

---

## 2. Notes

- jsdom has no `PointerEvent`, so the bar treats a missing `button` as the primary button; the right-button case is tested by setting `button` on the event directly.
