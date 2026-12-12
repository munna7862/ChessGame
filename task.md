# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 25: Export Engine Evaluations into the PGN**  
Branch: `claude/p13-s25-export-evals` (claimed in coordination issue #69, Claim 29). Follows Sprint 24.

---

## Sprint Tasks Breakdown

- [x] **SM-1325**: [Scrum Master] Claim the follow-up in #69, add `planning/sprints/P13-S25-export-evals.md`.
- [x] **CDA-1325**: [Chess Domain Architect] `formatPgnEval` and `withPgnEval` write `[%eval]` into a comment.
- [x] **SDET-1349**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S25.md` (`TC-P13S25-01` to `-06`, `E2E-01`).
- [x] **DEV-1325**: [Dev Architect / Senior SDE] `scoreAfter`, `reportPgnEvals`, `exportPgn` options, export dialog box, App wiring.
- [x] **SEC-1325**: [Security Officer] Only numbers the app computed are written; no IPC, capability, CSP, network or dependency changes.
- [x] **SDET-1350**: [SDET Architect] Local gates: format, lint, typecheck, `npm test`, build. E2E runs in CI.
- [x] **PO-1325**: [Product Owner] Acceptance: a reviewed game exports with its evaluations and imports back with them.
- [x] **DO-1325**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S25_export_evals.md`, push, open PR.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** CI + merge (`P13-S25`)
- **Sprint Status:** **READY FOR PR**
