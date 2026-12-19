# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 34: Puzzle Mode**  
Branch: `claude/youthful-wright-27iijc`. Follows Sprint 33 (release v1.2.0), merged as #109 (`32100c9`) on 2026-12-19 with CI green on its final head (`a7f1a8b`); v1.2.0 published the same day. Chosen by the owner on 2026-12-19. Plan: `planning/sprints/P13-S34-puzzle-mode.md`.

---

## Sprint Tasks Breakdown

- [x] **DO-1333**: [DevOps Engineer] Sprint 33 closed out: #109 merged with CI green, tag `v1.2.0` pushed by the owner, release published with verified checksums; its PR record is ticked.
- [x] **SM-1336**: [Scrum Master] Sprint plan `planning/sprints/P13-S34-puzzle-mode.md`; scope, out of scope and open decisions.
- [ ] **SM-1337**: [Scrum Master] Owner decisions on the puzzle set, wrong moves, rating and the daily puzzle; claim in #69.
- [x] **SDET-1368**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S34.md` (`TC-P13S34-01` to `-15`, `-E2E-01`) with fixtures A to D checked in chess.js; revised after the plan review below.
- [x] **CDA-1334**: [Chess Domain Architect] Lichess database checked at the source on 2026-12-19: CC0, 11 CSV fields, opponent's move first, any mate accepted for mates in one. A sample of 19,309 rows meets every quota. Fixtures A to D played through chess.js.
- [ ] **CDA-1335**: [Chess Domain Architect] Check every bundled line with chess.js (`TC-P13S34-01`).
- [ ] **DEV-1340**: [Dev Architect / Senior SDE] `scripts/build_puzzle_set.mjs` (with its `.d.ts`) and the generated `src/domain/puzzles/puzzles.json`; schema, loader, judging and selection in `src/domain/puzzles/`.
- [ ] **DEV-1341**: [Dev Architect / Senior SDE] Puzzles dialog, puzzle bar, opponent replies, take-back, hint, show solution, restart, next and exit; no result dialog, evaluation, game review, exploring or player actions (Undo shortcut included) during a puzzle; board locked after the end; puzzles and endgame drills end each other.
- [ ] **DEV-1342**: [Dev Architect / Senior SDE] Progress in `metadata.puzzles`; credit in the About dialog and `README.md`.
- [ ] **SEC-1334**: [Security Officer] Confirm no capability, CSP, dependency, Tauri or workflow change, no network at run time, and Zod validation of the bundled set and the saved progress.
- [ ] **SDET-1369**: [SDET Architect] Script the catalog; run format, lint, typecheck, `npm test`, build and Playwright; mutation checks.
- [ ] **PO-1334**: [Product Owner] UX review of the dialog and the puzzle bar from screenshots.
- [ ] **DO-1334**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S34_puzzle_mode.md`; PR, CI green, owner merge.

---

## Sprint Review Comments & Refinement Loop

Independent review of the plan and catalog, 2026-12-19, before implementation. All fixed in the plan and catalog on the plan branch:

- [SDET] -> [SM]: BLOCKING - Catalog TC-13 tested a "Try again" button that the plan does not have. Removed; Restart covers it.
- [SDE] -> [SM]: BLOCKING - Hiding Undo left its Ctrl+Z shortcut (`handleUndo`) working in a game between two people. The plan now blocks the shortcut; TC-08 checks it.
- [SDE] -> [SM]: BLOCKING - Game review (`canAnalyzeGame`) and exploring side lines (`canExplore`) stay open in a game between two people, and hiding the eval bar alone would still run the engine. The plan now turns evaluation, review and exploring off during a puzzle, as a drill does; TC-08 checks it.
- [SDE] -> [SM]: BLOCKING - After a line that ends without checkmate (fixture C), the board would keep taking moves. It is now locked until Next puzzle or Exit; TC-13 checks it.
- [SDE] -> [SM]: BLOCKING - Exit after a puzzle that ended in checkmate would open the result dialog. The plan now says it does not; TC-13 checks it.
- [CDA] -> [SM]: BLOCKING - A wrong move that ends the game (stalemate) was not covered. It is taken back too (`undo()` allows it); new fixture D and TC-02 and TC-10 check it.
- [SDE] -> [SM]: BLOCKING - Practice could find no puzzle: themes have 20 puzzles across the set, not in every band. The dialog now shows the number of matches and disables Start at zero; TC-04 and TC-07 check it.
- [SDET] -> [SM]: BLOCKING - E2E-01 could not import `puzzles.json` (the E2E TypeScript settings include only `tests/e2e`). It now reads the daily id from the dialog and the line with `node:fs`, and the daily card shows the id.
- [SM] -> [SM]: BLOCKING - Stats were open to gaming and loosely defined: leaving after a wrong move avoided the failure, and Restart could turn it into a solve. A failure is now recorded at once, only a puzzle's first result counts, and solved and tried are defined. Practice order is not played, then failed, then solved.
- [SDE] -> [SM]: NON-BLOCKING - Starting a puzzle and an endgame drill must end each other. Added to scope 5 and TC-08 and TC-13.
- [SDE] -> [SM]: NON-BLOCKING - The build script needs `scripts/build_puzzle_set.d.ts` for the test (as `extract_release_notes.mjs` has), should read a local file or standard input so it makes no request itself, and the JSON should record its provenance. Added; TC-05 also tests the zstd frame filter.
- [SM] -> [SM]: NON-BLOCKING - The daily puzzle uses the local date, is the same per app version, and repeats after 200 days; its mark now comes from the stored ids, so no dates are stored.
- [PO] -> [SM]: NON-BLOCKING - Puzzle bar messages are announced to screen readers (`role="status"`); Hint and Show solution are disabled while a reply is pending; Next puzzle uses the last chosen filters.

Plan review: **APPROVED** after these fixes. The open decisions remain the owner's.

---

## Persona Handoff Status

- **Current Persona:** Scrum Master
- **Handoff Target:** Owner review of the plan and its open decisions
- **Sprint Status:** **PLANNING** (plan PR #110, https://github.com/munna7862/ChessGame/pull/110)
