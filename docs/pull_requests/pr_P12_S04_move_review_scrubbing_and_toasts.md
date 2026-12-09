# Pull Request: Phase 12 · Sprint 04 — Move History Replay Scrubbing & Toast Feedback

**Branch:** `feature/p12-s04-move-review-scrubbing-and-toasts` → `main`  
**Phase / Sprint:** Phase 12 · Sprint 04 (`P12-S04`)  
**Catalog Reference:** [test_cases_catalog_P12_S04.md](file:///c:/Workspace/ChessGame/docs/testing/test_cases_catalog_P12_S04.md)

---

## Summary

Added interactive move-by-move historical board replay scrubbing to `MoveHistoryPanel` and introduced a lightweight, accessible toast notification system across ChessForge:

1. **Pure Historical Ply Snapshot Reconstruction ([moveHistoryUtils.ts](file:///c:/Workspace/ChessGame/src/features/game/moveHistoryUtils.ts)):**
   - Implemented `derivePositionAtPly(moveHistory, initialFen, plyIndex)` returning `PlySnapshot` (`plyIndex`, `position`, `lastMove`, `checkSquare`, `isCheckmate`) via the domain `createChessAdapter` without mutating `GameSessionController`.
   - Supports start position (`ply = -1`), custom initial FEN games, captures, castling, en passant, promotions, check/checkmate indicators, and safe out-of-range clamping.
2. **Move History Transport Controls & Read-Only Guardrails ([MoveHistoryPanel.tsx](file:///c:/Workspace/ChessGame/src/features/game/MoveHistoryPanel.tsx), [MoveHistoryPanel.css](file:///c:/Workspace/ChessGame/src/features/game/MoveHistoryPanel.css), [App.tsx](file:///c:/Workspace/ChessGame/src/App.tsx)):**
   - Added `|<` (Start), `<` (Previous), `>` (Next), and `>|` (Live) transport buttons with SVG icons ([AppIcons.tsx](file:///c:/Workspace/ChessGame/src/components/icons/AppIcons.tsx)) and panel-scoped `ArrowLeft` / `ArrowRight` / `Home` / `End` keyboard scrubbing.
   - Displays a `"Reviewing ply N of M"` / `"Reviewing start position"` banner with a one-click `Jump to Live` action while enforcing `disabled={true}` on `Board` so historical inspection never mutates live game state.
   - Deterministically resets `reviewPlyIndex` to live (`null`) on new moves, undo, restart, new game, FEN load, PGN import, and game recovery.
3. **Accessible Toast Notification System ([Toast.tsx](file:///c:/Workspace/ChessGame/src/components/Toast.tsx), [toastContext.ts](file:///c:/Workspace/ChessGame/src/components/toastContext.ts), [Toast.css](file:///c:/Workspace/ChessGame/src/components/Toast.css)):**
   - Built `ToastProvider` / `ToastContainer` with `aria-live="polite"`, `role="status"`, auto-dismiss timers, manual close buttons, `maxToasts` eviction, `reducedMotion` support, and `forced-colors: active` compatibility.
   - Wired action confirmations for `Board Flipped` ([App.tsx](file:///c:/Workspace/ChessGame/src/App.tsx)), `Copy FEN` ([FenModal.tsx](file:///c:/Workspace/ChessGame/src/features/game/FenModal.tsx)), `Position Loaded` ([App.tsx](file:///c:/Workspace/ChessGame/src/App.tsx)), `Copy PGN`, and `PGN Exported` ([PgnExportModal.tsx](file:///c:/Workspace/ChessGame/src/features/game/PgnExportModal.tsx)).

---

## Automated Verification & Quality Gates

- `npm run format:check`: **PASS**
- `npm run lint`: **PASS** (0 errors, 0 warnings)
- `npm run typecheck`: **PASS** (0 errors)
- `npm test`: **PASS** (131 test files / 1,056 tests passed, 0 failures, 0 skips — includes [moveHistoryReplay.test.ts](file:///c:/Workspace/ChessGame/src/features/game/__tests__/moveHistoryReplay.test.ts), [Toast.test.tsx](file:///c:/Workspace/ChessGame/src/components/__tests__/Toast.test.tsx), [MoveHistoryPanel.test.tsx](file:///c:/Workspace/ChessGame/src/features/game/__tests__/MoveHistoryPanel.test.tsx), and [historyReviewIntegration.test.tsx](file:///c:/Workspace/ChessGame/src/features/game/__tests__/historyReviewIntegration.test.tsx))
- `npm run test:e2e`: **PASS** (24 spec files / 87 scenarios passed, 0 failures, 0 skips — includes `TC-P12S04-08` in [move-history.spec.ts](file:///c:/Workspace/ChessGame/tests/e2e/move-history.spec.ts))
- `npm run build`: **PASS** (`tsc -b && vite build`)

---

## Definition of Done Checklist

- [x] `derivePositionAtPly` reconstructs read-only board snapshots for standard and custom-FEN games without mutating `GameSessionController`
- [x] Transport controls (`|< < > >|`), clickable SAN cells, keyboard scrubbing, and `"Reviewing ply N — Jump to Live"` banner verified
- [x] Board remains strictly read-only (`disabled={true}`) during historical review and resets deterministically on live updates
- [x] `ToastProvider` / `ToastContainer` verified with `vi.useFakeTimers()`, `aria-live="polite"`, manual dismissal, and `reduced-motion` support
- [x] `format:check`, `lint`, `typecheck`, `test`, `test:e2e`, and `build` all green
