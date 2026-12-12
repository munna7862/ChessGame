# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 01: Opening Name & ECO Code (v1.1 backlog `BL-1102`)**  
Branch: `claude/p13-s01-eco-opening-classifier` (claimed in coordination issue #69). Phase 12 complete; v1.1 backlog work started at the owner's direction.

---

## Sprint Tasks Breakdown

- [x] **SM-1301**: [Scrum Master] Sync `main`, claim BL-1102 in #69, add `planning/sprints/P13-S01-eco-opening-classifier.md`.
- [x] **CDA-1301**: [Chess Domain Architect] Classify by position (placement, side, castling) so transpositions match; walk back to the last named position.
- [x] **SDET-1301**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S01.md` (`TC-P13S01-01` to `-15`, `E2E-01` to `-02`).
- [x] **DEV-1301**: [Dev Architect / Senior SDE] Generator script, `src/domain/openings/`, lazy table chunk, `useOpeningClassification`, history panel label, App wiring.
- [x] **SEC-1301**: [Security Officer] Data is bundled and CC0; nothing fetched at runtime; no IPC, capability, CSP or dependency changes.
- [x] **SDET-1302**: [SDET Architect] Local gates: format, lint, typecheck, `npm test`, build. E2E runs in CI.
- [x] **PO-1301**: [Product Owner] Acceptance: correct names for standard lines, follows review, no label at the start, no layout overflow.
- [x] **DO-1301**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S01_eco_opening_classifier.md`, push, open PR.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** CI + merge (`P13-S01`), then the next v1.1 backlog item
- **Sprint Status:** **READY FOR PR**

---

## Sprint Review Comments & Refinement Loop

- `[CHESS_DOMAIN_ARCHITECT] -> [SDET_ARCHITECT]`: En passant is left out of the key so names do not depend on how a FEN writer reports it; covered by TC-P13S01-01. Status: **APPROVED**.
- `[DEV_ARCHITECT] -> [SDET_ARCHITECT]`: The 441 kB table is a lazy chunk; a failed load hides the label (TC-P13S01-13). Status: **APPROVED**.
- `[SDET_ARCHITECT] -> [PRODUCT_OWNER]`: All local gates green; no skips, no real-time sleeps. Status: **APPROVED**.
- `[PRODUCT_OWNER] -> [DEVOPS_ENGINEER]`: Label is informational only and never blocks play. Status: **APPROVED**.
