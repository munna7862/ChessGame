# Phase 13 · Sprint 10: Side Lines from Imported PGN (v1.1 backlog BL-1103, part B)

## Sprint Objective

Let an imported annotated PGN keep its side lines, comments and NAGs, show them in the move list, let the user look at any side-line position, and write them back on export.

## Origin

v1.1 post-release backlog `BL-1103` (PGN multi-variation tree navigation), taken at the owner's direction on 2026-12-12 and claimed in #69 (Claim 14). Part A (#83) added the move tree in the domain layer.

## Dependencies

#83 (PGN variation tree).

## Scope

1. `GameSessionController` keeps the checked tree of an imported PGN that has side lines, comments or NAGs, in memory only. It is shown in `GameSessionState.pgnAnnotations` while the played moves follow its main line; a move off the main line, a new game or a restored game drops it.
2. Export writes the tree back with the current tags when the game is exactly the imported main line; otherwise export is unchanged.
3. `MoveHistoryPanel` shows NAG symbols after main-line moves, and under each move its comments and side lines (nested ones in place). Every side-line move is a button.
4. App: a side-line move shows its position on the read-only board with a "Side line" banner and a Back to game button; choosing a main-line move or going live leaves it.

Not in scope: adding new side lines while playing, and keeping side lines across an app restart.

## Expected Files / Areas

- `src/features/game/` (`GameSessionController.ts`, `types.ts`, `pgnAnnotations.ts`, `SideLineView.tsx`, `MoveHistoryPanel.tsx/.css`, `moveHistoryUtils.ts`, `index.ts`)
- `src/App.tsx`
- `tests/e2e/pgn-variations.spec.ts` (new)
- `docs/testing/test_cases_catalog_P13_S10.md`, `docs/pull_requests/pr_P13_S10_pgn_variation_view.md`, `task.md`

No dependency, Tauri, CSP or workflow changes. Nothing new is persisted.

## Acceptance Criteria

- [ ] After importing an annotated PGN, comments, NAGs and side lines show in the move list.
- [ ] A side-line move shows its position read-only; Back to game returns to where the user was.
- [ ] Export of the unchanged game keeps side lines, comments and NAGs.
- [ ] A move off the imported main line drops them.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.
