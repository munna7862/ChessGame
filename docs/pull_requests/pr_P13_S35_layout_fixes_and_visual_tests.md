# Pull Request: Phase 13 · Sprint 35 — Layout Fixes and Visual Tests

**Branch:** `claude/youthful-wright-27iijc` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 35  
**Plan:** [P13-S35-layout-fixes-and-visual-tests.md](../../planning/sprints/P13-S35-layout-fixes-and-visual-tests.md) (planned and approved on this PR; see "As Built")  
**Catalog Reference:** [test_cases_catalog_P13_S35.md](../testing/test_cases_catalog_P13_S35.md)  
**Pull Request:** #111 (https://github.com/munna7862/ChessGame/pull/111)  
**Coordination:** claimed in #69 (Claim 39)

---

## Summary

Fixes the layout bugs found by watching Computer vs Computer games and measuring every dialog at six window sizes, and adds two kinds of layout tests.

**Fixes**

- **The page no longer scrolls as moves are played** (defect 1). The move list scrolls only itself. On desktop windows at least 700 px tall the app is held to the window's height, and the move list takes the space left in the sidebar.
- **New Game dialog** (defect 2): its header and buttons stay fixed while the body scrolls, and it opens on the selected game mode at its top.
- **Settings tabs** are no longer cut in half at 800×600 (defect 3).
- **Stepping back pauses a Computer vs Computer game** (defect 4); Resume returns to the live position.
- **Names and counts** in the result and resume dialogs (defects 5 to 7): no repeated colour, and "21 plies (11 moves)", "1 ply (1 move)".
- **Player panels stay one line high** (defect 8, found by the new layout guards): the name is shown first, the captured pieces then wrap onto at most two rows, and only then does a long name shorten. In check, the Check badge stands in for the Turn badge.

**Tests**

- **Layout guards** (`tests/e2e/layout-guards.spec.ts`, 17 tests in the existing E2E job): measurements, not pictures, at six window sizes.
- **Screenshot tests** (`tests/e2e/visual/app.visual.ts`, 15 screens) with their own config, a `visual-tests` CI job in the pinned container `mcr.microsoft.com/playwright:v1.62.1-noble`, and the `visual-baselines.yml` workflow that takes the reference images and commits them to a branch, never to `main`.

---

## AI-Assisted & Multi-Agent Verification Checklist

- [x] **Clean Git Diff:** sprint scope only.
- [x] **No Test Bypass:** no skips, no softened assertions. Two expectations changed to the exact new count wording.
- [x] **Strict Type Safety:** no `@ts-ignore`, `@ts-nocheck` or `any`.
- [x] **Zero Cloud / Telemetry:** local only; the app makes no request.
- [x] **Protected Boundaries Respected:** Tier 1 and 3 changes approved by the owner (decision 3): `package.json` scripts, `tsconfig.node.json`, the new `playwright.visual.config.ts`, `.github/workflows/ci.yml` and the new `.github/workflows/visual-baselines.yml`. `playwright.config.ts` is unchanged.
- [x] **Reproducible Evidence:** results below are from local runs; CI results are added when they are in.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS (0 errors, 0 warnings)
- `npm run typecheck`, `tsc -p tsconfig.e2e.json` and `tsc -p tsconfig.node.json`: PASS
- `npm test`: PASS (204 files, 1,507 tests; 17 new, `TC-P13S35-01` to `-07`)
- `npm run build`: PASS
- **Playwright**, run locally with the container's preinstalled Chromium: 150 of 152 pass, including all 17 layout guards. `accessibility.spec.ts` TC-KBD-04 and TC-KBD-06 fail on `main` too with this browser, as in earlier sprints. CI is the E2E gate.
- **Layout guards against `main`'s source:** 10 of 17 fail, one or more for each of defects 1 to 3 and 8. `-E2E-01` at 1920×1080 and the six `-E2E-05` (sideways scrolling) pass there too; they guard against regressions.
- **Mutation checks:** seven code changes undone one at a time are each caught by a component test; the four CSS fixes undone one at a time are each caught by the layout guards.
- **Screenshot tests, locally** against images taken locally (not the reference images, which come from the container): 45 of 45 matched with six workers. A 1 px change of a player panel's padding changed 27,261 pixels and an opaque change of its border colour 1,175; both failed (limit: 100 pixels).
- **PO review from screenshots** at 1920×1080, 1366×768, 1200×800 and 1025×700, before and after. Fixed during review: names shortened to "Stockfis…" at 1200×800 with an earlier version of the player panel; they are now shown in full there.

## CI

- **Reference images:** taken by `visual-baselines.yml` (label `update-visual-baselines`, run 50600160756) in the pinned container and committed by the workflow as `68ca07b` (15 PNGs). Each was reviewed: every screen is the intended one, the CvC game fits the window at 1200×800 and 1920×1080 with the last move in view, the New Game dialog shows its header and Start Game at 1200×800 and 800×600, and the daylight theme renders light.
- **CI on `923a618`** (before the images existed): the visual job failed as expected, with "A snapshot doesn't exist" for each screen.
- **CI on `7350e46`** (with the images): all four jobs green. **CI on `1763c56`** (after the independent review's workflow fix): all four jobs green; E2E 152 of 152, screenshot tests 15 of 15.

## Security & Desktop Safety

No capability, CSP, Tauri or dependency change; the app's behaviour changes only in the layout and the points above. Workflow review (SEC-1335): actions stay on the same major versions as before and the container image is pinned to `v1.62.1-noble`. CI keeps `permissions: contents: read`. In `visual-baselines.yml` only the commit job has `contents: write`; it runs none of the branch's code, checks that the branch has not moved since the images were taken, accepts only PNG files, and refuses `main`. Labels on pull requests from forks are ignored, and branch names reach the shell only through environment variables. Independent review: runs started by any other label shared the image runs' concurrency group and could cancel them; fixed so that each branch's image runs have their own group and other labels never cancel them.

## Definition of Done

- [x] Scope complete, as planned and approved on this PR (differences in the plan's "As Built")
- [x] Unit, property and integration tests green, no skips
- [x] Typecheck and lint clean
- [x] Security: workflow review done; no native or permission change
- [x] PO UX review from screenshots
- [x] Conventional commits on the branch
- [x] Reference images taken in the container and reviewed
- [x] CI green on the final head (`1763c56`, run 50607542874); merged by the owner as `423f891` on 2026-12-20
