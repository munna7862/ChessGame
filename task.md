# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 04: Coordinate Training (v1.1 backlog `BL-1109`, part A)**  
Branch: `claude/p13-s04-coordinate-trainer` (claimed in coordination issue #69). Opening name (`BL-1102`) is in #75, multi-line analysis (`BL-1104`) in #76 and post-game analysis (`BL-1106` part A) in #77.

---

## Sprint Tasks Breakdown

- [x] **SM-1304**: [Scrum Master] Sync `main` (`49bf59e`, after #73), claim BL-1109 part A in #69, add `planning/sprints/P13-S04-coordinate-trainer.md`.
- [x] **CDA-1304**: [Chess Domain Architect] Board order and square colours for either side; targets never repeat the previous square.
- [x] **SDET-1307**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S04.md` (`TC-P13S04-01` to `-16`, `E2E-01` to `-02`).
- [x] **DEV-1304**: [Dev Architect / Senior SDE] `coordinateTrainer.ts`, `useCoordinateTrainer`, `CoordinateTrainerModal`, dock button, App wiring.
- [x] **SEC-1304**: [Security Officer] UI only; no IPC, capability, CSP, network or dependency changes; nothing persisted.
- [x] **SDET-1308**: [SDET Architect] Local gates: format, lint, typecheck, `npm test`, build. E2E runs in CI.
- [x] **PO-1304**: [Product Owner] Acceptance: timed round with result and best score, either side, optional coordinates, fits 1200×800.
- [x] **DO-1304**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S04_coordinate_trainer.md`, push, open PR.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** CI + merge (`P13-S04`), then BL-1109 part B or BL-1106 part B
- **Sprint Status:** **READY FOR PR**

---

## Sprint Review Comments & Refinement Loop

- `[CHESS_DOMAIN_ARCHITECT] -> [SDET_ARCHITECT]`: Black's view reverses both ranks and files; covered by TC-P13S04-03 and -13. Status: **APPROVED**.
- `[DEV_ARCHITECT] -> [SDET_ARCHITECT]`: The clock reads `Date.now()` against a fixed end time, so a slow tick cannot stretch a round; covered by TC-P13S04-09 with fake timers. Status: **APPROVED**.
- `[SDET_ARCHITECT] -> [PRODUCT_OWNER]`: All local gates green; no skips, no real-time sleeps. Status: **APPROVED**.
- `[PRODUCT_OWNER] -> [DEVOPS_ENGINEER]`: Training is separate from the game and changes nothing in it. Status: **APPROVED**.
