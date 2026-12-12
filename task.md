# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 06: Advantage Graph and Move Marks (v1.1 backlog `BL-1106`, part B)**  
Branch: `claude/p13-s06-analysis-graph` (claimed in coordination issue #69). Builds on post-game analysis (`BL-1106` part A, #77). Coordinate training (#78) and blindfold mode (#79) are separate PRs.

---

## Sprint Tasks Breakdown

- [x] **SM-1306**: [Scrum Master] Claim BL-1106 part B in #69, add `planning/sprints/P13-S06-analysis-graph.md`; open the PR only after #77 merges.
- [x] **CDA-1306**: [Chess Domain Architect] Plot White's winning chances from the report, the right way round for either mover.
- [x] **SDET-1311**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S06.md` (`TC-P13S06-01` to `-12`, `E2E-01` to `-02`).
- [x] **DEV-1306**: [Dev Architect / Senior SDE] `advantageSeries`, `AdvantageGraph`, `MoveHistoryPanel` marks, App wiring.
- [x] **SEC-1306**: [Security Officer] UI only; no IPC, capability, CSP, network or dependency changes; nothing persisted.
- [x] **SDET-1312**: [SDET Architect] Local gates: format, lint, typecheck, `npm test`, build. E2E runs in CI.
- [x] **PO-1306**: [Product Owner] Acceptance: graph with markers and cursor, marks in the move list, both clear when the game changes, fits 1200×800.
- [x] **DO-1306**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S06_analysis_graph.md`, push, open PR.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** CI + merge (`P13-S06`)
- **Sprint Status:** **READY FOR PR**

---

## Sprint Review Comments & Refinement Loop

- `[CHESS_DOMAIN_ARCHITECT] -> [SDET_ARCHITECT]`: The graph is always from White's side; a Black-first game is covered by TC-P13S06-02. Status: **APPROVED**.
- `[DEV_ARCHITECT] -> [SDET_ARCHITECT]`: Graph and marks come from the same report that the panel uses, so they go stale together; covered by TC-P13S06-12. Status: **APPROVED**.
- `[SDET_ARCHITECT] -> [PRODUCT_OWNER]`: All local gates green; no skips, no real-time sleeps. Status: **APPROVED**.
- `[PRODUCT_OWNER] -> [DEVOPS_ENGINEER]`: Marked moves stay keyboard reachable as buttons on the graph and in the move list. Status: **APPROVED**.
