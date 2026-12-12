# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 08: Chess960 in the App (v1.1 backlog `BL-1101`, part B)**  
Branch: `claude/p13-s08-chess960-play` (claimed in coordination issue #69, Claim 12). Builds on Sprint 07 (#81).

---

## Sprint Tasks Breakdown

- [x] **SM-1308**: [Scrum Master] Claim BL-1101 part B in #69, add `planning/sprints/P13-S08-chess960-play.md`.
- [x] **CDA-1308**: [Chess Domain Architect] Variant-aware adapter factories; Chess960 castling needed only for kings off the e-file or rooks off a/h.
- [x] **SDET-1315**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S08.md` (`TC-P13S08-01` to `-21`, `-E2E-01`).
- [x] **DEV-1308**: [Dev Architect / Senior SDE] Session variant, saves, PGN import, New Game Rules choice, board castling input, engine `UCI_Chess960`.
- [x] **SEC-1308**: [Security Officer] New save fields are optional and schema-validated; no IPC, capability, CSP, network or dependency changes.
- [x] **SDET-1316**: [SDET Architect] Local gates: format, lint, typecheck, `npm test`, build. E2E runs in CI.
- [x] **PO-1308**: [Product Owner] Acceptance: start by number or at random, castle both ways, resume after reload, PGN round trip.
- [x] **DO-1308**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S08_chess960_play.md`, push, open PR.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** CI + merge (`P13-S08`) after #81
- **Sprint Status:** **READY FOR PR**

---

## Sprint Review Comments & Refinement Loop

- `[CHESS_DOMAIN_ARCHITECT] -> [SDET_ARCHITECT]`: Standard games keep the standard adapter everywhere; the Chess960 adapter is used only for Chess960 sessions or positions whose castling needs it (TC-P13S08-01, -03, -15). Status: **APPROVED**.
- `[DEV_ARCHITECT] -> [SDET_ARCHITECT]`: Saves stay backward compatible (optional fields); a failed PGN import changes nothing (TC-P13S08-10). Status: **APPROVED**.
- `[SDET_ARCHITECT] -> [PRODUCT_OWNER]`: All local gates green; no skips, no real-time sleeps. Status: **APPROVED**.
- `[PRODUCT_OWNER] -> [DEVOPS_ENGINEER]`: Opening names for non-standard starts are out of scope. Status: **APPROVED**.
