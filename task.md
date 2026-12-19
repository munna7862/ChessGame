# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 33: Release v1.2.0**  
Branch: `claude/youthful-wright-27iijc`. Follows Sprint 32 (Endgame Trainer), merged as #108 (`07593f9`) on 2026-12-19 with CI green on its final head (`a514144`). Release chosen by the owner on 2026-12-19. Plan: `planning/sprints/P13-S33-release-v1.2.0.md`.

---

## Sprint Tasks Breakdown

- [x] **SM-1335**: [Scrum Master] Sprint plan `planning/sprints/P13-S33-release-v1.2.0.md`, authorizing the version-only change to protected files on the owner's go-ahead; claim in #69 (Claim 37).
- [x] **DEV-1339**: [Dev Architect / Senior SDE] 1.2.0 in `package.json`, `package-lock.json`, `tauri.conf.json`, `Cargo.toml`, the header badge and the About default; `README.md` status and feature list.
- [x] **SDET-1366**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S33.md` (`TC-P13S33-01` to `-03`); update the version tests and the launch E2E.
- [x] **SEC-1333**: [Security Officer] Version fields only; no capability, CSP, dependency or workflow change. Installers stay unsigned, as in earlier releases.
- [x] **SDET-1367**: [SDET Architect] Local gates: format, lint, typecheck, `npm test`, build, release-notes extraction and Playwright.
- [x] **PO-1333**: [Product Owner] `CHANGELOG.md` and `RELEASE_NOTES.md` cover everything merged since v1.1.0 (#106 to #108).
- [x] **DO-1332**: [DevOps Engineer] Sprint 32 closed out: CI green on `a514144`, merged as #108 (`07593f9`); its PR record is ticked.
- [/] **DO-1333**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S33_release_v1.2.0.md`; PR, CI green, owner merge; then the owner pushes tag `v1.2.0` once they approve the public release text. PR #109 (https://github.com/munna7862/ChessGame/pull/109); claim: https://github.com/munna7862/ChessGame/issues/69#issuecomment-7871300685.

---

## Sprint Review Comments & Refinement Loop

- [SDET] -> [DEV]: NON-BLOCKING - `README.md` still named v1.0.0 as the current release. **Fixed in this sprint:** it names v1.2.0 and links the latest release.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** CI and owner merge, then the owner's approval of the release text and the `v1.2.0` tag
- **Sprint Status:** **IN REVIEW** (all local gates green; CI pending)
