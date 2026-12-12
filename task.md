# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 10: Side Lines from Imported PGN (v1.1 backlog `BL-1103`, part B)**  
Branch: `claude/p13-s10-pgn-variation-view` (claimed in coordination issue #69, Claim 14). Builds on the PGN variation tree (#83).

---

## Sprint Tasks Breakdown

- [x] **SM-1310**: [Scrum Master] Claim BL-1103 part B in #69, add `planning/sprints/P13-S10-pgn-variation-view.md`; open the PR only after #83 merges.
- [x] **CDA-1310**: [Chess Domain Architect] Keep the imported tree only while the played moves follow its main line; side-line positions come from the checked tree.
- [x] **SDET-1319**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S10.md` (`TC-P13S10-01` to `-13`, `E2E-01`).
- [x] **DEV-1310**: [Dev Architect / Senior SDE] Session annotations and export, `pgnAnnotations`, `SideLineView`, move list and App wiring.
- [x] **SEC-1310**: [Security Officer] UI and in-memory state only; no IPC, capability, CSP, network or dependency changes; nothing new persisted.
- [x] **SDET-1320**: [SDET Architect] Local gates: format, lint, typecheck, `npm test`, build. E2E runs in CI.
- [x] **PO-1310**: [Product Owner] Acceptance: notes and side lines in the move list, read-only side-line view with a way back, export keeps them, fits 1200×800.
- [x] **DO-1310**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S10_pgn_variation_view.md`, push, open PR.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** CI + merge (`P13-S10`)
- **Sprint Status:** **READY FOR PR**

---

## Sprint Review Comments & Refinement Loop

- `[CHESS_DOMAIN_ARCHITECT] -> [SDET_ARCHITECT]`: A move off the main line drops the tree for good, so stale side lines never show; covered by TC-P13S10-04. Status: **APPROVED**.
- `[DEV_ARCHITECT] -> [SDET_ARCHITECT]`: Export only rewrites the move text when the game is exactly the imported main line; covered by TC-P13S10-05 and -06. Status: **APPROVED**.
- `[SDET_ARCHITECT] -> [PRODUCT_OWNER]`: All local gates green; no skips, no real-time sleeps. Status: **APPROVED**.
- `[PRODUCT_OWNER] -> [DEVOPS_ENGINEER]`: Side-line moves are buttons with spoken labels; the banner's Back to game is keyboard reachable. Status: **APPROVED**.
