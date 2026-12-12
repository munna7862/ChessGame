# Phase 13 · Sprint 20: PGN Comment Commands and Drawings

## Sprint Objective

PGN files from Lichess, ChessBase and other tools put commands inside comments: clock times (`[%clk 0:05:00]`), evaluations (`[%eval 0.3]`), arrows (`[%cal Ge2e4]`) and square highlights (`[%csl Rd5]`). ChessForge showed them as raw text in the move list. Hide the commands, show the arrows and highlights on the board for the shown move, and keep the commands on export and when a comment is edited.

## Origin

BL-1103 (annotated PGN) and BL-1108 (board arrows and highlights) follow-up. Taken at the owner's direction on 2026-12-12 and claimed in #69 (Claim 24).

## Dependencies

Sprint 19 (Claim 23).

## Scope

1. `src/domain/chess/pgnCommentCommands.ts`: `splitPgnComment`, `pgnCommentText`, `pgnCommentDrawings`, `replacePgnCommentText`. Colours: G green, R red, Y amber, B cyan, matching the board's right-click colours.
2. The move list and side lines show a comment's own words only; a comment that holds only commands shows nothing.
3. `Board` takes `moveDrawings`, shown while the user has drawn no arrows of their own on the position. The app passes the drawings of the shown move: the reviewed move, the shown side-line move, or the last move at the live position. None while trying moves or in blindfold mode.
4. The Annotate dialog edits a comment's words; its commands are kept.

## Expected Files / Areas

- `src/domain/chess/pgnCommentCommands.ts` (new), `src/domain/chess/index.ts`
- `src/features/board/Board.tsx`, `src/features/board/types.ts`
- `src/features/game/MoveHistoryPanel.tsx`, `src/features/game/SideLineView.tsx`, `src/App.tsx`
- `src/features/game/__tests__/pgnDrawings.test.tsx` (new), `tests/e2e/pgn-drawings.spec.ts` (new)
- `docs/testing/test_cases_catalog_P13_S20.md`, `docs/pull_requests/pr_P13_S20_pgn_drawings.md`, `task.md`

No dependency, Tauri, CSP or workflow changes. Saved data keeps its shape: the commands stay in the stored comment.

## Acceptance Criteria

- [ ] `[%clk]`, `[%eval]`, `[%cal]` and `[%csl]` no longer show in the move list or side lines.
- [ ] The shown move's `[%cal]` arrows and `[%csl]` highlights show on the board.
- [ ] Export and comment edits keep the commands.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.
