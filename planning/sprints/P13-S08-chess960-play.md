# Phase 13 · Sprint 08: Chess960 in the App (v1.1 backlog BL-1101, part B)

## Sprint Objective

Let players start, play, save, resume, import and analyse Chess960 games, using the domain rules from Sprint 07 (`Chess960Adapter`).

## Origin

v1.1 post-release backlog `BL-1101` (complexity Medium, priority High), part B, taken at the owner's direction on 2026-12-12 ("Proceed with your recommendations until 6pm"). Claimed in coordination issue #69 (Claim 12).

## Dependencies

Sprint 07 (`claude/p13-s07-chess960-rules`, PR #81). This branch is stacked on it and is merged with `main` once #81 merges.

## Scope

1. **New game.** A Rules choice (Standard / Chess960). Chess960 takes a start position 0–959, or empty for a random one each game, with a "Pick random" button and a preview of White's back rank (with an accessible label naming the pieces). Custom FEN applies to standard games only.
2. **Session.** `GameSessionConfig.variant` picks the adapter (`createVariantAdapter`). The state carries `variant`. Reset keeps a Chess960 game's own start; a new rule set builds a fresh adapter.
3. **Saves.** `PersistedActiveGame` gains optional `variant` and `startFen` (older saves stay valid and load as standard). A Chess960 save replays its moves from `startFen`, or loads the saved position when that fails. Recovery accepts rook-file castling rights.
4. **PGN.** A `Variant` tag of Chess960 / Fischerandom / Fischer Random imports under Chess960 rules; the preview reports the variant; a failed import leaves the game and rule set unchanged.
5. **Board.** Castling onto the king's own rook is a move, not a capture. The king's g/c castling square is also offered when no ordinary king move goes there.
6. **Engine and analysis.** `EngineSearchOptions.chess960` (defaults to "this position's castling rights need Chess960 rules"); the bridge sends `setoption name UCI_Chess960` only when it changes. Single-position helpers (game-over check, engine-line SAN, best-move SAN, review positions, recovery) use `createAdapterForFen`, which picks the Chess960 adapter only where castling needs it.

## Expected Files / Areas

- Domain: `chess960.ts` (`CHESS_VARIANTS`), `adapters/chess960Adapter.ts` (`requiresChess960Castling`, `toStandardCastlingFen`, `getStartFen`), new `adapters/variantAdapter.ts`, `persistence/schema.ts`.
- Game: `types.ts`, `GameSessionController.ts`, `NewGameModal.tsx` / `.css`, new `chess960Options.ts`, `useGameRecovery.ts`, `moveHistoryUtils.ts`.
- Engine / analysis / board: `types.ts`, `EngineServiceImpl.ts`, `StockfishWorkerBridge.ts`, `principalVariation.ts`, `usePositionEvaluation.ts`, `useGameAnalysis.ts`, `useBoardInteraction.ts`.
- Tests and docs: four Vitest files, `tests/e2e/chess960.spec.ts`, this plan, the catalog, the PR record, `task.md`.

No dependency, Tier 1 config, Tauri, CSP or workflow changes.

## Out of Scope

- Opening names: the ECO table describes the standard start, so it simply finds no match for other Chess960 positions.
- Loading an arbitrary Chess960 FEN through the FEN dialog or "start from this position" (they validate standard FEN only).

## Acceptance Criteria

- [ ] A Chess960 game can be started by number or at random, and the start matches the preview.
- [ ] Castling works by moving the king onto its rook and by moving it to its g/c square.
- [ ] A Chess960 game survives a reload with its moves, and exports / imports as PGN with `Variant "Chess960"`.
- [ ] Stockfish is put in `UCI_Chess960` mode exactly for positions that need it.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.
