# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 07: Chess960 Rules (v1.1 backlog `BL-1101`, part A)**  
Branch: `claude/p13-s07-chess960-rules` (claimed in coordination issue #69, Claim 11). Domain layer only; the new-game option and engine support are part B.

---

## Sprint Tasks Breakdown

- [x] **SM-1307**: [Scrum Master] Sync `main`, claim BL-1101 in #69, add `planning/sprints/P13-S07-chess960-rules.md`.
- [x] **CDA-1307**: [Chess Domain Architect] FIDE Chess960 castling (empty-square, attacked-square and shielding-rook rules), X-FEN rights, repetition key including castling rights.
- [x] **SDET-1313**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S07.md` (`TC-P13S07-01` to `-19`); perft expectations from Stockfish `UCI_Chess960`.
- [x] **DEV-1307**: [Dev Architect / Senior SDE] `chess960.ts`, `Chess960Adapter`, exports.
- [x] **SEC-1307**: [Security Officer] Pure domain code; no IPC, capability, CSP, network or dependency changes.
- [x] **SDET-1314**: [SDET Architect] Local gates: format, lint, typecheck, `npm test`, build. E2E runs in CI.
- [x] **PO-1307**: [Product Owner] Acceptance: 960 positions, Stockfish-matching perft, X-FEN and PGN round trips.
- [x] **DO-1307**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S07_chess960_rules.md`, push, open PR.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** CI + merge (`P13-S07`), then BL-1101 part B (new-game option, board input, engine `UCI_Chess960`)
- **Sprint Status:** **READY FOR PR**

---

## Sprint Review Comments & Refinement Loop

- `[CHESS_DOMAIN_ARCHITECT] -> [SDET_ARCHITECT]`: Castling legality matches Stockfish, including the shielding-rook case (`rR1K4 w Q`); covered by TC-P13S07-07 and -09. Status: **APPROVED**.
- `[DEV_ARCHITECT] -> [SDET_ARCHITECT]`: The standard `ChessJsAdapter` is untouched; the new adapter is additive. Status: **APPROVED**.
- `[SDET_ARCHITECT] -> [PRODUCT_OWNER]`: All local gates green; no skips, no real-time sleeps. Status: **APPROVED**.
- `[PRODUCT_OWNER] -> [DEVOPS_ENGINEER]`: No user-visible change until part B. Status: **APPROVED**.
