# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 32: Endgame Trainer**  
Branch: `claude/youthful-wright-27iijc`. Follows Sprint 31 (Computer vs Computer), merged as #106 (`cac2567`) on 2026-12-19 with CI green on its final head (`34ea1f1`). Chosen by the owner on 2026-12-19. Plan: `planning/sprints/P13-S32-endgame-trainer.md`.

---

## Sprint Tasks Breakdown

- [x] **SM-1333**: [Scrum Master] Sprint plan `planning/sprints/P13-S32-endgame-trainer.md`; scope, out of scope and open decisions.
- [ ] **SM-1334**: [Scrum Master] Owner decisions on engine strength, hold-drill length, saved progress and undo; claim in #69.
- [x] **CDA-1333**: [Chess Domain Architect] Eight drill positions checked: legal with chess.js, and their results confirmed with the bundled Stockfish (catalog §2.1). The first opposition position was a White win and was replaced.
- [x] **SDET-1364**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S32.md` (`TC-P13S32-01` to `-11`, `-E2E-01`).
- [ ] **DEV-1336**: [Dev Architect / Senior SDE] Drill list and goal function (`endgameDrills.ts`, `endgameTrainer.ts`).
- [ ] **DEV-1337**: [Dev Architect / Senior SDE] Trainer dialog, goal bar, result dialog goal line, Try again, Restart, Next drill and Exit drill; eval bar and engine lines hidden during a drill.
- [ ] **DEV-1338**: [Dev Architect / Senior SDE] Saved progress in `metadata.endgameTrainer` through new `PersistenceService` methods.
- [ ] **SEC-1332**: [Security Officer] Confirm no capability, CSP, dependency, Tauri or workflow change; the saved progress is validated with Zod on read.
- [ ] **SDET-1365**: [SDET Architect] Script the catalog; run format, lint, typecheck, `npm test`, build and Playwright.
- [ ] **PO-1332**: [Product Owner] UX review of the dialog, the goal bar and the result dialog from screenshots.
- [ ] **DO-1332**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S32_endgame_trainer.md`; PR, CI green, owner merge.

---

## Sprint Review Comments & Refinement Loop

_No review comments yet._

---

## Persona Handoff Status

- **Current Persona:** Scrum Master
- **Handoff Target:** Owner review of the plan and its open decisions, then SDET Architect and Dev Architect
- **Sprint Status:** **PLANNED**
