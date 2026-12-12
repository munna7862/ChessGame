# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 15: Delete a Side Line from the Shown Move**  
Branch: `claude/p13-s15-delete-side-line` (claimed in coordination issue #69, Claim 19). Follows Sprint 14.

---

## Sprint Tasks Breakdown

- [x] **SM-1315**: [Scrum Master] Claim the follow-up in #69, add `planning/sprints/P13-S15-delete-side-line.md`.
- [x] **CDA-1315**: [Chess Domain Architect] Cutting or removing a line keeps the rest of the tree valid; the move shown next is the one before.
- [x] **SDET-1329**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S15.md` (`TC-P13S15-01` to `-06`, `E2E-01`).
- [x] **DEV-1315**: [Dev Architect / Senior SDE] `deleteSideLineFrom`, `GameSessionController.deleteSideLine`, App button and confirmation.
- [x] **SEC-1315**: [Security Officer] UI and domain only; no IPC, capability, CSP, network or dependency changes.
- [x] **SDET-1330**: [SDET Architect] Local gates: format, lint, typecheck, `npm test`, build. E2E runs in CI.
- [x] **PO-1315**: [Product Owner] Acceptance: asks first, cuts the line, kept on export and restart; game unchanged.
- [x] **DO-1315**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S15_delete_side_line.md`, push, open PR.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** CI + merge (`P13-S15`)
- **Sprint Status:** **READY FOR PR**

---

## Sprint Review Comments & Refinement Loop

- `[CHESS_DOMAIN_ARCHITECT] -> [SDET_ARCHITECT]`: First-move, later-move and nested deletions covered by TC-P13S15-01 to -03. Status: **APPROVED**.
- `[SDET_ARCHITECT] -> [PRODUCT_OWNER]`: All local gates green; no skips, no real-time sleeps. Status: **APPROVED**.
