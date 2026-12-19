# Test Cases Catalog — Phase 13 · Sprint 33: Release v1.2.0

**Sprint:** `P13-S33` (`claude/youthful-wright-27iijc`)  
**Owner:** SDET Architect  
**Reference:** [P13-S33-release-v1.2.0.md](../../planning/sprints/P13-S33-release-v1.2.0.md)

---

## 1. Test Cases Matrix

| Test ID                                                            | Tier            | Scenario & Expected Outcome                                                                                                                                | Location                                                                                                                                                                                        |
| :----------------------------------------------------------------- | :-------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **TC-P13S33-01**                                                   | Tier 1 (Vitest) | `CHANGELOG.md` has a `[1.2.0] - 2026-12-19` entry above `[1.1.0]`, with Added and Fixed, naming Computer vs Computer and the Endgame Trainer.              | `src/test/releaseV120.test.ts`                                                                                                                                                                  |
| **TC-P13S33-02**                                                   | Tier 1          | The release body extracted for `v1.2.0` starts with the 1.2.0 notes, names both features and the known limitations, and holds nothing of v1.1.0 or v1.0.0. | same                                                                                                                                                                                            |
| **TC-P13S33-03**                                                   | Tier 1          | The release bodies extracted for `v1.1.0` and `v1.0.0` are still their own notes, with nothing of v1.2.0.                                                  | same                                                                                                                                                                                            |
| **TC-VER-01..05, TC-PKG-03/09, TC-REL-01, TC-RC-01/02, TC-E2E-04** | Tier 1, Tier 5  | Existing version checks now expect 1.2.0 in every manifest, the header badge and the launch smoke test.                                                    | `src/test/releaseVersioning.test.ts`, `windowsPackaging.test.ts`, `releaseBaselineValidation.test.ts`, `releaseCandidateValidation.test.ts`, `src/App.test.tsx`, `tests/e2e/app-launch.spec.ts` |
| **TC-P13S30-01..03**                                               | Tier 1          | The v1.1.0 notes tests pass unchanged.                                                                                                                     | `src/test/releaseV110.test.ts`                                                                                                                                                                  |

---

## 2. Notes

- Before the notes were added, TC-P13S33-01 and -02 failed and -03 passed; after, all pass.
- `node scripts/extract_release_notes.mjs --file RELEASE_NOTES.md --tag v1.2.0` writes only the 1.2.0 section, as the release workflow will.
- No skips, no real-time sleeps, no weakened assertions.
