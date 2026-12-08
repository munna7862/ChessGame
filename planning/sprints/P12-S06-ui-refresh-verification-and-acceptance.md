# Phase 12 · Sprint 06: Visual Regression Suite, Accessibility Audit & UI Acceptance Gate

## Sprint Objective

Validate the complete Phase 12 UI Studio Refresh across desktop resolutions, themes, accessibility modes, performance budgets, and end-to-end user journeys prior to `v1.1.0` integration.

## Dependencies

Phase 12 · Sprints 01–05 complete.

## Scope

### Granular implementation tasks

1. Expand Playwright E2E and visual regression tests (`tests/e2e/`) covering:
   - `1200×800` default desktop window (zero vertical overflow, full board & controls visibility)
   - `1440×900` wide desktop and `800×600` minimum window responsiveness
   - All 4 UI surface themes (including `daylight-paper` light theme)
   - Pointer drag-and-drop move flow, move history ply scrubbing, right-click tactical arrows, and evaluation bar toggle
   - Reduced-motion (`prefers-reduced-motion: reduce`) and Windows high-contrast (`forced-colors: active`) rendering
2. Run automated contrast, token completeness, and layout invariant suites (`src/theme/__tests__/`).
3. Verify memory footprint (`< 150 MB`), 60fps interaction responsiveness, and zero CSP/network violations (`default-src 'self'`).
4. Author Phase 12 UI Acceptance & Visual Gate Report (`docs/testing/ui_studio_refresh_gate_report_P12_S06.md`) and update `docs/guides/` if user-facing UI shortcuts/controls changed.

## Expected Files / Areas

- `tests/e2e/` (Playwright visual & UI workflow specs)
- `src/theme/__tests__/`
- `docs/testing/ui_studio_refresh_gate_report_P12_S06.md` (new)
- `docs/guides/` (as needed)

## Testing & Verification

- Full quality gate execution:
  - `npm run typecheck`
  - `npm run lint`
  - `npm run format:check`
  - `npm test`
  - `npm run test:e2e`
  - `npm run build`
  - `cargo check` / `cargo test` (if any Tauri shell config touched)

## Acceptance Criteria

- [ ] 100% pass rate (0 skips, 0 relaxed assertions) across Vitest and Playwright E2E suites.
- [ ] Zero horizontal or vertical overflow defects on `1200×800` default window and clean usability at `800×600` and `1440×900`.
- [ ] All 4 UI surface themes and 6 board themes meet contrast and legibility invariants.
- [ ] Memory footprint (`< 150 MB`) and zero-telemetry CSP invariants verified.
- [ ] Product Owner & Security Officer sign-offs recorded in `task.md` and gate report.

## Risks / Guardrails

Flaky screenshot diffs or timing issues during animation tests; use deterministic CSS/state assertions, fake timers in unit tests, and `reducedMotion` mode where appropriate for pixel stability.

## Antigravity Execution Prompt

```text
You are the implementation and verification agent for ChessForge, Phase 12, Sprint 06: Visual Regression Suite, Accessibility Audit & UI Acceptance Gate.

OBJECTIVE:
Verify all Phase 12 UI Studio Refresh enhancements across desktop viewports, light/dark themes, accessibility modes, and full E2E workflows.

BEFORE CODING:
1. Inspect existing Playwright E2E suites in tests/e2e/ and theme invariant suites in src/theme/__tests__/.
2. Read AGENTS.md and planning/phases/12-phase-ui-studio-refresh.md.
3. Produce a concise verification plan artifact.
4. Do not suppress, skip, or weaken any failing tests.

IMPLEMENT:
1. Add/update Playwright E2E tests covering 1200x800 zero-scroll fit, 800x600 & 1440x900 layouts, drag-and-drop, ply scrubbing, right-click arrows, eval bar, and all 4 UI themes.
2. Verify WCAG contrast, keyboard navigation, reduced-motion, and forced-colors modes.
3. Execute full CI-equivalent local gates (typecheck, lint, format:check, npm test, test:e2e, build) and generate docs/testing/ui_studio_refresh_gate_report_P12_S06.md.

TEST:
Execute every command cleanly and record exact observed counts and outputs.

ACCEPTANCE:
- [ ] 100% green Vitest + Playwright suites with 0 skips.
- [ ] Zero layout overflow defects at 1200x800.
- [ ] Gate report authored with observed command evidence.

GUARDRAILS:
Never use setTimeout sleeps or relaxed assertions. Report any actual defects instead of hiding them.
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
