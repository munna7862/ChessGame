# Pull Request: Phase 13 · Sprint 34 — Puzzle Mode

**Branch:** `claude/youthful-wright-27iijc` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 34  
**Plan:** [P13-S34-puzzle-mode.md](../../planning/sprints/P13-S34-puzzle-mode.md) (planned, reviewed and approved on this PR)  
**Catalog Reference:** [test_cases_catalog_P13_S34.md](../testing/test_cases_catalog_P13_S34.md)  
**Pull Request:** #110 (https://github.com/munna7862/ChessGame/pull/110)  
**Coordination:** claimed in #69 (Claim 38)

---

## Summary

Before: training was the coordinate drill, blindfold mode and the endgame trainer. There were no puzzles.

After:

- **600 tactics puzzles ship with the app**, 200 each at Easy (rating below 1300), Medium (1300 to 1799) and Hard (1800 and above), and at least 20 for each of the ten themes in the filter. They come from the Lichess puzzle database, released under CC0, and work offline. The About dialog and the README credit Lichess.
- A **Puzzles** button in the action dock opens a dialog with the stats (solved, tried, current streak, best streak), the **daily puzzle** with its Solved or Failed mark, and **practice** by difficulty and theme. The dialog shows how many puzzles match the choice and disables Start when none do.
- **Solving.** The board shows the puzzle facing the user, untimed. After half a second the app plays the other side's first move, then answers each right move.
  - A wrong move is shown, then taken back, also one that ends the game (a stalemate). Any move that gives checkmate is right.
  - The **puzzle bar** above the board says what to do and how it went, and offers **Hint** (highlights the piece to move), **Show solution** (the app plays the rest of the line), **Next puzzle** and **Exit**. Screen readers announce its messages.
- **Scoring.** A puzzle counts as solved only without a wrong move, hint or shown solution. A failure is recorded at once, and only a puzzle's first result counts: a replay (by Restart, or meeting it again) changes nothing and the bar says so. Progress is kept in `metadata.puzzles` and read through Zod; the versioned schema does not change.
- **During a puzzle** no engine evaluation runs, the eval bar, engine lines, game review and exploring side lines are off, Undo (with Ctrl+Z), Offer Draw and Resign are hidden, and the result dialog does not open. The board takes moves only when it is the user's turn, so it is locked after the line ends. **Exit** brings everything back with no result dialog; the position stays as a game for two.
- **Starting points.** Restart plays the puzzle again; New Game, loading a FEN, importing a PGN and starting an endgame drill end the puzzle, and starting a puzzle ends a drill. A relaunch restores a puzzle in progress as an ordinary game.
- **Daily puzzle.** Chosen from the Medium puzzles by the local date, so it works offline, is the same all day, and repeats after 200 days.

How:

