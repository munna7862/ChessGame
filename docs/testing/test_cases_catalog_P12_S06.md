# Test Cases Catalog — Phase 12 · Sprint 06: UI Studio Refresh Acceptance Gate

**Sprint:** `P12-S06` (`claude/p12-s06-ui-acceptance-gate`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P12-S06-ui-refresh-verification-and-acceptance.md`  
**Gate report:** [ui_studio_refresh_gate_report_P12_S06.md](ui_studio_refresh_gate_report_P12_S06.md)

---

## 1. Test Cases Matrix

| Test ID              | Tier                | Scenario & Expected Outcome                                                                                                                                  | Location                                                  |
| :------------------- | :------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------- |
| **TC-P12S06-01**     | Tier 1 (Vitest)     | Toast, Board, annotation overlay and evaluation bar stylesheets each have a `forced-colors: active` block using system colors.                               | `src/theme/__tests__/phase12AcceptanceInvariants.test.ts` |
| **TC-P12S06-02**     | Tier 1              | Animated Phase 12 surfaces (toasts, eval bar) honour both `prefers-reduced-motion` and the in-app Reduced Motion class.                                      | same                                                      |
| **TC-P12S06-03**     | Tier 1              | The global reduced-motion rule in `tokens.css` still neutralises transitions and animations.                                                                 | same                                                      |
| **TC-P12S06-04**     | Tier 1              | Overlays never intercept board input; the eval wrapper is `display: contents` while off.                                                                     | same                                                      |
| **TC-P12S06-E2E-01** | Tier 5 (Playwright) | 1200×800 and 1440×900: no vertical or horizontal overflow, with and without the eval bar; bar sits left of the board at the same height.                     | `tests/e2e/ui-studio-refresh-acceptance.spec.ts`          |
| **TC-P12S06-E2E-02** | Tier 5              | 800×600 with the eval bar: no horizontal overflow, board and bar visible, a move can be played.                                                              | same                                                      |
| **TC-P12S06-E2E-03** | Tier 5              | All four UI themes apply at 1200×800 without overflow; the last choice persists across reload.                                                               | same                                                      |
| **TC-P12S06-E2E-04** | Tier 5              | One journey: drag-and-drop move, click moves, right-drag arrow, eval bar ready, scrub to start (read-only, annotations cleared, re-evaluated), jump to live. | same                                                      |
| **TC-P12S06-E2E-05** | Tier 5              | `prefers-reduced-motion: reduce` + `forced-colors: active`: eval fill has no transition; highlight, toast and flipped bar render without overflow.           | same                                                      |
| **TC-P12S06-E2E-06** | Tier 5              | Human vs Engine with the eval bar: every request stays same-origin (no network beyond the app) and the Chromium JS heap stays under 150 MB.                  | same                                                      |

Existing suites re-run as part of the gate: theme contrast and token invariants (`src/theme/__tests__/`), `board-layout`, `app-launch`, `accessibility`, `move-review-and-toasts`, `board-annotations`, `evaluation-bar` and the rest of `tests/e2e/`.

---

## 2. Notes

- The heap check uses Chromium's `performance.memory.usedJSHeapSize`, which covers the page's JavaScript heap only. Whole-process memory of the packaged Tauri app is not measured here.
- No Tauri shell configuration changed in Phase 12 Sprints 04–06, so `cargo check` / `cargo test` were not required.
