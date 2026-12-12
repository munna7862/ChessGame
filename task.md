# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 17: Move Marks**  
Branch: `claude/p13-s17-move-marks` (claimed in coordination issue #69, Claim 21). Follows Sprint 16.

---

## Sprint Tasks Breakdown

- [x] **SM-1317**: [Scrum Master] Claim the follow-up in #69, add `planning/sprints/P13-S17-move-marks.md`.
- [x] **CDA-1317**: [Chess Domain Architect] A move has at most one of `$1`–`$6`; other NAGs are kept after it.
- [x] **SDET-1333**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S17.md` (`TC-P13S17-01` to `-05`, `E2E-01`).
- [x] **DEV-1317**: [Dev Architect / Senior SDE] `setMoveMarkNag`, `GameSessionController.annotateMove`, Mark choice in the Annotate dialog.
- [x] **SEC-1317**: [Security Officer] UI and domain only; no IPC, capability, CSP, network or dependency changes.
- [x] **SDET-1334**: [SDET Architect] Local gates: format, lint, typecheck, `npm test`, build. E2E runs in CI.
- [x] **PO-1317**: [Product Owner] Acceptance: set, change and clear marks; shown, exported and kept on restart.
- [x] **DO-1317**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S17_move_marks.md`, push, open PR.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** CI + merge (`P13-S17`)
- **Sprint Status:** **READY FOR PR**

---

## Sprint Review Comments & Refinement Loop

- `[CHESS_DOMAIN_ARCHITECT] -> [SDET_ARCHITECT]`: Other NAGs survive a mark change; covered by TC-P13S17-01 and -02. Status: **APPROVED**.
- `[SDET_ARCHITECT] -> [PRODUCT_OWNER]`: All local gates green; no skips, no real-time sleeps. Status: **APPROVED**.
