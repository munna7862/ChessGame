# Pull Request: Phase 12 · Sprint 05 (Part A) — Board Tactical Arrows & Square Highlights

**Branch:** `claude/p12-s05a-board-annotations` → `main`  
**Phase / Sprint:** Phase 12 · Sprint 05, task 1 (`BL-1108`). The evaluation bar (tasks 2–4) follows in a separate PR.  
**Catalog Reference:** [test_cases_catalog_P12_S05A.md](docs/testing/test_cases_catalog_P12_S05A.md)  
**Coordination:** claimed in #69

---

## Summary

Before: right-clicking the board opened the browser context menu and there was no way to mark squares or plans.

After: right-click a square to toggle a highlight, right-drag to draw an arrow. Colours: plain = green, Shift = red, Alt = amber, Ctrl/Cmd = cyan. A left-click on the board or Escape clears them, they follow a board flip, and they reset when the position changes. They also work while the board is read-only (engine thinking, history review).

How:

- `src/features/board/annotations.ts`: pure helpers (colour from modifiers, toggles, orientation-aware square centres, tapered arrow polygon).
- `src/features/board/useBoardAnnotations.ts`: transient state keyed to `position.fen`, plus the right-button gesture.
- `src/features/board/BoardAnnotationOverlay.tsx/.css`: pointer-transparent, `aria-hidden` SVG layer (`viewBox 0 0 8 8`) over the grid, forced-colors aware.
- `Board.tsx`: grid-level right-button pointer handlers, context-menu suppression, window Escape listener only while annotations exist.

No domain, persistence, engine, dependency, Tauri or workflow changes.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS (0 errors, 0 warnings)
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS — 134 files / 1,082 tests on this branch (base `main` after #70: 132 / 1,070), 0 skips
- `npm run build`: PASS
- `npm run test:e2e`: not run locally (Playwright browser download is blocked in this environment); `tests/e2e/board-annotations.spec.ts` runs in the CI `E2E Smoke Tests` job.

Known pre-existing failure: `Windows Desktop Tauri Compilation` fails on `main` at the packaging step (`tauri` 2.13 vs `@tauri-apps/api` 2.11). Tracked in #69 for Kira; untouched here.
