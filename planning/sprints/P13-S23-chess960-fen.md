# Phase 13 · Sprint 23: Chess960 Positions by FEN

## Sprint Objective

Let the user load or start from a Chess960 position by FEN. The FEN dialog and the new-game dialog's custom position validated standard FEN only, so a Chess960 FEN (Shredder-FEN castling such as `HFhf`, or X-FEN with the king or a rook off its standard square) was rejected. This was the "Out of Scope" item of Sprint 8.

## Origin

BL-1101 follow-up. Taken at the owner's direction on 2026-12-12 and claimed in #69 (Claim 27).

## Dependencies

Sprint 22 (Claim 26).

## Scope

1. `validatePositionFen(fen)` in `variantAdapter.ts`: a FEN whose castling needs Chess960 rules is checked by the Chess960 adapter and reported as `variant: "chess960"`; any other FEN by `validateFen`, as before.
2. The FEN dialog uses it and says "Valid Chess960 Position"; the new-game dialog's custom position uses it too.
3. `GameSessionController.loadFen` plays such a FEN with the Chess960 adapter; `resolveNewGameSession` starts a Chess960 game for such a custom position.
4. Loading a FEN drops the previous game's move tree, which does not belong to the new position.

## Expected Files / Areas

- `src/domain/chess/adapters/variantAdapter.ts`
- `src/features/game/GameSessionController.ts`, `types.ts`, `FenModal.tsx`, `NewGameModal.tsx`
- `src/features/game/__tests__/chess960Fen.test.tsx` (new), `tests/e2e/chess960-fen.spec.ts` (new)
- `docs/testing/test_cases_catalog_P13_S23.md`, `docs/pull_requests/pr_P13_S23_chess960_fen.md`, `task.md`

No dependency, Tauri, CSP or workflow changes. Standard FEN validation is unchanged.

## Acceptance Criteria

- [ ] A Chess960 FEN is accepted by both dialogs and named as Chess960.
- [ ] Loading it, or starting a game from it, plays under Chess960 rules (castling onto the rook) and survives a restart.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.
