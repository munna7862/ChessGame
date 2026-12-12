# Pull Request: Phase 12 · Sprint 06 — UI Studio Refresh Acceptance Gate

**Branch:** `claude/p12-s06-ui-acceptance-gate` → `main`  
**Phase / Sprint:** Phase 12 · Sprint 06 (verification and acceptance for Sprints 01–05)  
**Catalog Reference:** [test_cases_catalog_P12_S06.md](docs/testing/test_cases_catalog_P12_S06.md)  
**Gate report:** [ui_studio_refresh_gate_report_P12_S06.md](docs/testing/ui_studio_refresh_gate_report_P12_S06.md)  
**Coordination:** claimed in #69

---

## Summary

Before: each Phase 12 sprint had its own focused tests, but nothing checked the refreshed UI as a whole: all features together, at every supported window size, in every UI theme, and with reduced motion and high contrast on.

After: one Playwright acceptance suite and one style-invariant suite cover the whole refresh, and the gate report records the observed results of every gate.

How:

- `tests/e2e/ui-studio-refresh-acceptance.spec.ts` (6 tests): viewport fit at 1200×800, 1440×900 and 800×600 with and without the evaluation bar; all four UI themes plus persistence; one end-to-end journey (drag-and-drop, click moves, right-drag arrow, evaluation bar, scrub to start, jump to live); reduced motion with forced colors; same-origin network and a JS heap budget during a Human vs Engine game.
- `src/theme/__tests__/phase12AcceptanceInvariants.test.ts` (4 tests): forced-colors blocks, reduced-motion handling and pointer-event isolation for the Phase 12 stylesheets.
- No product code changes. No dependency, Tauri or workflow changes.

---

## Automated Verification & Quality Gates

Local results and CI results on the final head are recorded in the gate report. Summary of local gates on the branch after merging `main` (`46f7a9a`):

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS, 140 files / 1,110 tests, 0 skips
- `npm run build`: PASS
- `npm run test:e2e`: runs in CI (Playwright browser download is blocked in this environment)

Known pre-existing failure: `Windows Desktop Tauri Compilation` fails on `main` at packaging (`tauri` 2.13 vs `@tauri-apps/api` 2.11). Kira's #74 addresses it; this PR does not touch packaging.

---

## Merge Notes

Squash-merge after `Frontend Quality Gates` and `E2E Smoke Tests` are green, following the merge-claim protocol in #69.
