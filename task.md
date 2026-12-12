# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 12 · Sprint 05 (Part B): Optional Evaluation Bar**  
Branch: `claude/p12-s05b-evaluation-bar` (claimed in coordination issue #69). Part A (annotations) merged in #71.

---

## Sprint Tasks Breakdown

- [x] **SM-1206**: [Scrum Master] Sync `main` (`28a4403`, after #71), claim P12-S05 part B in #69, branch `claude/p12-s05b-evaluation-bar`.
- [x] **CDA-1206**: [Chess Domain Architect] Scores normalized from side to move to White; checkmate/stalemate scored locally.
- [x] **SDET-1211**: [SDET Architect] Author `docs/testing/test_cases_catalog_P12_S05B.md` (`TC-P12S05B-01` to `-24`, `E2E-01` to `-02`).
- [x] **DEV-1209**: [Dev Architect / Senior SDE] `evaluationScore.ts`, `EvaluationBar`, `usePositionEvaluation`, `showEvalBar` setting and toggle, App wiring (`BL-1109`–`BL-1111`).
- [x] **DEV-1210**: [Dev Architect / Senior SDE] Fix `StockfishWorkerBridge` crediting a stopped search's late output to the next search.
- [x] **SEC-1206**: [Security Officer] Local worker only; no IPC, capability, CSP or network changes; setting is a validated boolean.
- [x] **SDET-1212**: [SDET Architect] Local gates: format, lint, typecheck, `npm test`, build. E2E runs in CI (browser download blocked locally).
- [x] **PO-1206**: [Product Owner] Acceptance: opt-in bar, smooth and accessible, never blocks the engine opponent, persists with backward-compatible default.
- [x] **DO-1206**: [DevOps Engineer] PR record `docs/pull_requests/pr_P12_S05B_evaluation_bar.md`, push, open PR.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** CI + merge (`P12-S05` part B), then `P12-S06` verification and acceptance
- **Sprint Status:** **READY FOR PR**

---

## Sprint Review Comments & Refinement Loop

- `[CHESS_DOMAIN_ARCHITECT] -> [SDET_ARCHITECT]`: Engine scores are side-to-move; the hook flips them for Black to move. Status: **APPROVED**.
- `[DEV_ARCHITECT] -> [SDET_ARCHITECT]`: Opponent priority relies on synchronous `cancelSearch` in effect cleanup; covered by TC-P12S05B-13 and -19. Bridge race found in review and fixed with TC-P12S05B-23/24. Status: **APPROVED**.
- `[SDET_ARCHITECT] -> [PRODUCT_OWNER]`: All local gates green; no skips, no real-time sleeps. Status: **APPROVED**.
- `[PRODUCT_OWNER] -> [DEVOPS_ENGINEER]`: Off by default; with it off the board layout is unchanged (`display: contents` wrapper). Status: **APPROVED**.
