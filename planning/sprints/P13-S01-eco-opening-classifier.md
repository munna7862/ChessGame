# Phase 13 · Sprint 01: Opening Name & ECO Code (v1.1 backlog BL-1102)

## Sprint Objective

Show the name and ECO code of the opening on the board (for example `B90 Sicilian Defense: Najdorf Variation`), for the live position and for positions reviewed in the move history.

## Origin

First item from the approved v1.1 post-release backlog (`docs/release/v1.1_post_release_backlog.md`, `BL-1102`, complexity Low, priority High), taken up after Phase 12 at the owner's direction on 2026-12-12. This sprint covers the classifier and its display; an interactive opening explorer (book moves and statistics) is out of scope.

## Dependencies

Phase 12 complete (Sprint 06 acceptance gate in #73).

## Scope

1. Generate an offline position table from the lichess `chess-openings` dataset (CC0 1.0 Public Domain Dedication) with `scripts/generate_eco_openings.mjs`. Positions are keyed by piece placement, side to move and castling rights; the en passant field is left out.
2. Pure classifier in `src/domain/openings/`: position keys, entry parsing, and classification that walks back to the last named position (handles transpositions and keeps the name after the game leaves theory).
3. Lazy loading: the table is a separate build chunk, loaded on first use, so startup is unaffected.
4. `useOpeningClassification` hook and an opening line in the move history panel header (`opening-label`, `opening-eco`, `opening-name`), following history review.

## Expected Files / Areas

- `scripts/generate_eco_openings.mjs` (new)
- `src/domain/openings/` (new: classifier, generated `ecoPositions.json`, tests)
- `src/features/game/useOpeningClassification.ts` (new), `MoveHistoryPanel.tsx/.css`, `index.ts`
- `src/App.tsx` (wiring)
- `tests/e2e/opening-name.spec.ts` (new)
- `docs/testing/test_cases_catalog_P13_S01.md`, `docs/pull_requests/pr_P13_S01_eco_opening_classifier.md`, `task.md`

No dependency, Tauri, CSP or workflow changes.

## Acceptance Criteria

- [ ] Standard lines are named correctly (Najdorf `B90`, Ruy Lopez `C60`/`C70`, Nimzo-Indian `E20` by transposition).
- [ ] Review of earlier plies shows that ply's opening; the starting position shows none.
- [ ] The table loads lazily and a failed load leaves the panel without a label.
- [ ] Long names stay on one line without overflow at 1200×800.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, build.
