# Phase 13 · Sprint 07: Chess960 Rules (v1.1 backlog BL-1101, part A)

## Sprint Objective

Give the domain layer complete Chess960 (Fischer Random) rules behind the existing `ChessAdapterPort`, so a later sprint can offer Chess960 games in the app without touching move generation again.

## Origin

v1.1 post-release backlog `BL-1101` (complexity Medium, priority High), the highest-priority item left, taken at the owner's direction on 2026-12-12 ("Proceed with your recommendations until 6pm"). Claimed in coordination issue #69 (Claim 11).

Part B (new-game option, board input for castling onto the rook, Stockfish `UCI_Chess960`, saved games) is a follow-up. Nothing in the app uses the new adapter yet.

## Dependencies

None beyond `main` (the domain layer and `chess.js` 1.4.0, which has no Chess960 support).

## Scope

1. `src/domain/chess/chess960.ts`: Scharnagl numbering 0–959 (518 is the standard set-up), back rank and start FEN for a number, number for a back rank, random number with an injectable source.
2. `src/domain/chess/adapters/chess960Adapter.ts`: `Chess960Adapter` implementing `ChessAdapterPort`.
   - chess.js is loaded with no castling rights; the adapter keeps rook-file castling rights, its own history and repetition keys.
   - Castling follows FIDE Chess960 rules: king not in check; every square either piece crosses or lands on empty apart from those two pieces; no square the king crosses or lands on attacked; and the king not attacked once the rook has moved (the rook may have been shielding it).
   - A castling move goes from the king's square to its own rook's square (UCI_Chess960 convention); makeMove also accepts the g/c destination when no ordinary king move goes there.
   - X-FEN in and out (Shredder-FEN letters accepted on input), SAN `O-O` / `O-O-O`, status (checkmate, stalemate, threefold with castling rights in the key, insufficient material, 50-move rule), resign / timeout / draw, undo, PGN with `Variant "Chess960"`, `SetUp` and `FEN`.
3. Exports from `src/domain/chess/index.ts`.

## Expected Files / Areas

- `src/domain/chess/chess960.ts`, `src/domain/chess/adapters/chess960Adapter.ts`, `src/domain/chess/index.ts`
- `src/domain/chess/__tests__/chess960.test.ts`, `src/domain/chess/__tests__/chess960Adapter.test.ts`
- `docs/testing/test_cases_catalog_P13_S07.md`, `docs/pull_requests/pr_P13_S07_chess960_rules.md`, `task.md`

No UI, dependency, Tauri, CSP or workflow changes.

## Acceptance Criteria

- [ ] All 960 start positions are generated, distinct and legal; 518 is `RNBQKBNR`.
- [ ] Perft matches Stockfish (`UCI_Chess960`) on the standard start, Kiwipete and Chess960 positions, including the shielding-rook case.
- [ ] X-FEN round-trips; malformed castling fields are rejected with `INVALID_FEN`.
- [ ] PGN export carries the Variant and starting FEN and imports back to the same game.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.
