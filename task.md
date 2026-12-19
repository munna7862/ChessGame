# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 32: Endgame Trainer**  
Branch: `claude/youthful-wright-27iijc`. Follows Sprint 31 (Computer vs Computer), merged as #106 (`cac2567`) on 2026-12-19 with CI green on its final head (`34ea1f1`). Chosen by the owner on 2026-12-19. Plan: `planning/sprints/P13-S32-endgame-trainer.md`.

---

## Sprint Tasks Breakdown

- [x] **SM-1333**: [Scrum Master] Sprint plan `planning/sprints/P13-S32-endgame-trainer.md`; scope, out of scope and open decisions.
- [x] **SM-1334**: [Scrum Master] Owner decisions on engine strength, hold-drill length, saved progress and undo; claim in #69. Approved on 2026-12-19 with the recommended answers: level 8 always, 20 moves held, solved marks kept, undo allowed.
- [x] **CDA-1333**: [Chess Domain Architect] Eight drill positions checked: legal with chess.js, and their results confirmed with the bundled Stockfish (catalog §2.1). The first opposition position was a White win and was replaced.
- [x] **SDET-1364**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S32.md` (`TC-P13S32-01` to `-13`, `-E2E-01`).
- [x] **DEV-1336**: [Dev Architect / Senior SDE] Drill list and goal function (`endgameDrills.ts`, `endgameTrainer.ts`); the goal function takes the players and gives no credit once they change.
- [x] **DEV-1337**: [Dev Architect / Senior SDE] Trainer dialog, goal bar, result dialog goal line, Try again, Restart, Next drill and Exit drill; eval bar and engine lines hidden, no draw offers, and Restart engine or Exit drill after an engine error during a drill; untimed preset passed explicitly. Resign in a game against the computer resigns the user's side, whichever side is to move.
- [x] **DEV-1338**: [Dev Architect / Senior SDE] Saved progress in `metadata.endgameTrainer` through new `PersistenceService` methods.
- [x] **SEC-1332**: [Security Officer] Confirm no capability, CSP, dependency, Tauri or workflow change; the saved progress is validated with Zod on read.
- [x] **SDET-1365**: [SDET Architect] Script the catalog; run format, lint, typecheck, `npm test`, build and Playwright. `TC-P13S32-01` to `-14`, `TC-HIST-12` and `-E2E-01` green; 1,430 tests; Playwright 132 of 134 (the two known local keyboard failures); 14 of 15 mutations caught, the survivor unreachable from the UI; after the owner's review on #108, 4 of 4 mutations of the two fixes caught.
- [x] **PO-1332**: [Product Owner] UX review of the dialog, the goal bar and the result dialog from screenshots. No change needed.
- [/] **DO-1332**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S32_endgame_trainer.md`; PR, CI green, owner merge. The plan merged as #107 (`0d37555`); the implementation is PR #108 (https://github.com/munna7862/ChessGame/pull/108).

---

## Sprint Review Comments & Refinement Loop

- [PO (owner plan review on #107)] -> [SM/SDET]: BLOCKING - A hold drill could be solved at zero moves by offering a draw and accepting it yourself (`agreeDraw()` works on the Philidor start). **Addressed in the plan:** Offer Draw hidden and acceptance ignored during a drill; a draw by agreement counts only at the hold target (scope 2 and 4, `TC-P13S32-03`, `-09`).
- [PO (owner plan review on #107)] -> [SM/SDET]: NON-BLOCKING - `reset()` keeps the previous time control when given none, so a drill started after a 5+3 game stays timed. **Addressed in the plan:** the setup passes the untimed preset; `TC-P13S32-06` starts from a 5+3 game and checks after the engine's move, Try again and Restart.
- [PO (owner plan review on #107)] -> [SM/SDET]: NON-BLOCKING - "Continue as two players" after an engine error would let the user play both sides and still earn credit. **Addressed in the plan:** during a drill the banner offers Restart engine and Exit drill, and a drill whose players changed earns nothing (`TC-P13S32-03`, new `-12`).
- [PO (owner plan re-review on #107)] -> [SM/DEV]: NON-BLOCKING - Resign used the side to move, so resigning while the engine thinks resigned the engine. **Fixed in code:** in every game against the computer the user's side resigns; `TC-P13S32-13`.
- [PO (owner plan re-review on #107)] -> [SM/DEV]: NON-BLOCKING - The goal function needed the players to rule out credit after a change of players. **Fixed in code:** `drillOutcome` takes the players and credits only the user against the engine; `TC-P13S32-03`.
- [PO] -> [DEV]: SUGGESTION - The result dialog says "1 plies" for one move. Pre-existing in `GameResultModal`, outside this sprint.
- [SDET] -> [DEV]: NON-BLOCKING - Mutation check: the guard that ignores accepting a draw during a drill is not reachable from the UI. **Kept as a backstop;** `TC-P13S32-09` now covers the reachable path, a draw dialog left open when a drill starts.
- [PO (owner review on #108)] -> [DEV]: BLOCKING - Exit drill after an engine crash cleared the error, so the banner went away while the engine stayed in error on its own turn and the game was stuck. **Fixed:** Exit drill keeps the error; the ordinary game's banner then offers Restart Engine and Continue as Two Players. `TC-P13S32-12` now exits after a crash, continues as two players and plays `Kd3` in the same game.
- [PO (owner review on #108)] -> [DEV]: BLOCKING - In a game that starts with Black to move (the Philidor drill), the move list showed `1... Ra7 2. Kf5` as "Move 1, White, Ra7" and "Move 1, Black, Kf5". **Fixed:** `groupMovesIntoPairs` numbers rows from the position before the first move (the side that moved first and its move number), leaves the first White cell empty and keeps each move's ply index. `TC-HIST-12` (grouping and panel) and `TC-P13S32-14` (the drill in the app).
- [PO (owner review on #108)] -> [DO]: NON-BLOCKING - The plan and catalog links in the PR record were relative to the repository root. **Fixed:** relative to the record's folder.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** Owner review and merge of the implementation PR
- **Sprint Status:** **IN REVIEW** (all local gates green; CI pending)
