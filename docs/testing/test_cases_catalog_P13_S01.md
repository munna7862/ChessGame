# Test Cases Catalog — Phase 13 · Sprint 01: Opening Name & ECO Code

**Sprint:** `P13-S01` (`claude/p13-s01-eco-opening-classifier`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S01-eco-opening-classifier.md` (v1.1 backlog `BL-1102`)

---

## 1. Test Cases Matrix

| Test ID              | Tier                | Scenario & Expected Outcome                                                                                                  | Location                                                       |
| :------------------- | :------------------ | :--------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------- |
| **TC-P13S01-01**     | Tier 1 (Vitest)     | Position keys keep placement, side to move and castling; malformed FENs give `null`.                                         | `src/domain/openings/__tests__/ecoClassifier.test.ts`          |
| **TC-P13S01-02**     | Tier 1              | Table entries parse into ECO code, family and variation; malformed entries are rejected.                                     | same                                                           |
| **TC-P13S01-03**     | Tier 1              | An exact position match names the opening.                                                                                   | same                                                           |
| **TC-P13S01-04**     | Tier 1              | Unknown positions fall back to the last named one; no match gives `null`.                                                    | same                                                           |
| **TC-P13S01-05**     | Tier 1              | The generated table names `B90 Sicilian Defense: Najdorf Variation` after 5...a6.                                            | same                                                           |
| **TC-P13S01-06**     | Tier 1              | Transposition: 1.d4 Nf6 2.c4 e6 3.Nc3 Bb4 and 1.c4 e6 2.Nc3 Nf6 3.d4 Bb4 both give `E20 Nimzo-Indian Defense`.               | same                                                           |
| **TC-P13S01-07**     | Tier 1              | Every generated entry has a valid key and parses; codes span `A00` to `E99`.                                                 | same                                                           |
| **TC-P13S01-08**     | Tier 2 (fast-check) | Random legal playouts never throw; a match index is always in range; no match means no position in the game is in the table. | same                                                           |
| **TC-P13S01-09**     | Tier 1              | The lazy table loads once and is shared.                                                                                     | same                                                           |
| **TC-P13S01-10**     | Tier 4 (RTL)        | The hook reports loading, then the live position's opening; out-of-book moves keep the last name.                            | `src/features/game/__tests__/openingClassification.test.tsx`   |
| **TC-P13S01-11**     | Tier 4              | The hook follows the reviewed ply; the starting position names none.                                                         | same                                                           |
| **TC-P13S01-12**     | Tier 4              | An empty game names no opening.                                                                                              | same                                                           |
| **TC-P13S01-13**     | Tier 4              | A table that fails to load reports `unavailable` and no opening.                                                             | same                                                           |
| **TC-P13S01-14**     | Tier 4              | The history panel shows code and full name (with an accessible "Opening:" prefix) only when an opening is known.             | same                                                           |
| **TC-P13S01-15**     | Tier 4              | In the app, 1.e4 c5 names `B20 Sicilian Defense`; review back shows `B00`; the start shows none.                             | `src/features/game/__tests__/openingLabelIntegration.test.tsx` |
| **TC-P13S01-E2E-01** | Tier 5 (Playwright) | Ruy Lopez to 3...a6 shows `C70`; previous ply `C60`; start none; jump to live `C70`.                                         | `tests/e2e/opening-name.spec.ts`                               |
| **TC-P13S01-E2E-02** | Tier 5              | At 1200×800 the name stays on one line with ellipsis, the label does not overflow, and the page has no scroll.               | same                                                           |

---

## 2. Notes

- Source data: lichess `chess-openings` (CC0 1.0), 3,865 rows giving 3,864 unique positions (one duplicate position kept once). Regenerate with `node scripts/generate_eco_openings.mjs <dir-with-a..e.tsv>`.
- The table is a separate build chunk (about 441 kB, 70 kB gzip) loaded on first use.
