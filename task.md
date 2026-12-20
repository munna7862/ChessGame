# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 34: Puzzle Mode**  
Branch: `claude/youthful-wright-27iijc`. Follows Sprint 33 (release v1.2.0), merged as #109 (`32100c9`) on 2026-12-19 with CI green on its final head (`a7f1a8b`); v1.2.0 published the same day. Chosen by the owner on 2026-12-19. Plan: `planning/sprints/P13-S34-puzzle-mode.md`.

---

## Sprint Tasks Breakdown

- [x] **DO-1333**: [DevOps Engineer] Sprint 33 closed out: #109 merged with CI green, tag `v1.2.0` pushed by the owner, release published with verified checksums; its PR record is ticked.
- [x] **SM-1336**: [Scrum Master] Sprint plan `planning/sprints/P13-S34-puzzle-mode.md`; scope, out of scope and open decisions.
- [x] **SM-1337**: [Scrum Master] Owner approved the recommended answers on 2026-12-19 (600 Lichess puzzles; wrong moves taken back, first result counts; solved count and streaks; daily puzzle from Medium). Claim 38 posted in #69.
- [x] **SDET-1368**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S34.md` (`TC-P13S34-01` to `-15`, `-E2E-01`) with fixtures A to D checked in chess.js; revised after the plan review below.
- [x] **CDA-1334**: [Chess Domain Architect] Lichess database checked at the source on 2026-12-19: CC0, 11 CSV fields, opponent's move first, any mate accepted for mates in one. A sample of 19,309 rows meets every quota. Fixtures A to D played through chess.js.
- [x] **CDA-1335**: [Chess Domain Architect] Every bundled line checked with chess.js when built and again in `TC-P13S34-01`; a checkmate before the line's end completes a puzzle (`TC-P13S34-02`).
- [x] **DEV-1340**: [Dev Architect / Senior SDE] `scripts/build_puzzle_set.mjs` (types in `src/test/scripts-declarations.d.ts`) and the generated `src/domain/puzzles/puzzles.json`; schema, loader, judging and selection in `src/domain/puzzles/`.
- [x] **DEV-1341**: [Dev Architect / Senior SDE] Puzzles dialog, puzzle bar, opponent replies, take-back, hint, show solution, restart, next and exit; no result dialog, evaluation, game review, exploring or player actions (Undo shortcut included) during a puzzle; board locked after the end; puzzles and endgame drills end each other.
- [x] **DEV-1342**: [Dev Architect / Senior SDE] Progress in `metadata.puzzles`; credit in the About dialog and `README.md`.
- [x] **SEC-1334**: [Security Officer] No capability, CSP, dependency, Tauri, workflow or other protected-file change (`git diff --stat origin/main` on them is empty). The app makes no request: the set is bundled and loaded with a lazy `import()`. The set and the saved progress are validated with Zod; the build script reads a file or standard input and makes no request itself.
- [x] **SDET-1369**: [SDET Architect] Script the catalog; run format, lint, typecheck, `npm test`, build and Playwright; mutation checks.
- [x] **PO-1334**: [Product Owner] UX review from screenshots of the dock, the dialog (with and without matches), a puzzle in progress, a hint, a shown solution and a narrow window. Fixed: the case-sensitive puzzle id was upper-cased in the bar, and some Lichess theme labels read badly.
- [/] **DO-1334**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S34_puzzle_mode.md` written; implementation pushed to #110. Pending: CI green on the final head, owner merge.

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

Plan review: **APPROVED** after these fixes. The owner approved the recommended decisions on 2026-12-19.

Implementation review, 2026-12-20:

- [SDE] -> [SM]: BLOCKING (fixed) - Node's zstd decoder, streaming or not, decodes only the first of several frames, and the streaming one rejects pzstd's skippable frames. The planned "strip the skippable frames, then stream" design worked only because the quotas were met inside the first 8.8 MB frame. The script now reads each frame's size from its skippable frame and decodes frame by frame (`decompressPzstd`); TC-05 checks two frames, a single frame and a truncated input. A full rebuild from the 311 MB file gives a byte-identical `puzzles.json`.
- [SDET] -> [SDE]: BLOCKING (fixed) - Mutation checks found two rules no test caught: a checkmate before the line's end completing the puzzle, and the loader dropping odd-length lines. Tests added to TC-02 and TC-01.
- [SDET] -> [SM]: NON-BLOCKING - Each rule was undone in turn: 29 of 35 changes make a test fail on their own. Four are doubled, and removing both halves fails TC-13: ending the puzzle on New Game, PGN import and a drill, each also covered by the session-id check (a new game has a new id). Two are backstops, kept: "a replay records nothing" (the first-result-only rule already keeps the stats unchanged; removing both fails TC-06 and TC-13) and ending the puzzle when a saved game is restored (the restore prompt covers the app, so no puzzle can be running).
- [SDE] -> [SDE]: BLOCKING (fixed) - Independent code review: Show solution left an open promotion picker usable, so the pending promotion could be played out of turn and end the puzzle. Show solution now closes it; `TC-P13S34-11b` checks it.
- [SDE] -> [SDE]: BLOCKING (fixed) - Independent code review: loading the set replayed all 600 lines with the chess rules on the main thread, about 560 ms, against the non-blocking UI rule. The loader now checks the schema only (about 5 ms) and a puzzle's line is checked when it starts; a puzzle that fails is not started (`TC-P13S34-11c`). The bundled set's lines are still all checked by the build script and `TC-P13S34-01`.
- [PO] -> [SM]: NON-BLOCKING - The set has no Hard back-rank mates, one Hard mate in 1 and four Medium back-rank mates; the match count and the disabled Start cover those choices.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** Owner review and merge of the implementation on #110
- **Sprint Status:** **IN REVIEW** (all local gates green; CI pending; PR #110, https://github.com/munna7862/ChessGame/pull/110)
