# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 16: Comments on Moves**  
Branch: `claude/p13-s16-move-comments` (claimed in coordination issue #69, Claim 20). Follows Sprint 15.

---

## Sprint Tasks Breakdown

- [x] **SM-1316**: [Scrum Master] Claim the follow-up in #69, add `planning/sprints/P13-S16-move-comments.md`.
- [x] **CDA-1316**: [Chess Domain Architect] Comments are one line, at most 2,000 characters, and written with the existing `}` escaping.
- [x] **SDET-1331**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S16.md` (`TC-P13S16-01` to `-07`, `E2E-01`).
- [x] **DEV-1316**: [Dev Architect / Senior SDE] `setMoveComment`, `GameSessionController.setMoveComment`, `MoveCommentModal`, App wiring.
- [x] **SEC-1316**: [Security Officer] Comments are rendered as text, never HTML; saved size stays within the Sprint 12 bound. No IPC, capability, CSP, network or dependency changes.
- [x] **SDET-1332**: [SDET Architect] Local gates: format, lint, typecheck, `npm test`, build. E2E runs in CI.
- [x] **PO-1316**: [Product Owner] Acceptance: add, change, remove comments on game and side-line moves; kept on export and restart.
- [x] **DO-1316**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S16_move_comments.md`, push, open PR.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** CI + merge (`P13-S16`)
- **Sprint Status:** **READY FOR PR**

---

## Sprint Review Comments & Refinement Loop

- `[CHESS_DOMAIN_ARCHITECT] -> [SDET_ARCHITECT]`: A `}` in a comment cannot end it early; covered by TC-P13S16-02. Status: **APPROVED**.
- `[SDET_ARCHITECT] -> [PRODUCT_OWNER]`: All local gates green; no skips, no real-time sleeps. Status: **APPROVED**.
