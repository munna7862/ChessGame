# Phase 13 · Sprint 11: Book Moves (v1.1 backlog BL-1102, part B)

## Sprint Objective

For the position on the board, list the legal moves that lead to a named opening position, with the ECO code and name of each, so the user can see which moves stay in known theory.

## Origin

v1.1 post-release backlog `BL-1102` (opening book and ECO classifier), taken at the owner's direction on 2026-12-12 and claimed in #69 (Claim 15). Sprint 01 added the classifier and opening label; this sprint adds the book moves from the same offline table.

## Dependencies

#85 (Sprint 10).

## Scope

1. `src/domain/openings/bookMoves.ts`: book moves from a FEN, using the existing ECO table and the standard adapter. Chess960, invalid and finished positions have none. With no game statistics available, moves are ordered by how many named positions their opening family has in the table, then by ECO code and SAN.
2. `useBookMoves` hook, sharing the lazily loaded table with the opening label.
3. Move history panel: a collapsed "Book moves (n)" section under the opening label; opening it lists SAN, ECO code and name. Read-only: clicking does not play a move.
4. App: book moves follow the live position, history review and side-line view; none in Chess960 games.

Not in scope: game statistics, playing a move from the list, a separate opening explorer window.

## Expected Files / Areas

- `src/domain/openings/bookMoves.ts` (new), `index.ts`
- `src/features/game/useBookMoves.ts` (new), `MoveHistoryPanel.tsx/.css`, `index.ts`
- `src/App.tsx`
- `tests/e2e/book-moves.spec.ts` (new)
- `docs/testing/test_cases_catalog_P13_S11.md`, `docs/pull_requests/pr_P13_S11_book_moves.md`, `task.md`

No new data, dependency, Tauri, CSP or workflow changes.

## Acceptance Criteria

- [ ] The starting position lists all 20 first moves; after 1.e4 the Sicilian is listed first.
- [ ] Book moves follow history review; Chess960 games show none.
- [ ] The section is collapsed by default and, when open, fits 1200×800 without page overflow.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.
