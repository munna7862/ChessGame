# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 31: Computer vs Computer**  
Branch: `claude/youthful-wright-27iijc`. Follows Sprint 30 (v1.1.0, tagged). Requested by the owner on 2026-12-19. Plan: `planning/sprints/P13-S31-computer-vs-computer.md`.

---

## Sprint Tasks Breakdown

- [x] **SM-1331**: [Scrum Master] Sprint plan `planning/sprints/P13-S31-computer-vs-computer.md`; scope, out of scope and open decisions.
- [ ] **SM-1332**: [Scrum Master] Owner sign-off on the open decisions; claim in #69 (Claim 35).
- [x] **CDA-1331**: [Chess Domain Architect] Confirmed draws (threefold, 50-move, insufficient material) end the game on their own, so an engine game always ends. No domain change.
- [x] **SDET-1361**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S31.md` (`TC-P13S31-01` to `-11`, `-E2E-01`).
- [ ] **DEV-1331**: [Dev Architect / Senior SDE] `engine_vs_engine` mode, per-side difficulty in `resolveNewGameSession`, third card in the New Game dialog.
- [ ] **DEV-1332**: [Dev Architect / Senior SDE] `paused` and `moveDelayMs` in `useEngineOpponent`; `EnginePlaybackBar` with Pause/Resume and speed; clocks pause with it.
- [ ] **DEV-1333**: [Dev Architect / Senior SDE] Mode checks in `App.tsx` (input, undo, hint, resign, draw offer, side lines); recovery label and start paused.
- [ ] **SEC-1331**: [Security Officer] Confirm no capability, CSP, dependency or workflow change; engine stays one worker.
- [ ] **SDET-1362**: [SDET Architect] Script the catalog; local gates: format, lint, typecheck, `npm test`, build. E2E in CI.
- [ ] **PO-1331**: [Product Owner] UX review: playback bar, speed feel, labels, recovery behaviour.
- [ ] **DO-1331**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S31_computer_vs_computer.md` and draft PR.

---

## Sprint Review Comments & Refinement Loop

_None yet._

---

## Persona Handoff Status

- **Current Persona:** Scrum Master
- **Handoff Target:** Owner sign-off on the open decisions, then Dev Architect / Senior SDE (`DEV-1331`)
- **Sprint Status:** **PLANNED — AWAITING OWNER SIGN-OFF**
