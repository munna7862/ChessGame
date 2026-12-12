# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 13: Opening Name Follows the Side Line**  
Branch: `claude/p13-s13-side-line-opening` (claimed in coordination issue #69, Claim 17). Follows Sprint 12.

---

## Sprint Tasks Breakdown

- [x] **SM-1313**: [Scrum Master] Claim the fix in #69, add `planning/sprints/P13-S13-side-line-opening.md`.
- [x] **CDA-1313**: [Chess Domain Architect] A side-line id resolves to the moves from the start; ids that name no move resolve to nothing.
- [x] **SDET-1325**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S13.md` (`TC-P13S13-01` to `-04`, `E2E-01`).
- [x] **DEV-1313**: [Dev Architect / Senior SDE] `sideLinePathNodes`, `positionFens` in `useOpeningClassification`, App wiring.
- [x] **SEC-1313**: [Security Officer] UI only; no IPC, capability, CSP, network, persistence or dependency changes.
- [x] **SDET-1326**: [SDET Architect] Local gates: format, lint, typecheck, `npm test`, build. E2E runs in CI.
- [x] **PO-1313**: [Product Owner] Acceptance: side line names its own opening; Back to game restores the game's.
- [x] **DO-1313**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S13_side_line_opening.md`, push, open PR.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** CI + merge (`P13-S13`)
- **Sprint Status:** **READY FOR PR**

---

## Sprint Review Comments & Refinement Loop

- `[CHESS_DOMAIN_ARCHITECT] -> [SDET_ARCHITECT]`: Nested ids take each side line up to the move it branches from; covered by TC-P13S13-01 and -02. Status: **APPROVED**.
- `[SDET_ARCHITECT] -> [PRODUCT_OWNER]`: All local gates green; no skips, no real-time sleeps. Status: **APPROVED**.
