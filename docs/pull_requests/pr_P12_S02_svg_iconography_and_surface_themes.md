# Pull Request: Phase 12 · Sprint 02 — Unified SVG Iconography & App Surface Themes

**Branch:** `feature/p12-s02-svg-iconography-and-surface-themes` → `main`  
**Phase / Sprint:** Phase 12 · Sprint 02 (`P12-S02`)  
**Catalog Reference:** [test_cases_catalog_P12_S02.md](file:///c:/Workspace/ChessGame/docs/testing/test_cases_catalog_P12_S02.md)

---

## Summary

Replaced raw Unicode emoji placeholders and hardcoded dark-theme component colors with a cohesive local SVG icon system and 4 app-wide light/dark UI surface themes driven by centralized design tokens:

1. **Unified Inline SVG Icon System ([AppIcons.tsx](file:///c:/Workspace/ChessGame/src/components/icons/AppIcons.tsx)):**
   - Created tree-shakable, `aria-hidden="true"` inline SVG icons for `Header` (`ShortcutsIcon`, `SettingsIcon`, `InfoIcon`), `GameActionDock`, `PlayerPanel` (`HumanPlayerIcon`, `EnginePlayerIcon`), `ClockDisplay` (`WarningIcon`, `FlagIcon`), `ConfirmationModal`, `ShortcutsModal`, and `SettingsModal`.
   - Extracted [Header.tsx](file:///c:/Workspace/ChessGame/src/components/Header.tsx) inline styles into [Header.css](file:///c:/Workspace/ChessGame/src/components/Header.css) and tokenized [StatusBadge.tsx](file:///c:/Workspace/ChessGame/src/components/StatusBadge.tsx).
2. **SVG Captured Pieces ([CapturedPiecesView.tsx](file:///c:/Workspace/ChessGame/src/features/game/CapturedPiecesView.tsx)):**
   - Replaced Unicode chess glyphs (`♙`, `♟`, etc.) with mini inline SVG piece silhouettes from `PIECE_SET_SVG_MAP[pieceSet]` matching the active `pieceSet`.
3. **4 App-Wide UI Surface Themes & Design Token Refactoring:**
   - Added `UiThemeSchema` (`"midnight-slate" | "walnut-study" | "obsidian-dark" | "daylight-paper"`, default `"midnight-slate"`) in [schema.ts](file:///c:/Workspace/ChessGame/src/domain/persistence/schema.ts), wired through [settingsValidation.ts](file:///c:/Workspace/ChessGame/src/domain/persistence/settings/settingsValidation.ts), [SettingsService.ts](file:///c:/Workspace/ChessGame/src/domain/persistence/settings/SettingsService.ts), and [SettingsContext.tsx](file:///c:/Workspace/ChessGame/src/features/settings/SettingsContext.tsx) (`data-ui-theme` on both `document.documentElement` and `chessforge-app`).
   - Added `DESIGN_TOKENS.uiThemes` + `getUiThemeTokens` in [tokens.ts](file:///c:/Workspace/ChessGame/src/theme/tokens.ts) and `[data-ui-theme="..."]` CSS custom property sets in [tokens.css](file:///c:/Workspace/ChessGame/src/theme/tokens.css), preserving `@media (forced-colors: active)`.
   - Added **App Surface Theme** selector cards in [AppearanceSettingsSection.tsx](file:///c:/Workspace/ChessGame/src/features/settings/components/AppearanceSettingsSection.tsx).
   - Refactored hardcoded dark hex/rgba backgrounds, borders, and text colors across `App.css`, `PlayerPanel.css`, `MoveHistoryPanel.css`, `ClockDisplay.css`, `SettingsModal.css`, `NewGameModal.css`, `ConfirmationModal.css`, `ShortcutsModal.css`, `GameResultModal.css`, `GameRecoveryModal.css`, `FenModal.css`, `PgnExportModal.css`, and `PgnImportModal.css` to consume semantic CSS variables.

---

## Automated Verification & Quality Gates

- `npm run format:check`: **PASS**
- `npm run lint`: **PASS** (0 errors, 0 warnings)
- `npm run typecheck`: **PASS** (0 errors)
- `npm test`: **PASS** (127 test files / 1,037 tests passed, 0 failures, 0 skips — includes WCAG AA contrast checks across all 4 UI themes, `v1.0.0` backward-compatibility schema parsing, `CapturedPiecesView` SVG tests, `Header` SVG tests, and `AppearanceSettingsSection` theme switching)
- `npm run test:e2e`: **PASS** (24 spec files / 85 scenarios passed, 0 failures, 0 skips — includes `TC-P12S02-08` `daylight-paper` theme switching, persistence across reload, and reset)
- `npm run build`: **PASS**

---

## Definition of Done Checklist

- [x] Zero Unicode emoji placeholders remain in `Header`, `GameActionDock`, `PlayerPanel`, `ClockDisplay`, or `CapturedPiecesView`
- [x] All 4 UI surface themes (`midnight-slate`, `walnut-study`, `obsidian-dark`, `daylight-paper`) restyle the app shell, panels, clocks, and modals cleanly
- [x] Existing `v1.0.0` settings JSON loads cleanly with `"midnight-slate"` default
- [x] Contrast invariant tests pass (`>= 4.5:1` WCAG AA) for all 4 UI themes and `forced-colors: active` remains intact
- [x] `format:check`, `lint`, `typecheck`, `test`, `test:e2e`, and `build` all green
