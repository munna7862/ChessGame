# Pull Request: Phase 13 · Sprint 32 — Endgame Trainer

**Branch:** `claude/youthful-wright-27iijc` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 32  
**Plan:** [P13-S32-endgame-trainer.md](../../planning/sprints/P13-S32-endgame-trainer.md) (planned and reviewed on #107, merged as `0d37555`)  
**Catalog Reference:** [test_cases_catalog_P13_S32.md](../testing/test_cases_catalog_P13_S32.md)  
**Pull Request:** #108 (https://github.com/munna7862/ChessGame/pull/108)  
**Coordination:** claimed in #69 (Claim 36)

---

## Summary

Before: the only trainer was Coordinate Training.

After:

- An **Endgame Training** button next to Coordinate Training opens a dialog of eight drills in three groups: basic mates (queen, rook, two bishops, bishop and knight), pawn endings (the key square, the opposition) and rook endings (Lucena, Philidor). Each shows its goal and side, and a mark once solved. Choosing one shows its hint and **Start**.
- A drill is a new game against the engine at level 8, from the drill's position, untimed, with the board facing the user. The untimed preset is passed explicitly, so a drill started after a timed game is untimed too.
- A **goal bar** above the board names the drill and the goal ("Win: checkmate the lone king", "Hold the draw: 3 of 20 moves"), with **Try again** and **Exit drill**. Restart also starts the drill again from its position.
- **Goals.** Win drills need the user's checkmate. Hold drills need a draw by rule, or 20 moves held without losing; the trainer then agrees the draw, so the result and the PGN show it. A draw by agreement counts only at that point. No credit once the players change.
- **During a drill** the eval bar and engine lines are off, Offer Draw is hidden and a draw cannot be accepted. After an engine error the banner offers **Restart engine** and **Exit drill** instead of "Continue as two players".
- **Result.** The result dialog adds "Goal achieved" or "Goal not achieved", which the dialog's description reads out, with **Try again** in place of Rematch and **Next drill**.
- **Progress.** Solved drills are kept in `metadata.endgameTrainer` as `{ solved: string[] }`, read through Zod; an invalid value counts as none and is replaced on the next save. The versioned schema does not change.

Fix for an existing bug (owner re-review on #107):

- **Resign resigned the engine.** Resign used the side to move, so resigning while the engine thought resigned the engine. In every game against the computer the user's side now resigns; games between two players keep the side to move.

Fixes from the owner's review on #108:

- **Exit drill after an engine crash left the game stuck.** Exit drill cleared the engine error, so the banner went away while the engine was still in error on its turn. Exit drill now keeps the error, and the ordinary game's banner offers **Restart Engine** and **Continue as Two Players** (`TC-P13S32-12`).
- **The move list was wrong for games that start with Black to move.** In the Philidor drill, `1... Ra7 2. Kf5` showed as "Move 1, White, Ra7" and "Move 1, Black, Kf5". Rows are now numbered from the position before the first move, as the PGN export already does: Black's first move goes in the Black column of row 1 with the White cell left empty, and a game from move 40 starts at row 40. Each move keeps its ply index, so selecting a move still goes to the right position. This applies to every game started from a position, not only drills (`TC-HIST-12`, `TC-P13S32-14`).
- **Links in this record** are now relative to its folder.

How: `endgameDrills.ts` (drills, level 8, untimed preset), `endgameTrainer.ts` (pure goal function that takes the drill, the status, the user's move count and the players), `endgameProgress.ts`, `PersistenceService.loadMetadataEntry` and `saveMetadataEntry`, `EndgameTrainerModal`, `DrillGoalBar`; the drill lasts while its game's session id is on the board with the user and the engine in their seats. `App` holds the engine once the hold target is reached, so it never starts a search the trainer would cancel.

---

## AI-Assisted & Multi-Agent Verification Checklist

- [x] **Clean Git Diff:** sprint scope only.
- [x] **No Test Bypass:** no skips, no softened assertions.
- [x] **Strict Type Safety:** no `@ts-ignore`, `@ts-nocheck` or `any`.
- [x] **Zero Cloud / Telemetry:** local only.
- [x] **Protected Boundaries Respected:** no Tier 1, 2 or 3 file changed.
- [x] **Reproducible Evidence:** results below are from local runs.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS (0 errors, 0 warnings)
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS (195 files, 1,430 tests; 21 new: `TC-P13S32-01` to `-14` and three for `TC-HIST-12`)
- `npm run build`: PASS
- Playwright, run locally with the container's preinstalled Chromium: `endgame-trainer.spec.ts` PASS, and PASS three times more with `--repeat-each 3`. Full suite: 132 of 134 pass, before and after the review fixes on #108; the 13 specs that read the move list pass. `accessibility.spec.ts` TC-KBD-04 and TC-KBD-06 fail on the base commit too with this browser, so they are not caused by this change. CI is the E2E gate.
- **Mutation checks**, run in a separate worktree: 15 changes that each undo one rule. 14 make a test fail: the agreement rule, the players check, the resign side, Restart, the untimed preset, evaluation, the eval bar, the hold-target draw, holding the engine at the target, the banner choice, Offer Draw, a loaded FEN, saving progress and validating it. The one that survives is the guard that ignores accepting a draw during a drill: the UI cannot reach it, because Offer Draw is hidden and starting a drill closes an open draw dialog (now tested in `TC-P13S32-09`). It stays as a backstop.
- **Mutation checks for the review fixes on #108**, each undone in turn: putting `clearError()` back in Exit drill fails `TC-P13S32-12`; the old pairing by index fails `TC-HIST-12` (grouping and panel) and `TC-P13S32-14`; ignoring only the side that moved first fails the same three; ignoring only the starting move number fails `TC-HIST-12b`. 4 of 4 caught.
- **PO review from screenshots** of the dock, the dialog, a win drill, a hold drill and the result dialog: no change needed. Pre-existing, logged as a suggestion: the result dialog says "1 plies".

## Security & Desktop Safety

No capability, CSP, Tauri, dependency or workflow change. The saved progress is untrusted input and is validated with Zod on every read; a bad value cannot break startup. Engine work stays on the one shared worker; during a drill the evaluation search is off, so only the opponent searches.

## Definition of Done

- [x] Scope complete, as planned and reviewed on #107
- [x] Unit, property and integration tests green, no skips
- [x] Typecheck and lint clean
- [x] Security: no native or permission change
- [x] PO UX review from screenshots
- [x] Conventional commits on the branch
- [x] CI green on the final head (`a514144`); merged by the owner as `07593f9` on 2026-12-19
