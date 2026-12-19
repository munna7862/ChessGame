# Phase 13 · Sprint 33: Release v1.2.0

## Sprint Objective

Prepare ChessForge v1.2.0 for publication: one version across every manifest, a changelog entry and release notes for everything merged since v1.1.0 (#106 to #108), so the tag `v1.2.0` runs `release.yml` and publishes the right notes.

## Origin

Release chosen by the owner on 2026-12-19 ("Prepare v1.2.0 release"), after Sprint 32 (Endgame Trainer) merged as #108 (`07593f9`) with CI green on its final head (`a514144`). No new features.

## Authorization of Protected Files

The owner's go-ahead on 2026-12-19 authorizes, as for v1.1.0, a version-only change to the Tier 1 files `package.json` and `package-lock.json` (the root `version` fields) and the Tier 2 file `src-tauri/tauri.conf.json` (`version` only), and to `src-tauri/Cargo.toml` (`version` only). No dependency, tooling, capability, CSP or workflow change.

## Version

`1.2.0`: a minor release under Semantic Versioning. It adds two features and fixes bugs without breaking saved data: a v1.1.0 save loads unchanged, and the new mode and the trainer's progress are additions to the saved data.

## Changes Since v1.1.0

- #106 (P13-S31): Computer vs Computer, with a level per side, Pause/Resume and Fast/Normal/Slow. Fixes: recovered clock times, the moves of a game from a custom position on recovery, PGN move numbers from a position with Black to move.
- #107 (docs): the P13-S32 plan.
- #108 (P13-S32): Endgame Trainer with eight drills. Fixes: Resign during the engine's turn, and the move list of a game that starts with Black to move.

## Scope

1. `1.2.0` in `package.json`, `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, the header badge and the About dialog's default.
2. `CHANGELOG.md` `[1.2.0]` entry and a `# ChessForge v1.2.0 Release Notes` section at the top of `RELEASE_NOTES.md`, which `scripts/extract_release_notes.mjs` turns into the release body.
3. Version tests and the launch E2E updated; new tests that the release body for `v1.2.0` holds only the new notes and that the older bodies are unchanged.
4. `README.md` status names v1.2.0 and links the latest release; the feature list names the new mode and the trainer.
5. Sprint 32 closed out: its PR record ticks CI green and the merge.
6. After merge and the owner's approval of the public text: the owner pushes the annotated tag `v1.2.0` on main, which runs the release workflow. (Pushing the v1.1.0 tag from Claude's environment was refused, so the owner pushes it.) The installers stay unsigned, as before, unless signing secrets are configured.

## Out of Scope

- Any feature or behaviour change.
- Signing the installers.

## Expected Files

- `package.json`, `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`
- `src/components/Header.tsx`, `src/components/AboutModal.tsx`
- `CHANGELOG.md`, `RELEASE_NOTES.md`, `README.md`
- `src/test/releaseVersioning.test.ts`, `src/test/windowsPackaging.test.ts`, `src/test/releaseBaselineValidation.test.ts`, `src/test/releaseCandidateValidation.test.ts`, `src/App.test.tsx`, `src/test/releaseV120.test.ts` (new), `tests/e2e/app-launch.spec.ts`
- `docs/testing/test_cases_catalog_P13_S33.md`, `docs/pull_requests/pr_P13_S33_release_v1.2.0.md`, `docs/pull_requests/pr_P13_S32_endgame_trainer.md`, `task.md`

## Acceptance Criteria

- [x] Every manifest, the header and the About dialog say 1.2.0.
- [x] The extracted release body for `v1.2.0` is the 1.2.0 section only; the v1.1.0 and v1.0.0 bodies are unchanged.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build, Windows Tauri compilation.
