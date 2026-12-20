# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 36: Release v1.3.0**  
Branch: `claude/youthful-wright-27iijc`. Follows Sprint 35 (Layout Fixes and Visual Tests), merged as #111 (`423f891`) on 2026-12-20 with CI green on its final head (`1763c56`). Release chosen by the owner on 2026-12-20. Plan: `planning/sprints/P13-S36-release-v1.3.0.md`.

---

## Sprint Tasks Breakdown

- [x] **SM-1340**: [Scrum Master] Sprint plan `planning/sprints/P13-S36-release-v1.3.0.md`, authorizing the version-only change to protected files on the owner's go-ahead; claim in #69 (Claim 40).
- [x] **DEV-1348**: [Dev Architect / Senior SDE] 1.3.0 in `package.json`, `package-lock.json`, `tauri.conf.json`, `Cargo.toml`, the header badge and the About default; `README.md` status.
- [x] **SDET-1372**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S36.md` (`TC-P13S36-01` to `-03`); update the version tests and the launch E2E.
- [x] **SEC-1336**: [Security Officer] Version fields only; no capability, CSP, dependency or workflow change. Installers stay unsigned, as in earlier releases.
- [x] **SDET-1373**: [SDET Architect] Local gates: format, lint, typecheck, `npm test`, build, release-notes extraction and Playwright.
- [x] **PO-1337**: [Product Owner] `CHANGELOG.md` and `RELEASE_NOTES.md` cover everything merged since v1.2.0 (#110 and #111).
- [x] **DO-1336**: [DevOps Engineer] Sprint 35 closed out: CI green on `1763c56`, merged as #111 (`423f891`); its PR record is ticked.
- [/] **DO-1337**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S36_release_v1.3.0.md`; PR, CI green, owner merge; then the owner pushes tag `v1.3.0` once they approve the public release text. PR #112 (https://github.com/munna7862/ChessGame/pull/112); claim: https://github.com/munna7862/ChessGame/issues/69#issuecomment-7884796790.

---

## Sprint Review Comments & Refinement Loop

- [SDET] -> [DEV]: NON-BLOCKING - Two version checks write the version as a regular expression (`/version\s*=\s*"1\.2\.0"/` in `releaseVersioning.test.ts` and `releaseBaselineValidation.test.ts`), which a plain text replacement misses. **Fixed in this sprint**; both now expect 1.3.0.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** CI and owner merge, then the owner's approval of the release text and the `v1.3.0` tag
- **Sprint Status:** **IN REVIEW** (all local gates green; CI pending)
