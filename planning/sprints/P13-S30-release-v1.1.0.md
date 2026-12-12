# Phase 13 · Sprint 30: Release v1.1.0

## Sprint Objective

Prepare ChessForge v1.1.0 for publication: one version across every manifest, a changelog entry and release notes for everything merged since v1.0.0 (#65 to #104), so the tag `v1.1.0` runs `release.yml` and publishes the right notes.

## Origin

Release authorized by the owner on 2026-12-12 ("Publish the new version for ChessGame") and claimed in #69 (Claim 34). No new features.

## Authorization of Protected Files

This sprint plan explicitly authorizes a version-only change to the Tier 1 files `package.json` and `package-lock.json` (the root `version` fields) and the Tier 2 file `src-tauri/tauri.conf.json` (`version` only). No dependency, tooling, capability or CSP change.

## Version

`1.1.0`: a minor release under Semantic Versioning, since it adds features without breaking saved data or the v1.0.0 behaviour, and it delivers the v1.1 post-release backlog.

## Scope

1. `1.1.0` in `package.json`, `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, the header badge and the About dialog's default.
2. `CHANGELOG.md` `[1.1.0]` entry and a `# ChessForge v1.1.0 Release Notes` section at the top of `RELEASE_NOTES.md`, which `scripts/extract_release_notes.mjs` turns into the release body.
3. Version tests updated; new tests that the release body for `v1.1.0` holds only the new notes.
4. After merge and the owner's approval of the public text: annotated tag `v1.1.0` on main, which runs the release workflow. The installers stay unsigned, as in v1.0.0, unless signing secrets are configured.

## Expected Files

- `package.json`, `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`
- `src/components/Header.tsx`, `src/components/AboutModal.tsx`
- `CHANGELOG.md`, `RELEASE_NOTES.md`
- `src/test/releaseVersioning.test.ts`, `src/test/windowsPackaging.test.ts`, `src/test/releaseBaselineValidation.test.ts`, `src/test/releaseCandidateValidation.test.ts`, `src/App.test.tsx`, `src/test/releaseV110.test.ts` (new), `tests/e2e/app-launch.spec.ts`
- `docs/testing/test_cases_catalog_P13_S30.md`, `docs/pull_requests/pr_P13_S30_release_v1.1.0.md`, `task.md`

## Acceptance Criteria

- [ ] Every manifest and the header say 1.1.0.
- [ ] The extracted release body for `v1.1.0` is the 1.1.0 section only; the v1.0.0 body is unchanged.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build, Windows Tauri compilation.
