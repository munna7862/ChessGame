# Phase 13 · Sprint 09: PGN Variations, Comments and NAGs (v1.1 backlog BL-1103, part A)

## Sprint Objective

Read and write annotated PGN: side lines in `( … )`, comments in `{ … }` and after `;`, NAGs such as `$1` and the marks `!`, `?`, `!!`, `??`, `!?`, `?!`, as a move tree that keeps every line.

## Origin

v1.1 post-release backlog `BL-1103` (annotated PGN with variations), taken at the owner's direction on 2026-12-12 and claimed in #69 (Claim 13). Today `parsePgn` reads the main line and drops everything else.

## Dependencies

#82 (Chess960 in the app) for `createAdapterForFen`. Part A is domain only. Part B (later) shows and edits variations in the move list.

## Scope

1. `src/domain/chess/pgnTree.ts`:
   - `parsePgnMoveTree` and `parsePgnGameTree` read move text into a tree with comments before and after moves, NAGs and nested variations, and reject broken structure with a clear `INVALID_PGN` error.
   - `checkPgnTree` replays every line, main and side, from the right position, under Chess960 rules where the castling rights need them (#82's `createAdapterForFen`), fills in UCI, FEN before and after and the rules' own SAN, and names the place of any illegal move.
   - `formatPgnMoveTree` and `formatPgnGameTree` write the tree back with move numbers, `N...` after a comment or variation, `$n` NAGs, comments and variations.
   - `pgnTreeMainLine` gives the main line as SAN.
2. `formatPgnTagSection` is taken out of `formatPgn` so both writers share the tag section; `formatPgn` output is unchanged.

## Expected Files / Areas

- `src/domain/chess/pgnTree.ts` (new), `src/domain/chess/pgn.ts`, `src/domain/chess/index.ts`
- `src/domain/chess/__tests__/pgnTree.test.ts` (new)
- `docs/testing/test_cases_catalog_P13_S09.md`, `docs/pull_requests/pr_P13_S09_pgn_variations.md`, `task.md`

No UI, dependency, Tauri, CSP or workflow changes. Nothing new is persisted.

## Acceptance Criteria

- [ ] An annotated game with nested variations reads into a tree whose main line equals today's `parsePgn` moves.
- [ ] Every line is checked from the right position; an illegal move in a side line is reported with its place.
- [ ] Writing then reading gives the same tree; a game without variations writes the same text as `formatPgn`.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.
