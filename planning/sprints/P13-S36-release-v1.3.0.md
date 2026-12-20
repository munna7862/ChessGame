# Phase 13 · Sprint 36: Release v1.3.0

## Sprint Objective

Prepare ChessForge v1.3.0 for publication: one version across every manifest, a changelog entry and release notes for everything merged since v1.2.0 (#110 and #111), so the tag `v1.3.0` runs `release.yml` and publishes the right notes.

## Origin

Release chosen by the owner on 2026-12-20 ("Prepare v1.3.0 release"), after Sprint 35 (Layout Fixes and Visual Tests) merged as #111 (`423f891`) with CI green on its final head (`1763c56`). No new features.

## Authorization of Protected Files

The owner's go-ahead on 2026-12-20 authorizes, as for v1.1.0 and v1.2.0, a version-only change to the Tier 1 files `package.json` and `package-lock.json` (the root `version` fields) and the Tier 2 file `src-tauri/tauri.conf.json` (`version` only), and to `src-tauri/Cargo.toml` (`version` only). No dependency, tooling, capability, CSP or workflow change.

## Version

`1.3.0`: a minor release under Semantic Versioning. It adds puzzles and fixes layout bugs without breaking saved data: a v1.2.0 save loads unchanged, and puzzle progress is an addition to the saved data's metadata.

## Changes Since v1.2.0

- #110 (P13-S34): Puzzles, 600 bundled Lichess puzzles (CC0) with a daily puzzle, practice by difficulty and theme, and saved streaks.
- #111 (P13-S35): the page no longer scrolls as moves are played; New Game dialog and Settings tabs fit; stepping back pauses a Computer vs Computer game; player panels stay one line high; names and ply counts in the result and resume dialogs. Also layout guards and screenshot tests, which do not change the app.

## Scope

1. `1.3.0` in `package.json`, `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, the header badge and the About dialog's default.
2. `CHANGELOG.md` `[1.3.0]` entry and a `# ChessForge v1.3.0 Release Notes` section at the top of `RELEASE_NOTES.md`, which `scripts/extract_release_notes.mjs` turns into the release body.
3. Version tests and the launch E2E updated; new tests that the release body for `v1.3.0` holds only the new notes and that the older bodies are unchanged.
4. `README.md` status names v1.3.0.
5. Sprint 35 closed out: its PR record ticks CI green and the merge.
6. The reference screenshots need no update: the screenshot tests hide the version badge (`tests/e2e/visual/screenshot.css`), and the About dialog is not among the screens.
7. After merge and the owner's approval of the public text: the owner pushes the annotated tag `v1.3.0` on main, which runs the release workflow. The installers stay unsigned, as before.

## Out of Scope

- Any feature or behaviour change.
- Signing the installers.

## Expected Files

- `package.json`, `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`
- `src/components/Header.tsx`, `src/components/AboutModal.tsx`
- `CHANGELOG.md`, `RELEASE_NOTES.md`, `README.md`
- `src/test/releaseVersioning.test.ts`, `src/test/windowsPackaging.test.ts`, `src/test/releaseBaselineValidation.test.ts`, `src/test/releaseCandidateValidation.test.ts`, `src/App.test.tsx`, `src/test/releaseV130.test.ts` (new), `tests/e2e/app-launch.spec.ts`
- `docs/testing/test_cases_catalog_P13_S36.md`, `docs/pull_requests/pr_P13_S36_release_v1.3.0.md`, `docs/pull_requests/pr_P13_S35_layout_fixes_and_visual_tests.md`, `task.md`

## Acceptance Criteria

- [x] Every manifest, the header and the About dialog say 1.3.0.
- [x] The extracted release body for `v1.3.0` is the 1.3.0 section only; the v1.2.0, v1.1.0 and v1.0.0 bodies are unchanged.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, screenshot tests, build, Windows Tauri compilation.
