# Test Cases Catalog — Phase 13 · Sprint 40: Release v1.4.0

**Sprint:** `P13-S40`  
**Owner:** SDET Architect  
**Reference:** [P13-S40-release-v1.4.0.md](../../planning/sprints/P13-S40-release-v1.4.0.md)

---

## 1. Test Cases Matrix

| Test ID                                                            | Tier               | Scenario & Expected Outcome                                                                                                                                                                                                                              | Location                                                                                                                                                                                        |
| :----------------------------------------------------------------- | :----------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **TC-P13S40-01**                                                   | Tier 1 (Vitest)    | `CHANGELOG.md` has a `[1.4.0]` entry above `[1.3.0]`, with Added, Changed and Fixed, naming Stockfish 19, Elo opponents, move hints, the game library and the Levels 1 to 3 retune.                                                                      | `src/test/releaseV140.test.ts`                                                                                                                                                                  |
| **TC-P13S40-02**                                                   | Tier 1             | The release body extracted for `v1.4.0` starts with the 1.4.0 notes, has the features, Installing, the Stockfish GPL-3.0 licence and Known Limitations (engine memory in MB, library in local storage, Elo scale), and holds nothing of v1.3.0 or older. | same                                                                                                                                                                                            |
| **TC-P13S40-03**                                                   | Tier 1             | The release bodies extracted for `v1.3.0`, `v1.2.0`, `v1.1.0` and `v1.0.0` are still their own notes, with nothing of v1.4.0.                                                                                                                            | same                                                                                                                                                                                            |
| **TC-VER-01..05, TC-PKG-03/09, TC-REL-01, TC-RC-01/02, TC-E2E-04** | Tier 1, Tier 5     | Existing version checks expect 1.4.0 in every manifest, the header badge and the launch smoke test.                                                                                                                                                      | `src/test/releaseVersioning.test.ts`, `windowsPackaging.test.ts`, `releaseBaselineValidation.test.ts`, `releaseCandidateValidation.test.ts`, `src/App.test.tsx`, `tests/e2e/app-launch.spec.ts` |
| **TC-P13S36-01..03, TC-P13S33-01..03, TC-P13S30-01..03**           | Tier 1             | The v1.3.0, v1.2.0 and v1.1.0 notes tests pass unchanged.                                                                                                                                                                                                | `src/test/releaseV130.test.ts`, `releaseV120.test.ts`, `releaseV110.test.ts`                                                                                                                    |
| **TC-P13S35-VIS-01/02**                                            | Tier 5 (container) | The screenshot tests pass with the existing reference images: the version badge is hidden in them.                                                                                                                                                       | `tests/e2e/visual/app.visual.ts` (CI)                                                                                                                                                           |
| **CHK-40-01**                                                      | Manual (owner)     | On Windows, the installed v1.4.0 build: one game against an Elo and one against Level 1 or 2 get legal replies; a hint shows; a finished game appears in the library and reopens; the app's memory in Task Manager is noted. Before the tag.             | The owner, recorded in the PR record                                                                                                                                                            |

---

## 2. Notes

- TC-P13S40-01 and -02 fail before the notes are written and pass after; -03 passes throughout.
- `node scripts/extract_release_notes.mjs --file RELEASE_NOTES.md --tag v1.4.0` writes only the 1.4.0 section, as the release workflow will.
- No skips, no real-time sleeps, no weakened assertions.
