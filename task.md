# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 12: Keep Imported Side Lines (v1.1 backlog `BL-1103` follow-up)**  
Branch: `claude/p13-s12-keep-side-lines` (claimed in coordination issue #69, Claim 16). Follows Sprint 11 (#86).

---

## Sprint Tasks Breakdown

- [x] **SM-1312**: [Scrum Master] Claim the follow-up in #69 from Kira's review, add `planning/sprints/P13-S12-keep-side-lines.md`.
- [x] **CDA-1312**: [Chess Domain Architect] Export merges the imported tree's shared moves with the played moves; restore re-checks the start position and moves.
- [x] **SDET-1323**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S12.md` (`TC-P13S12-01` to `-07`, `E2E-01`) and update TC-P13S10-02 and -06.
- [x] **DEV-1312**: [Dev Architect / Senior SDE] Optional `pgnAnnotations` in the saved game, snapshot and restore, export merge.
- [x] **SEC-1312**: [Security Officer] Saved text is size-limited and validated by the schema and by re-parsing on restore; no IPC, capability, CSP, network or dependency changes.
- [x] **SDET-1324**: [SDET Architect] Local gates: format, lint, typecheck, `npm test`, build. E2E runs in CI.
- [x] **PO-1312**: [Product Owner] Acceptance: export keeps side lines after undo or more moves; side lines return after restart.
- [x] **DO-1312**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S12_keep_side_lines.md`, push, open PR.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** CI + merge (`P13-S12`)
- **Sprint Status:** **READY FOR PR**

---

## Sprint Review Comments & Refinement Loop

- `[CHESS_DOMAIN_ARCHITECT] -> [SDET_ARCHITECT]`: Restored annotations are used only when the game starts where they start and follows their main line; covered by TC-P13S12-04. Status: **APPROVED**.
- `[SECURITY_OFFICER] -> [DEV_ARCHITECT]`: The new field is optional and capped at 200,000 characters; larger annotations are left out rather than failing the save. Status: **APPROVED**.
- `[SDET_ARCHITECT] -> [PRODUCT_OWNER]`: All local gates green; no skips, no real-time sleeps. Status: **APPROVED**.
