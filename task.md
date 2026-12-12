# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 02: Multi-Line Engine Analysis (v1.1 backlog `BL-1104`)**  
Branch: `claude/p13-s02-multipv-analysis` (claimed in coordination issue #69). Opening name (`BL-1102`) is in #75.

---

## Sprint Tasks Breakdown

- [x] **SM-1302**: [Scrum Master] Sync `main`, claim BL-1104 in #69, add `planning/sprints/P13-S02-multipv-analysis.md`.
- [x] **CDA-1302**: [Chess Domain Architect] Line scores normalized to White's side; moves shown as numbered SAN from the displayed position.
- [x] **SDET-1303**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S02.md` (`TC-P13S02-01` to `-16`, `E2E-01` to `-02`).
- [x] **DEV-1302**: [Dev Architect / Senior SDE] UCI `multipv`, `SEARCH.multiPv`, bridge MultiPV switching, `lines` in `usePositionEvaluation`, `engineLines` setting and control, `EngineLinesPanel`, App wiring.
- [x] **SEC-1302**: [Security Officer] Local worker only; no IPC, capability, CSP, network or dependency changes; setting is a validated integer 0–5.
- [x] **SDET-1304**: [SDET Architect] Local gates: format, lint, typecheck, `npm test`, build. E2E runs in CI.
- [x] **PO-1302**: [Product Owner] Acceptance: off by default, real lines with scores, opponent unaffected, fits the sidebar.
- [x] **DO-1302**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S02_multipv_analysis.md`, push, open PR.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** CI + merge (`P13-S02`), then the next v1.1 backlog item
- **Sprint Status:** **READY FOR PR**

---

## Sprint Review Comments & Refinement Loop

- `[CHESS_DOMAIN_ARCHITECT] -> [SDET_ARCHITECT]`: MultiPV is engine-wide in UCI, so the bridge resets it to 1 before any search that does not ask for lines; covered by TC-P13S02-02 and -16. Status: **APPROVED**.
- `[DEV_ARCHITECT] -> [SDET_ARCHITECT]`: Only line 1 updates the bar's score, so the bar never shows a weaker line's score; covered by TC-P13S02-07. Status: **APPROVED**.
- `[SDET_ARCHITECT] -> [PRODUCT_OWNER]`: All local gates green; no skips, no real-time sleeps. Status: **APPROVED**.
- `[PRODUCT_OWNER] -> [DEVOPS_ENGINEER]`: Panel is informational and never blocks play; with it off nothing changes. Status: **APPROVED**.
