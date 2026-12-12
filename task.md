# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 27: Export a PGN Without Comment Commands**  
Branch: `claude/p13-s27-plain-export` (claimed in coordination issue #69, Claim 31). Follows Sprint 26.

---

## Sprint Tasks Breakdown

- [x] **SM-1327**: [Scrum Master] Claim the follow-up in #69, add `planning/sprints/P13-S27-plain-export.md`.
- [x] **CDA-1327**: [Chess Domain Architect] `plainPgnLine` leaves `[%…]` commands out of a move tree's comments.
- [x] **SDET-1353**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S27.md` (`TC-P13S27-01` to `-05`, `E2E-01`).
- [x] **DEV-1327**: [Dev Architect / Senior SDE] `exportPgn` `plainComments` option, export dialog checkbox.
- [x] **SEC-1327**: [Security Officer] Comments are parsed by the existing bounded regex; no IPC, capability, CSP, network or dependency changes.
- [x] **SDET-1354**: [SDET Architect] Local gates: format, lint, typecheck, `npm test`, build. E2E runs in CI.
- [x] **PO-1327**: [Product Owner] Acceptance: a ticked export holds no commands and keeps everything else.
- [x] **DO-1327**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S27_plain_export.md`, push, open PR.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** CI + merge (`P13-S27`)
- **Sprint Status:** **READY FOR PR**
