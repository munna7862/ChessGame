# Phase 12 UI Studio Refresh — Acceptance & Visual Gate Report (P12-S06)

**Sprint:** Phase 12 · Sprint 06  
**Branch:** `claude/p12-s06-ui-acceptance-gate`  
**Base:** `main` at `46f7a9a` (Sprints 01–05 merged; part B in #72)  
**Catalog:** [test_cases_catalog_P12_S06.md](test_cases_catalog_P12_S06.md)  
**Date:** 2026-12-12

---

## 1. Verdict

**PASS**, with two recorded limits (section 5). Every Vitest and Playwright test passed with 0 skips and no relaxed assertions. No layout, theme, accessibility or network defect was found.

---

## 2. Observed Gate Results

### 2.1 Local (Linux container, branch head after merging `main`)

| Command                                 | Result | Observed                                                            |
| :-------------------------------------- | :----- | :------------------------------------------------------------------ |
| `npm run format:check`                  | PASS   | exit 0                                                              |
| `npm run lint`                          | PASS   | exit 0, 0 errors, 0 warnings                                        |
| `npm run typecheck`                     | PASS   | exit 0                                                              |
| `npx tsc -p tsconfig.e2e.json --noEmit` | PASS   | exit 0                                                              |
| `npm test` (`vitest run`)               | PASS   | 140 files / 1,110 tests passed, 0 skipped (47.7 s)                  |
| `npm run build`                         | PASS   | exit 0                                                              |
| `npm run test:e2e`                      | n/a    | Playwright browser download is blocked here; run in CI (2.2 below). |

### 2.2 CI (GitHub Actions run `48924252760`, head `a766235`)

| Job                                                           | Result              | Observed                                                                                                                                                |
| :------------------------------------------------------------ | :------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Frontend Quality Gates (Lint, Format, Typecheck, Test, Build) | PASS                | 140 files / 1,110 tests passed                                                                                                                          |
| E2E Smoke Tests (Playwright Chromium)                         | PASS                | **99 passed** (2.9 min), 0 skipped, 0 flaky, 0 failed; includes all 6 `TC-P12S06-E2E` tests                                                             |
| Windows Desktop Tauri Compilation                             | FAIL (pre-existing) | Packaging: `tauri (v2.13.0) : @tauri-apps/api (v2.11.1)` version mismatch. Same failure on `main`; fixed separately in #74. Not touched by this sprint. |

---

## 3. Acceptance Criteria

| Criterion                                                                          | Result        | Evidence                                                                                                                                                                          |
| :--------------------------------------------------------------------------------- | :------------ | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 100% pass rate, 0 skips, 0 relaxed assertions (Vitest + Playwright)                | Met           | 1,110 / 1,110 Vitest; 99 / 99 Playwright                                                                                                                                          |
| Zero overflow at 1200×800; clean usability at 800×600 and 1440×900                 | Met           | `TC-P12S06-E2E-01` (1200×800, 1440×900, bar on and off), `-E2E-02` (800×600 with a move played), existing `TC-P12S01-07/08`                                                       |
| All 4 UI surface themes and 6 board themes meet contrast and legibility invariants | Met           | `themeContrastInvariants.test.ts` (6 board themes ≥ 1.8:1 squares, coordinate contrast; 4 UI themes WCAG AA ≥ 4.5:1); `TC-P12S06-E2E-03` renders all 4 UI themes without overflow |
| Drag-and-drop, ply scrubbing, right-click arrows, evaluation bar                   | Met           | `TC-P12S06-E2E-04` journey, plus `board-annotations`, `move-review-and-toasts`, `evaluation-bar` and `TC-P12S03-08` specs                                                         |
| Reduced motion and forced colors                                                   | Met           | `TC-P12S06-E2E-05`; `TC-P12S06-01..03`                                                                                                                                            |
| Keyboard navigation                                                                | Met           | `accessibility.spec.ts` (`TC-A11Y-01..05`, `TC-KBD-02/04/06`); history transport keys covered by the S04 suites                                                                   |
| Memory footprint < 150 MB and zero-telemetry (same-origin) invariant               | Met (JS heap) | `TC-P12S06-E2E-06`: every request same-origin through a Human vs Engine turn with the bar on; Chromium JS heap under 150 MB. See limit 5.1.                                       |
| Interaction responsiveness                                                         | Met (budget)  | `TC-PERF-02` rapid move sequence inside its 8 s budget; `TC-PERF-01` startup under 1 s. See limit 5.2.                                                                            |
| Product Owner and Security Officer sign-offs                                       | Met           | Section 4 and `task.md`                                                                                                                                                           |

---

## 4. Sign-offs

- **Security Officer — APPROVED.** This sprint changes tests and documentation only: no product code, IPC, Tauri capability, CSP, dependency or workflow change. `TC-P12S06-E2E-06` confirms the app makes no request outside its own origin during play with the evaluation bar on (the engine runs in a local worker).
- **Product Owner — APPROVED.** The Phase 12 refresh (studio layout, iconography and surface themes, tactile board, move review and toasts, board annotations, evaluation bar) meets the sprint's acceptance criteria as recorded above, with the two limits in section 5 accepted.

---

## 5. Limits and Follow-ups

1. **Memory:** the < 150 MB check reads Chromium's `performance.memory.usedJSHeapSize`, the page's JavaScript heap. Whole-process memory of the packaged Tauri app on Windows is not measured by this gate.
2. **Frame rate:** no test measures 60 fps directly. Responsiveness is covered by the existing time budgets (`TC-PERF-01`, `TC-PERF-02`), and animations are CSS transitions only.
3. **Windows packaging:** the Windows job stays red until #74 merges; it is not caused by Phase 12.

No Tauri shell configuration changed in Sprints 04–06, so `cargo check` / `cargo test` were not required. `docs/guides/` holds developer guides only and no user-facing guide covers these controls, so no guide update was needed.
