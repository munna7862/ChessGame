# Pull Request: Phase 12 · Sprint 01 — Studio Layout, Command Rail & Hero Card Retirement

**Branch:** `feature/p12-s01-studio-layout-and-command-rail` → `main`  
**Phase / Sprint:** Phase 12 · Sprint 01 (`P12-S01`)  
**Catalog Reference:** [test_cases_catalog_P12_S01.md](file:///c:/Workspace/ChessGame/docs/testing/test_cases_catalog_P12_S01.md)

---

## Summary

Re-architected the ChessForge desktop workspace into a zero-scroll `1200×800` studio layout:

1. **Retired `.hero-card` from the Gameplay Sidebar → `AboutModal`:**
   - Added [AboutModal.tsx](file:///c:/Workspace/ChessGame/src/components/AboutModal.tsx) and [AboutModal.css](file:///c:/Workspace/ChessGame/src/components/AboutModal.css) containing application version, `< 150 MB` / `60 FPS` / `100% Local` metrics, and stack badges, guarded by `useFocusTrap` (initial focus, Tab cycling, Escape/overlay dismissal).
   - Wired `onOpenAbout` (`btn-open-about`) in [Header.tsx](file:///c:/Workspace/ChessGame/src/components/Header.tsx).
2. **Structured Right-Rail Command Dock (`GameActionDock`):**
   - Added [GameActionDock.tsx](file:///c:/Workspace/ChessGame/src/features/game/GameActionDock.tsx) and [GameActionDock.css](file:///c:/Workspace/ChessGame/src/features/game/GameActionDock.css) above `MoveHistoryPanel` in `.sidebar-section`.
   - Primary row: `New Game`, `Undo`, `Offer Draw`, `Resign` (plus `View Result` when game over).
   - Secondary utility row: `Flip Board`, `Restart`, `Export PGN`, `Import PGN`, `FEN`, `Motion` toggle.
   - Preserved all existing `data-testid` attributes on moved controls.
3. **Zero-Scroll `1200×800` Studio Layout & Streamlined Status Bar:**
   - Rebalanced [App.css](file:///c:/Workspace/ChessGame/src/App.css), [Board.css](file:///c:/Workspace/ChessGame/src/features/board/Board.css), [PlayerPanel.css](file:///c:/Workspace/ChessGame/src/features/game/PlayerPanel.css), [MoveHistoryPanel.css](file:///c:/Workspace/ChessGame/src/features/game/MoveHistoryPanel.css), and [ClockDisplay.css](file:///c:/Workspace/ChessGame/src/features/clock/ClockDisplay.css) so header, status strip, both player panels, board (`min(85vw, 66vh, 560px)`), command dock, and move history fit within `1200×800` with zero vertical or horizontal scroll, while collapsing below `1024px`.
   - Streamlined `.board-status-bar` into a compact single-row bar that highlights check/checkmate/resignation/draw alerts prominently while keeping `turn-indicator`, `last-move-indicator`, and `selected-square-indicator` unobtrusive.

---

## Automated Verification & Quality Gates

- `npm run typecheck`: **PASS** (0 errors)
- `npm run lint`: **PASS** (0 errors, 0 warnings)
- `npm run format:check`: **PASS** (100% matched)
- `npm test`: **PASS** (125 test files / 1,029 tests passed, 0 failures, 0 skips — includes new [AboutModal.test.tsx](file:///c:/Workspace/ChessGame/src/components/AboutModal.test.tsx) and [GameActionDock.test.tsx](file:///c:/Workspace/ChessGame/src/features/game/GameActionDock.test.tsx))
- `npm run test:e2e`: **PASS** (24 spec files / 84 scenarios passed, 0 failures, 0 skips — includes `TC-P12S01-07` `1200×800` zero-scroll check and `TC-P12S01-08` `800×600` collapse check)
- `npm run build`: **PASS** (clean production TypeScript + Vite bundle)

---

## Definition of Done Checklist

- [x] Scope implemented without unrelated domain or schema changes
- [x] Unit/RTL and Playwright E2E tests added and updated without skips or weakened assertions
- [x] `typecheck`, `lint`, `format:check`, `test`, `test:e2e`, and `build` all green
- [x] Security & accessibility focus-trap review approved
- [x] Product Owner acceptance criteria verified
