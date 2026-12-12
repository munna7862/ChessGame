# Phase 13 · Sprint 12: Keep Imported Side Lines (BL-1103 follow-up)

## Sprint Objective

Stop losing an imported PGN's side lines, comments and NAGs when the user undoes or plays on after the import, or closes and reopens the app.

## Origin

Follow-up to v1.1 backlog `BL-1103`, from Kira's review of #85 in #69 (comment 7646158647): an extended or shortened imported game still showed its annotations but exported without them. Taken at the owner's direction on 2026-12-12 and claimed in #69 (Claim 16).

## Dependencies

#85 (Sprint 10). Stacked on #86 (Sprint 11).

## Scope

1. PGN export writes the moves actually played as the main line, with the imported side lines, comments and NAGs on the moves it shares with the imported main line. This covers a game shorter than the imported one (after undo) and a longer one (moves played after it).
2. The saved active game gets an optional `pgnAnnotations` field (annotated PGN, at most 200,000 characters; larger annotations are not saved). Restore re-checks it: it is used only when the game has moves, starts where the saved main line starts, and follows it. Saves without the field load as before.

Not in scope: adding new side lines while playing.

## Expected Files / Areas

- `src/domain/persistence/schema.ts` (optional field and limit)
- `src/features/game/GameSessionController.ts` (export, snapshot, restore)
- `src/features/game/__tests__/pgnAnnotationsSession.test.ts` (TC-P13S10-02 and -06 updated), `pgnAnnotationsRestore.test.tsx` (new)
- `tests/e2e/pgn-side-lines-restart.spec.ts` (new)
- `docs/testing/test_cases_catalog_P13_S12.md`, `docs/testing/test_cases_catalog_P13_S10.md` (two rows updated), `docs/pull_requests/pr_P13_S12_keep_side_lines.md`, `task.md`

No dependency, Tauri, CSP or workflow changes. The persisted state version stays 1: the field is optional.

## Acceptance Criteria

- [ ] Export after undo or after more moves keeps the side lines on the moves played.
- [ ] Side lines come back after reopening the app and continuing the game.
- [ ] Saved annotations that no longer match the moves are ignored; old saves load.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.
