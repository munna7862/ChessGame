# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 30: Release v1.1.0**  
Branch: `claude/release-v1.1.0` (claimed in coordination issue #69, Claim 34). Follows Sprint 29; release authorized by the owner on 2026-12-12.

---

## Sprint Tasks Breakdown

- [x] **SM-1330**: [Scrum Master] Claim the release in #69, add `planning/sprints/P13-S30-release-v1.1.0.md` authorizing the version-only change to protected files.
- [x] **DEV-1330**: [Dev Architect / Senior SDE] 1.1.0 in `package.json`, `package-lock.json`, `tauri.conf.json`, `Cargo.toml`, header badge and About default.
- [x] **SDET-1359**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S30.md` (`TC-P13S30-01` to `-03`); update the version tests.
- [x] **SEC-1330**: [Security Officer] Version fields only; no capability, CSP, dependency or workflow change. Installers stay unsigned, as in v1.0.0.
- [x] **SDET-1360**: [SDET Architect] Local gates: format, lint, typecheck, `npm test`, build, release-notes extraction. E2E runs in CI.
- [x] **PO-1330**: [Product Owner] `CHANGELOG.md` and `RELEASE_NOTES.md` cover everything merged since v1.0.0 (#65 to #104).
- [ ] **DO-1330**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S30_release_v1.1.0.md`, merge, then tag `v1.1.0` once the owner approves the public release text.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** CI + merge, then owner approval to tag `v1.1.0` (`P13-S30`)
- **Sprint Status:** **READY FOR PR**
