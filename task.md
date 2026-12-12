# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 20: PGN Comment Commands and Drawings**  
Branch: `claude/p13-s20-pgn-drawings` (claimed in coordination issue #69, Claim 24). Follows Sprint 19.

---

## Sprint Tasks Breakdown

- [x] **SM-1320**: [Scrum Master] Claim the follow-up in #69, add `planning/sprints/P13-S20-pgn-drawings.md`.
- [x] **CDA-1320**: [Chess Domain Architect] Read `[%cal]` and `[%csl]` drawings and split commands from a comment's words.
- [x] **SDET-1339**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S20.md` (`TC-P13S20-01` to `-06`, `E2E-01`).
- [x] **DEV-1320**: [Dev Architect / Senior SDE] `pgnCommentCommands.ts`, move list and side lines, `Board.moveDrawings`, App wiring.
- [x] **SEC-1320**: [Security Officer] Comment text is rendered as text; no IPC, capability, CSP, network or dependency changes.
- [x] **SDET-1340**: [SDET Architect] Local gates: format, lint, typecheck, `npm test`, build. E2E runs in CI.
- [x] **PO-1320**: [Product Owner] Acceptance: commands hidden, drawings shown, commands kept.
- [x] **DO-1320**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S20_pgn_drawings.md`, push, open PR.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** CI + merge (`P13-S20`)
- **Sprint Status:** **READY FOR PR**
