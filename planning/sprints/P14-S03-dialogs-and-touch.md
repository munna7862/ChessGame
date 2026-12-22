# Phase 14 · Sprint 03: Dialogs and Touch

**Status:** Approved by the owner on 2026-12-22 with [Phase 14](../phases/14-phase-android-app.md).

## Sprint Objective

Make every dialog usable and every control finger-sized on a phone, and give touch what the right mouse button does on Windows. The Windows app does not change.

## Current State (verified on Sprint 2's branch)

- Most buttons in dialogs are 24 to 36 px. Android's guidance is 48.
- Several dialogs scroll as a whole, so their buttons are out of sight at 360×640, and the game library is a table of ten columns.
- Arrows and marks need the right mouse button. A finger that rests on a piece picks it up.

## Scope

1. **Size:** every button, field and switch is at least 48 px wide and high on a phone. A checkbox counts with its label. Exceptions: the squares of the main board and the coordinate trainer (at least 40 px at 360 px wide, less when bars are shown beside the board or the phone is on its side) the width of a move in running text, and the dots on the advantage graph, whose moves are also in the list below it.
2. **Large dialogs** fill the screen, with the title and the buttons fixed and the middle scrolling. Questions and results stay cards.
3. **The library** lists each game as a card.
4. **Text in fields** is 16 px, so Android does not zoom in when a field is chosen.
5. **Long press** (400 ms) marks a square, and again removes the mark. Moving on to another square draws an arrow. The piece stays where it is. A completed tap clears the marks and still selects.
6. **A tap on the hint** explains it, and no visible text on a phone names a key. The names that a screen reader hears follow in Sprint 5.

## Out of Scope

- The back button, sharing and the clipboard (Sprint 4)
- TalkBack and larger system text (Sprint 5)

## Expected Files

- New: `src/App.phone-dialogs.css`, `src/features/board/useTouchMarks.ts` and its test, `tests/e2e/phone-touch.spec.ts`, `tests/e2e/helpers/touch.ts`
- Changed: `Board.tsx`, `annotations.ts`, `useBoardAnnotations.ts`, `App.phone.css`, `phone.visual.ts` with more reference images

## Acceptance Criteria

**Merge gate:**

- [ ] Every dialog fits 360×640 and 640×360, its last button can be reached, and no control in it is smaller than 48 px or has its name cut off.
- [ ] The same sizes hold on the play screen, in the More menu and in the move list.
- [ ] Marks and arrows can be drawn and cleared by touch, and a piece dragged at once moves as before.
- [ ] Every Windows reference screenshot matches without being retaken.
- [ ] Independent review done, findings fixed, all gates green.

**Phone gate (owner, before v1.5.0):** the owner draws an arrow, promotes a pawn and opens three dialogs, and says what is hard to hit.

## Effort

2 to 3 hours for us, 15 minutes for the owner.
