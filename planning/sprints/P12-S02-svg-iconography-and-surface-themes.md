# Phase 12 · Sprint 02: Unified SVG Iconography & App Surface Themes

## Sprint Objective

Replace raw Unicode emojis and hardcoded component colors with a cohesive inline SVG icon system and selectable app-wide light/dark surface themes driven by `src/theme/tokens.css`.

## Dependencies

Phase 12 · Sprint 01 complete.

## Scope

### Granular implementation tasks

1. Create a lightweight, tree-shakable inline SVG icon module (`src/components/icons/AppIcons.tsx`) covering Header (`Settings`, `Shortcuts`, `About`), `GameActionDock` (`New Game`, `Undo`, `Flip`, `Restart`, `Resign`, `Draw`, `Import`, `Export`, `FEN`), `PlayerPanel` (Human/Engine avatar badges), and `ClockDisplay` (Low-time / Flag badges).
2. Refactor `src/components/Header.tsx` to replace inline `style={{ ... }}` objects and emojis (`⌨️`, `⚙️`) with CSS classes and SVG icons.
3. Update `src/features/game/CapturedPiecesView.tsx` to support mini SVG piece silhouettes matching the active `pieceSet` instead of raw Unicode chess glyphs.
4. Extend `src/theme/tokens.css`, `src/theme/tokens.ts`, `src/theme/types.ts`, and `src/domain/persistence/schema.ts` with `UiThemeSchema` (`"midnight-slate" | "walnut-study" | "obsidian-dark" | "daylight-paper"`, default `"midnight-slate"`), applied via `data-ui-theme` on root container.
5. Refactor hardcoded hex/rgba backgrounds, borders, and text colors in `src/App.css`, `PlayerPanel.css`, `MoveHistoryPanel.css`, `ClockDisplay.css`, and modal CSS files to consume semantic surface/border/text tokens.
6. Add UI Surface Theme selector cards in `src/features/settings/components/AppearanceSettingsSection.tsx`.

## Expected Files / Areas

- `src/components/icons/AppIcons.tsx` (new)
- `src/components/Header.tsx` & `Header.css`
- `src/features/game/CapturedPiecesView.tsx` & `.css`
- `src/theme/tokens.css`, `src/theme/tokens.ts`, `src/theme/types.ts`
- `src/domain/persistence/schema.ts`
- `src/features/settings/components/AppearanceSettingsSection.tsx` & `SettingsModal.css`
- `src/features/game/PlayerPanel.css`, `MoveHistoryPanel.css`, `src/features/clock/ClockDisplay.css`, `src/App.css`

## Testing & Verification

- Extend `src/theme/__tests__/themeContrastInvariants.test.ts` and `tokens.test.ts` to validate WCAG AA contrast across all 4 UI surface themes (including `daylight-paper` light mode).
- Verify backward-compatible Zod parsing of `v1.0.0` persisted settings without `uiTheme`.
- RTL tests for `AppearanceSettingsSection` theme switching and `CapturedPiecesView` SVG rendering.

## Acceptance Criteria

- [ ] Zero Unicode emoji placeholders remain in `Header`, `GameActionDock`, or `PlayerPanel` chrome.
- [ ] All 4 UI surface themes (`midnight-slate`, `walnut-study`, `obsidian-dark`, `daylight-paper`) restyle the entire app shell, panels, clocks, and modals cleanly.
- [ ] Existing `v1.0.0` settings JSON loads cleanly with `"midnight-slate"` default.
- [ ] Contrast invariant tests pass for every new surface/text pairing and `forced-colors: active` continues to override cleanly.

## Risks / Guardrails

Hardcoded dark-theme text colors (`#f8fafc`) breaking legibility in `daylight-paper` light mode; enforce semantic token usage (`var(--text-primary)`, `var(--surface-raised)`) across all stylesheets.

## Antigravity Execution Prompt

```text
You are the implementation agent for ChessForge, Phase 12, Sprint 02: Unified SVG Iconography & App Surface Themes.

OBJECTIVE:
Replace emojis and inline styles with a unified inline SVG icon set and add 4 app-wide UI surface themes (including a light theme) backed by design tokens.

BEFORE CODING:
1. Inspect src/theme/tokens.css, src/theme/tokens.ts, src/domain/persistence/schema.ts, src/components/Header.tsx, and AppearanceSettingsSection.tsx.
2. Read AGENTS.md and planning/phases/12-phase-ui-studio-refresh.md.
3. Produce a concise implementation plan artifact.
4. Identify exact files/modules that will change.
5. Do not introduce external icon/font network dependencies.

IMPLEMENT:
1. Create src/components/icons/AppIcons.tsx with clean 16px/20px aria-hidden SVG icons.
2. Refactor Header.tsx into Header.css + SVG icons; upgrade CapturedPiecesView.tsx to render mini piece SVGs.
3. Add uiTheme ("midnight-slate", "walnut-study", "obsidian-dark", "daylight-paper") to PersistedSettingsSchema with .default("midnight-slate"), tokens.css, and AppearanceSettingsSection.tsx.
4. Replace hardcoded component hex/rgba colors across App.css, PlayerPanel.css, MoveHistoryPanel.css, and ClockDisplay.css with semantic tokens.

TEST:
Run theme contrast tests, schema backward-compatibility tests, AppearanceSettingsSection tests, typecheck, and lint.

ACCEPTANCE:
- [ ] Consistent inline SVG iconography across app chrome.
- [ ] 4 UI surface themes work across all panels and dialogs.
- [ ] WCAG contrast tests and Zod backward-compatibility tests pass.

GUARDRAILS:
Preserve Windows High Contrast (@media (forced-colors: active)) overrides and zero network dependencies.
```

## Sprint Definition of Done

- [ ] Scope implemented without unrelated changes.
- [ ] Tests added or updated for changed behavior.
- [ ] Typecheck passes.
- [ ] Lint passes.
- [ ] Relevant tests pass.
- [ ] Build passes when applicable.
- [ ] Acceptance criteria verified.
- [ ] Git diff reviewed.
- [ ] Documentation updated when behavior or architecture changed.
- [ ] Sprint can be handed to the next sprint without hidden manual steps.
