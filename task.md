# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 19: Keep the Move Tree When the Game Takes Another Move**  
Branch: `claude/p13-s19-keep-lines-on-new-move` (claimed in coordination issue #69, Claim 23). Follows Sprint 18.

---

## Sprint Tasks Breakdown

- [x] **SM-1319**: [Scrum Master] Claim the follow-up in #69, add `planning/sprints/P13-S19-keep-lines-on-new-move.md`.
- [x] **CDA-1319**: [Chess Domain Architect] The old continuation becomes a side line of the move played; a side line starting with the move played becomes the main line.
- [x] **SDET-1337**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S19.md` (`TC-P13S19-01` to `-06`, `E2E-01`), update TC-P13S10-04 and TC-P13S12-03.
- [x] **DEV-1319**: [Dev Architect / Senior SDE] `followHistory`, `GameSessionController.activePgnTree`.
- [x] **SEC-1319**: [Security Officer] No IPC, capability, CSP, network or dependency changes; saved data keeps its shape.
- [x] **SDET-1338**: [SDET Architect] Local gates: format, lint, typecheck, `npm test`, build. E2E runs in CI.
- [x] **PO-1319**: [Product Owner] Acceptance: after Undo and another move, side lines, comments and marks stay.
- [x] **DO-1319**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S19_keep_lines_on_new_move.md`, push, open PR.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** CI + merge (`P13-S19`)
- **Sprint Status:** **READY FOR PR**
