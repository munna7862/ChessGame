# Pull Request: Phase 12 · Sprint 03 — Tactile Board Interaction, Drag-and-Drop & Piece Transitions

**Branch:** `feature/p12-s03-tactile-board-and-drag-drop` → `main`  
**Phase / Sprint:** Phase 12 · Sprint 03 (`P12-S03`)  
**Catalog Reference:** [test_cases_catalog_P12_S03.md](file:///c:/Workspace/ChessGame/docs/testing/test_cases_catalog_P12_S03.md)

---

## Summary

Upgraded the ChessForge chessboard interaction model with smooth pointer drag-and-drop, directional piece arrival transitions, an optional framed outer coordinate bezel, and a square-anchored pawn promotion picker:

1. **Pointer Drag-and-Drop ([Board.tsx](file:///c:/Workspace/ChessGame/src/features/board/Board.tsx), [Square.tsx](file:///c:/Workspace/ChessGame/src/features/board/Square.tsx), [useBoardInteraction.ts](file:///c:/Workspace/ChessGame/src/features/board/useBoardInteraction.ts)):**
   - Added pointer-event tracking (`pointerdown` + `window` `pointermove`/`pointerup`/`pointercancel`) with a `> 4px` movement threshold so click-to-move and keyboard navigation remain unaffected.
   - Renders a cursor-following drag ghost (`board-drag-ghost`), dims the origin square (`is-drag-origin`), highlights the hovered square (`is-drag-hover`), commits legal moves/captures/promotions via `handlePieceDrop`, and snaps back cleanly on illegal or off-board drops.
2. **Directional Piece Arrival Transitions ([coordinates.ts](file:///c:/Workspace/ChessGame/src/features/board/coordinates.ts), [Board.css](file:///c:/Workspace/ChessGame/src/features/board/Board.css)):**
   - Added `getMoveDeltaInSquares` computing `--move-from-x` / `--move-from-y` transforms from `lastMove.from` to `lastMove.to` for click, keyboard, and engine moves, automatically skipped for drag drops (`viaDrag`) and `reducedMotion`.
3. **Framed Outer Coordinate Bezel (`coordinateStyle: "inside" | "framed"`):**
   - Added `CoordinateStyleSchema` (default `"inside"`) in [schema.ts](file:///c:/Workspace/ChessGame/src/domain/persistence/schema.ts), wired through `settingsValidation.ts`, `SettingsService.ts`, `SettingsContext.tsx`, and [GameplaySettingsSection.tsx](file:///c:/Workspace/ChessGame/src/features/settings/components/GameplaySettingsSection.tsx).
   - Renders rank and file rails outside the strict `1:1` 64-square grid inside `.chess-board-frame` while preserving `1200×800` zero-scroll viewport fit.
4. **Square-Anchored Promotion Picker ([PromotionDialog.tsx](file:///c:/Workspace/ChessGame/src/features/board/PromotionDialog.tsx), [PromotionDialog.css](file:///c:/Workspace/ChessGame/src/features/board/PromotionDialog.css)):**
   - Anchors the promotion card vertically (`top` vs `bottom`) and horizontally (`left` vs `right` per file column and orientation) while keeping Arrow, `Q/R/B/N`, `1-4`, and `Escape` keyboard support intact.

---

## Automated Verification & Quality Gates

- `npm run format:check`: **PASS**
- `npm run lint`: **PASS** (0 errors, 0 warnings)
- `npm run typecheck`: **PASS** (0 errors)
- `npm test`: **PASS** (128 test files / 1,046 tests passed, 0 failures, 0 skips — includes [BoardDragDropAndBezel.test.tsx](file:///c:/Workspace/ChessGame/src/features/board/__tests__/BoardDragDropAndBezel.test.tsx) and [coordinates.test.ts](file:///c:/Workspace/ChessGame/src/features/board/__tests__/coordinates.test.ts))
- `npm run test:e2e`: **PASS** (24 spec files / 86 scenarios passed, 0 failures, 0 skips — includes `TC-P12S03-08` drag-and-drop & `1200×800` framed bezel fit)
- `npm run build`: **PASS**

---

## Definition of Done Checklist

- [x] Pointer drag-and-drop, click-to-move, and keyboard navigation all verified green
- [x] Directional arrival animations respect `reducedMotion` and never block domain state
- [x] Framed coordinate bezel preserves `1:1` grid aspect ratio and `1200×800` zero-scroll fit
- [x] `PromotionDialog` anchors to promotion file/rank across both orientations
- [x] `format:check`, `lint`, `typecheck`, `test`, `test:e2e`, and `build` all green
