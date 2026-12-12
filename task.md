# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 29: Export the Game Review's Marks**  
Branch: `claude/p13-s29-export-review-marks` (claimed in coordination issue #69, Claim 33). Follows Sprint 28.

---

## Sprint Tasks Breakdown

- [x] **SM-1329**: [Scrum Master] Claim the follow-up in #69, add `planning/sprints/P13-S29-export-review-marks.md`.
- [x] **CDA-1329**: [Chess Domain Architect] `reportPgnMarks` turns a review into one NAG per move.
- [x] **SDET-1357**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S29.md` (`TC-P13S29-01` to `-04`, `E2E-01`).
- [x] **DEV-1329**: [Dev Architect / Senior SDE] `exportPgn` `reviewMarks` option, export dialog checkbox, App wiring.
- [x] **SEC-1329**: [Security Officer] Uses the existing PGN tree parser; no IPC, capability, CSP, network or dependency changes.
- [x] **SDET-1358**: [SDET Architect] Local gates: format, lint, typecheck, `npm test`, build. E2E runs in CI.
- [x] **PO-1329**: [Product Owner] Acceptance: a ticked export carries the review's marks and keeps the moves' own.
- [x] **DO-1329**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S29_export_review_marks.md`, push, open PR.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** CI + merge (`P13-S29`)
- **Sprint Status:** **READY FOR PR**
