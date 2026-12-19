# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 34: Puzzle Mode**  
Branch: `claude/youthful-wright-27iijc`. Follows Sprint 33 (release v1.2.0), merged as #109 (`32100c9`) on 2026-12-19 with CI green on its final head (`a7f1a8b`); v1.2.0 published the same day. Chosen by the owner on 2026-12-19. Plan: `planning/sprints/P13-S34-puzzle-mode.md`.

---

## Sprint Tasks Breakdown

- [x] **DO-1333**: [DevOps Engineer] Sprint 33 closed out: #109 merged with CI green, tag `v1.2.0` pushed by the owner, release published with verified checksums; its PR record is ticked.
- [x] **SM-1336**: [Scrum Master] Sprint plan `planning/sprints/P13-S34-puzzle-mode.md`; scope, out of scope and open decisions.
- [ ] **SM-1337**: [Scrum Master] Owner decisions on the puzzle set, wrong moves, rating and the daily puzzle; claim in #69.
- [x] **SDET-1368**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S34.md` (`TC-P13S34-01` to `-15`, `-E2E-01`) with fixtures A to C checked in chess.js.
- [x] **CDA-1334**: [Chess Domain Architect] Lichess database checked at the source on 2026-12-19: CC0, 11 CSV fields, opponent's move first, any mate accepted for mates in one. A sample of 19,309 rows meets every quota. Fixtures A to C played through chess.js.
- [ ] **CDA-1335**: [Chess Domain Architect] Check every bundled line with chess.js (`TC-P13S34-01`).
- [ ] **DEV-1340**: [Dev Architect / Senior SDE] `scripts/build_puzzle_set.mjs` and the generated `src/domain/puzzles/puzzles.json`; schema, loader, judging and selection in `src/domain/puzzles/`.
- [ ] **DEV-1341**: [Dev Architect / Senior SDE] Puzzles dialog, puzzle bar, opponent replies, take-back, hint, show solution, restart, next and exit; no result dialog, eval bar, engine lines or player actions during a puzzle.
- [ ] **DEV-1342**: [Dev Architect / Senior SDE] Progress in `metadata.puzzles`; credit in the About dialog and `README.md`.
- [ ] **SEC-1334**: [Security Officer] Confirm no capability, CSP, dependency, Tauri or workflow change, no network at run time, and Zod validation of the bundled set and the saved progress.
- [ ] **SDET-1369**: [SDET Architect] Script the catalog; run format, lint, typecheck, `npm test`, build and Playwright; mutation checks.
- [ ] **PO-1334**: [Product Owner] UX review of the dialog and the puzzle bar from screenshots.
- [ ] **DO-1334**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S34_puzzle_mode.md`; PR, CI green, owner merge.

---

## Sprint Review Comments & Refinement Loop

- None yet.

---

## Persona Handoff Status

- **Current Persona:** Scrum Master
- **Handoff Target:** Owner review of the plan and its open decisions
- **Sprint Status:** **PLANNING** (plan PR #110, https://github.com/munna7862/ChessGame/pull/110)
