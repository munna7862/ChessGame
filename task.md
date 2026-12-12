# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 21: Clock Times from an Imported PGN**  
Branch: `claude/p13-s21-pgn-clock-times` (claimed in coordination issue #69, Claim 25). Follows Sprint 20.

---

## Sprint Tasks Breakdown

- [x] **SM-1321**: [Scrum Master] Claim the follow-up in #69, add `planning/sprints/P13-S21-pgn-clock-times.md`.
- [x] **CDA-1321**: [Chess Domain Architect] Read `[%clk H:MM:SS]` as a chess clock shows it.
- [x] **SDET-1341**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S21.md` (`TC-P13S21-01` to `-03`, `E2E-01`).
- [x] **DEV-1321**: [Dev Architect / Senior SDE] `pgnCommentClock`, `MoveHistoryPanel` clock and label.
- [x] **SEC-1321**: [Security Officer] Display only; no IPC, capability, CSP, network or dependency changes.
- [x] **SDET-1342**: [SDET Architect] Local gates: format, lint, typecheck, `npm test`, build. E2E runs in CI.
- [x] **PO-1321**: [Product Owner] Acceptance: time left shows beside each imported move.
- [x] **DO-1321**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S21_pgn_clock_times.md`, push, open PR.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** CI + merge (`P13-S21`)
- **Sprint Status:** **READY FOR PR**
