# Pull Request: Phase 13 · Sprint 07 — Chess960 Rules (BL-1101, part A)

**Branch:** `claude/p13-s07-chess960-rules` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 07, v1.1 backlog `BL-1101` (part A)  
**Catalog Reference:** [test_cases_catalog_P13_S07.md](docs/testing/test_cases_catalog_P13_S07.md)  
**Coordination:** claimed in #69 (Claim 11)

---

## Summary

Before: the domain layer only knew standard chess; chess.js 1.4.0 has no Chess960 support, so a Fischer Random start position could not castle correctly.

After: `Chess960Adapter` plays full Chess960 behind the same `ChessAdapterPort` as the standard game, and `chess960.ts` produces all 960 start positions by number (518 is the standard set-up). Nothing in the app uses it yet; the new-game option, board input and engine support are part B.

How:

- chess.js is loaded with no castling rights; the adapter adds castling, keeps rook-file castling rights, its own history and repetition keys, and works out game status itself.
- Castling follows FIDE Chess960 rules, including the case where the castling rook was shielding the king's destination. A castling move is written king-takes-own-rook (`b1a1`, the UCI_Chess960 form); `makeMove` also accepts the g/c destination when no ordinary king move goes there.
- X-FEN in and out (Shredder-FEN letters accepted), SAN `O-O` / `O-O-O`, threefold repetition with castling rights in the key, PGN with `Variant "Chess960"`, `SetUp` and `FEN`.
- `dependencyInversion.test.ts` now names both chess.js adapters explicitly.

Perft expectations come from the repository's own `stockfish.js` in `UCI_Chess960` mode; during development 40 random Chess960 positions matched it to depth 3.

No UI, dependency, Tauri, CSP or workflow changes.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS, 151 files / 1,175 tests (base `main` after #77: 149 / 1,156), 0 skips
- `npm run build`: PASS (bundle unchanged; the adapter is not imported by the app yet)
- `npm run test:e2e`: runs in CI (no new E2E; no UI change)
