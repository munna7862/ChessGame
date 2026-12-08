# Test Cases Catalog — Phase 12 · Sprint 02: Unified SVG Iconography & App Surface Themes

**Sprint:** `P12-S02` (`feature/p12-s02-svg-iconography-and-surface-themes`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P12-S02-svg-iconography-and-surface-themes.md`

---

## 1. Test Cases Matrix

| Test ID          | Tier                | Category                          | Scenario & Expected Outcome                                                                                                                                                                                                                                | Pass / Fail Criteria                                                                                                      |
| :--------------- | :------------------ | :-------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------ |
| **TC-P12S02-01** | Tier 1 (Vitest)     | UI Surface Theme Tokens           | `DESIGN_TOKENS.uiThemes` defines all 4 surface themes (`midnight-slate`, `walnut-study`, `obsidian-dark`, `daylight-paper`) as frozen objects with complete surface, text, border, and accent tokens; `getUiThemeTokens` falls back to `midnight-slate`.   | All 4 themes defined and frozen; fallback returns `midnight-slate`.                                                       |
| **TC-P12S02-02** | Tier 1 (Vitest)     | WCAG AA Contrast                  | For every UI surface theme (including `daylight-paper` light mode), `textPrimary` and `textSecondary` meet WCAG AA contrast (`>= 4.5:1`) against `surfaceBase`, `surfaceRaised`, and `surfaceDialog`; `accentPrimary` meets `>= 4.5:1` on `surfaceRaised`. | Contrast ratio `>= 4.5` for every pairing across all 4 themes.                                                            |
| **TC-P12S02-03** | Tier 1 (Vitest)     | CSS Token Parity                  | `src/theme/tokens.css` declares `[data-ui-theme="midnight-slate"]`, `[data-ui-theme="walnut-study"]`, `[data-ui-theme="obsidian-dark"]`, and `[data-ui-theme="daylight-paper"]` plus `@media (forced-colors: active)` overrides.                           | All 4 selectors and `forced-colors` rules present in `tokens.css`.                                                        |
| **TC-P12S02-04** | Tier 1 (Vitest)     | Zod Backward Compatibility        | Parsing `v1.0.0` persisted settings JSON without `uiTheme` succeeds and populates `uiTheme: "midnight-slate"`; invalid `uiTheme` strings are rejected by `UiThemeSchema`.                                                                                  | `PersistedSettingsSchema.parse(v1Settings).uiTheme === "midnight-slate"`; invalid values fail Zod validation.             |
| **TC-P12S02-05** | Tier 4 (RTL)        | Unified SVG Icon Chrome           | `Header`, `GameActionDock`, `PlayerPanel`, and `ClockDisplay` render inline `aria-hidden="true"` `<svg>` icons instead of raw Unicode emoji characters (`⌨️`, `⚙️`, `ℹ️`, `⚠️`, `🚩`).                                                                     | `<svg>` icons present in chrome; zero target Unicode emojis in `Header`, `GameActionDock`, `PlayerPanel`, `ClockDisplay`. |
| **TC-P12S02-06** | Tier 4 (RTL)        | CapturedPiecesView SVG            | `CapturedPiecesView` renders mini inline SVG piece silhouettes matching `pieceSet` (`standard`, `classic`, `modern`) rather than Unicode chess glyphs.                                                                                                     | Each `captured-piece-<type>` element renders an `<svg>` element and preserves `captured-tray-<color>-advantage`.          |
| **TC-P12S02-07** | Tier 4 (RTL)        | Settings UI Theme Picker          | `AppearanceSettingsSection` renders all 4 UI surface theme radio cards (`ui-theme-option-*`); clicking a theme updates `settingsService.getSettings().uiTheme`, sets `aria-checked="true"`, and updates `data-ui-theme` on root container.                 | All 4 cards interactive; active badge and `data-ui-theme` update immediately.                                             |
| **TC-P12S02-08** | Tier 5 (Playwright) | E2E Theme Switching & Persistence | Opening Settings, selecting `daylight-paper`, verifying `data-ui-theme="daylight-paper"` applies to `chessforge-app` and `documentElement`, and reloading confirms persistence.                                                                            | `data-ui-theme="daylight-paper"` persists across page reload with zero layout overflow.                                   |

---

## 2. Invariants & Guardrails

1. **Zero Network Dependencies:** All SVGs are inline React components; zero external icon libraries or font CDNs.
2. **Windows High Contrast:** `@media (forced-colors: active)` remains intact and overrides custom theme tokens cleanly.
3. **Zero Test Suppression:** All existing unit and E2E assertions pass with 0 skips and 0 weakened checks.
