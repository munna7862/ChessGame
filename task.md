# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 22: Make a Side Line the Main Line**  
Branch: `claude/p13-s22-make-main-line` (claimed in coordination issue #69, Claim 26). Follows Sprint 21.

---

## Sprint Tasks Breakdown

- [x] **SM-1322**: [Scrum Master] Claim the follow-up in #69, add `planning/sprints/P13-S22-make-main-line.md`.
- [x] **CDA-1322**: [Chess Domain Architect] The whole line through a side-line move is checked on a separate board before the game changes.
- [x] **SDET-1343**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S22.md` (`TC-P13S22-01` to `-08`, `E2E-01`).
- [x] **DEV-1322**: [Dev Architect / Senior SDE] `sideLineWholeLine`, `promoteSideLine`, App button.
- [x] **SEC-1322**: [Security Officer] No IPC, capability, CSP, network or dependency changes.
- [x] **SDET-1344**: [SDET Architect] Local gates: format, lint, typecheck, `npm test`, build. E2E runs in CI.
- [x] **PO-1322**: [Product Owner] Acceptance: the shown side line becomes the game, the old moves stay as a side line.
- [x] **DO-1322**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S22_make_main_line.md`, push, open PR.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** CI + merge (`P13-S22`)
- **Sprint Status:** **READY FOR PR**
