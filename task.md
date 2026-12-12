# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 11: Book Moves (v1.1 backlog `BL-1102`, part B)**  
Branch: `claude/p13-s11-book-moves` (claimed in coordination issue #69, Claim 15). Follows Sprint 10 (#85).

---

## Sprint Tasks Breakdown

- [x] **SM-1311**: [Scrum Master] Claim BL-1102 part B in #69, add `planning/sprints/P13-S11-book-moves.md`.
- [x] **CDA-1311**: [Chess Domain Architect] Book moves from legal moves and the existing ECO table; none for Chess960, invalid or finished positions.
- [x] **SDET-1321**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S11.md` (`TC-P13S11-01` to `-11`, `E2E-01`).
- [x] **DEV-1311**: [Dev Architect / Senior SDE] `bookMoves.ts`, `useBookMoves`, move history panel section and App wiring.
- [x] **SEC-1311**: [Security Officer] Reads the bundled table only; no IPC, capability, CSP, network or dependency changes; nothing persisted.
- [x] **SDET-1322**: [SDET Architect] Local gates: format, lint, typecheck, `npm test`, build. E2E runs in CI.
- [x] **PO-1311**: [Product Owner] Acceptance: 20 first moves, Sicilian first after 1.e4, follows review, collapsed by default, fits 1200×800.
- [x] **DO-1311**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S11_book_moves.md`, push, open PR.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** CI + merge (`P13-S11`)
- **Sprint Status:** **READY FOR PR**

---

## Sprint Review Comments & Refinement Loop

- `[CHESS_DOMAIN_ARCHITECT] -> [SDET_ARCHITECT]`: There is no game statistics data, so ordering uses the number of named positions per opening family; the property test checks every listed move is legal and named. Status: **APPROVED**.
- `[SDET_ARCHITECT] -> [PRODUCT_OWNER]`: All local gates green; no skips, no real-time sleeps. Status: **APPROVED**.
- `[PRODUCT_OWNER] -> [DEVOPS_ENGINEER]`: The section is a native disclosure, collapsed by default, so it costs one line of height. Status: **APPROVED**.
