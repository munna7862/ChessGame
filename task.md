# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 28: Export Only the Main Line**  
Branch: `claude/p13-s28-main-line-export` (claimed in coordination issue #69, Claim 32). Follows Sprint 27.

---

## Sprint Tasks Breakdown

- [x] **SM-1328**: [Scrum Master] Claim the follow-up in #69, add `planning/sprints/P13-S28-main-line-export.md`.
- [x] **CDA-1328**: [Chess Domain Architect] `mainLinePgnLine` and `pgnTreeHasSideLines` for a move tree.
- [x] **SDET-1355**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S28.md` (`TC-P13S28-01` to `-05`, `E2E-01`).
- [x] **DEV-1328**: [Dev Architect / Senior SDE] `exportPgn` `mainLineOnly` option, export dialog checkbox.
- [x] **SEC-1328**: [Security Officer] Uses the existing PGN tree parser; no IPC, capability, CSP, network or dependency changes.
- [x] **SDET-1356**: [SDET Architect] Local gates: format, lint, typecheck, `npm test`, build. E2E runs in CI.
- [x] **PO-1328**: [Product Owner] Acceptance: a ticked export holds only the main line and keeps its comments and marks.
- [x] **DO-1328**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S28_main_line_export.md`, push, open PR.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** CI + merge (`P13-S28`)
- **Sprint Status:** **READY FOR PR**
