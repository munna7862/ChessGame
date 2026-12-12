# Pull Request: Phase 13 · Sprint 01 — Opening Name & ECO Code (BL-1102)

**Branch:** `claude/p13-s01-eco-opening-classifier` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 01, v1.1 backlog `BL-1102`  
**Catalog Reference:** [test_cases_catalog_P13_S01.md](docs/testing/test_cases_catalog_P13_S01.md)  
**Coordination:** claimed in #69

---

## Summary

Before: the app never said which opening was on the board.

After: the move history panel shows the ECO code and opening name under its title, for example `C70 Ruy Lopez: Morphy Defense`. It follows history review, recognises transpositions, keeps the last name once the game leaves known theory, and shows nothing at the starting position.

How:

- `scripts/generate_eco_openings.mjs` replays the lichess `chess-openings` dataset (CC0) with chess.js and writes `src/domain/openings/ecoPositions.json`, keyed by placement, side to move and castling rights.
- `src/domain/openings/ecoClassifier.ts`: position keys, entry parsing, classification that walks back to the last named position, and a memoised lazy loader. The table is its own build chunk (441 kB, 70 kB gzip), so startup is unchanged.
- `useOpeningClassification` hook and the `opening-label` line in `MoveHistoryPanel`, wired in `App.tsx`.

No dependency, Tauri, CSP or workflow changes. The data is bundled; nothing is fetched at runtime.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS, 142 files / 1,121 tests (base `main` after #72: 139 / 1,106), 0 skips
- `npm run build`: PASS, `ecoPositions` emitted as a separate chunk
- `npm run test:e2e`: runs in CI (`tests/e2e/opening-name.spec.ts`)
