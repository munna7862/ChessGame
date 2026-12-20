# Test Cases Catalog — Phase 13 · Sprint 36: Release v1.3.0

**Sprint:** `P13-S36` (`claude/youthful-wright-27iijc`)  
**Owner:** SDET Architect  
**Reference:** [P13-S36-release-v1.3.0.md](../../planning/sprints/P13-S36-release-v1.3.0.md)

---

## 1. Test Cases Matrix

| Test ID                                                            | Tier               | Scenario & Expected Outcome                                                                                                                                   | Location                                                                                                                                                                                        |
| :----------------------------------------------------------------- | :----------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------ | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **TC-P13S36-01**                                                   | Tier 1 (Vitest)    | `CHANGELOG.md` has a `[1.3.0] - 2026-12-20` entry above `[1.2.0]`, with Added and Fixed, naming Puzzles, the Lichess source and the page-scroll fix.          | `src/test/releaseV130.test.ts`                                                                                                                                                                  |
| **TC-P13S36-02**                                                   | Tier 1             | The release body extracted for `v1.3.0` starts with the 1.3.0 notes, has Puzzles, Fixes and Known Limitations, and holds nothing of v1.2.0, v1.1.0 or v1.0.0. | same                                                                                                                                                                                            |
| **TC-P13S36-03**                                                   | Tier 1             | The release bodies extracted for `v1.2.0`, `v1.1.0` and `v1.0.0` are still their own notes, with nothing of v1.3.0.                                           | same                                                                                                                                                                                            |
| **TC-VER-01..05, TC-PKG-03/09, TC-REL-01, TC-RC-01/02, TC-E2E-04** | Tier 1, Tier 5     | Existing version checks now expect 1.3.0 in every manifest, the header badge and the launch smoke test.                                                       | `src/test/releaseVersioning.test.ts`, `windowsPackaging.test.ts`, `releaseBaselineValidation.test.ts`, `releaseCandidateValidation.test.ts`, `src/App.test.tsx`, `tests/e2e/app-launch.spec.ts` |
| **TC-P13S33-01..03, TC-P13S30-01..03**                             | Tier 1             | The v1.2.0 and v1.1.0 notes tests pass unchanged.                                                                                                             | `src/test/releaseV120.test.ts`, `releaseV110.test.ts`                                                                                                                                           |
| **TC-P13S35-VIS-01/02**                                            | Tier 5 (container) | The screenshot tests pass with the existing reference images: the version badge is hidden in them.                                                            | `tests/e2e/visual/app.visual.ts` (CI)                                                                                                                                                           |

---

## 2. Notes

- Before the notes were added, TC-P13S36-01 and -02 failed and -03 passed; after, all pass.
- `node scripts/extract_release_notes.mjs --file RELEASE_NOTES.md --tag v1.3.0` writes only the 1.3.0 section, as the release workflow will.
- No skips, no real-time sleeps, no weakened assertions.