- `scripts/build_puzzle_set.mjs` builds `src/domain/puzzles/puzzles.json` from the database file, read from disk or standard input. It filters for quality (popularity, plays, rating deviation, line length), fills the band and theme quotas in id order, checks every line with chess.js, and records the source, licence, database date and settings. The script makes no request itself; the download is a separate step. Rebuilding from the 2026-12-01 file gives a byte-identical file.
- `src/domain/puzzles/`: the Zod schema and loader (an invalid, duplicate, illegal or odd-length entry is left out), `puzzleRun.ts` (pure judging and outcome) and `puzzleSelection.ts` (practice and daily picks). The set is loaded lazily in its own chunk.
- `src/features/training/`: `usePuzzleRunner` (the app's replies and take-backs after their pauses, recording results), `puzzleProgress.ts`, `PuzzlesModal`, `PuzzleBar`. A puzzle lasts while its game's session id is on the board.

Found while implementing:

- **Node's zstd decoder reads only the first frame.** The database file is written by pzstd as a series of frames of about 8.8 MB, each after a small skippable frame. Node's decoder, streaming or not, decodes only the first of several frames, and the streaming one rejects the skippable frames. The planned "strip the skippable frames, then stream" would have worked only because the quotas happen to be met in the first frame. The script now reads each frame's size from its skippable frame and decodes the frames one by one; it was checked across a frame boundary and on the whole file.
- **Independent code review** (after the first push) found two problems, both fixed with a test that fails without the fix:
  - Show solution left an open promotion picker usable, so the pending promotion could be played out of turn and end the puzzle. Show solution now closes it (`TC-P13S34-11b`).
  - Loading the set replayed all 600 lines with the chess rules on the main thread, about 560 ms. The loader now checks only the schema (about 5 ms), and each puzzle's line is checked when it starts; one that fails is not started (`TC-P13S34-11c`). The build script and `TC-P13S34-01` still check every bundled line.
- **Puzzle ids are case-sensitive**, so the puzzle bar no longer upper-cases them with its title, and Lichess theme names that do not split into words well ("Morphy's mate", "X-ray attack", "Attacking f2 or f7") have proper labels.

---

## AI-Assisted & Multi-Agent Verification Checklist

- [x] **Clean Git Diff:** sprint scope only.
- [x] **No Test Bypass:** no skips, no softened assertions.
- [x] **Strict Type Safety:** no `@ts-ignore`, `@ts-nocheck` or `any`.
- [x] **Zero Cloud / Telemetry:** local only; the app makes no request.
- [x] **Protected Boundaries Respected:** no Tier 1, 2 or 3 file changed.
- [x] **Reproducible Evidence:** results below are from local runs.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS (0 errors, 0 warnings)
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS (202 files, 1,490 tests; 57 new: `TC-P13S34-01` to `-15`)
- `npm run build`: PASS. The puzzle set is its own chunk, `puzzles-*.js`, 119 KB (33 KB gzipped), loaded when the Puzzles dialog first opens.
- Playwright, run locally with the container's preinstalled Chromium: `puzzles.spec.ts` (`TC-P13S34-E2E-01`) PASS, and PASS three times more with `--repeat-each 3`, and twice more after the review fixes. Full suite: 133 of 135 pass. `accessibility.spec.ts` TC-KBD-04 and TC-KBD-06 fail on `main` too with this browser, as in earlier sprints, so they are not caused by this change. CI is the E2E gate.
- **Mutation checks**: 35 changes that each undo one rule, run against the puzzle tests. 29 make a test fail on their own, among them: any mate counts, the promotion piece counts, a mate ends the puzzle early, a wrong move is a mistake, a hint counts, the take-back, recording a failure at once, first result only, the reply pause, the locked board, Undo and its shortcut, evaluation, the eval bar, the result dialog, game review, exploring, the hidden actions, Exit after a mate, loading a FEN, Start disabled at zero, Hint and Show solution disabled off the user's turn, the practice tiers, avoiding the puzzle just played, the daily band, the solver's side, and dropping odd-length, illegal and duplicate entries.
  - Two of these, the early mate and odd-length lines, were not caught at first; tests were added.
  - Four are doubled, and removing both halves fails `TC-P13S34-13`: ending the puzzle on New Game, PGN import and a drill, each also covered by the session-id check.
  - Two are backstops, kept: "a replay records nothing" (first-result-only already keeps the stats; removing both fails `TC-P13S34-06` and `-13`), and ending the puzzle when a saved game is restored (the restore prompt covers the app, so no puzzle can be running).
- **PO review from screenshots** of the dock, the dialog (with and without matches), a puzzle in progress, a hint, a shown solution and a 900-pixel-wide window. Fixed: the puzzle id was upper-cased in the bar, and some theme labels read badly.

## Security & Desktop Safety

No capability, CSP, Tauri, dependency or workflow change. The app makes no network request: the set is bundled and loaded with a lazy `import()`. The set and the saved progress are untrusted input, validated with Zod on every read; a bad entry is left out and a bad saved value counts as none. The build script reads a local file or standard input only. Engine work does not change: no search runs during a puzzle.

## Definition of Done

- [x] Scope complete, as planned, reviewed and approved on this PR
- [x] Unit, property and integration tests green, no skips
- [x] Typecheck and lint clean
- [x] Security: no native or permission change
- [x] PO UX review from screenshots
- [x] Conventional commits on the branch
- [x] CI green on the final head (`cbf98d7`); owner merged #110 as `4bcc24c` on 2026-12-20
