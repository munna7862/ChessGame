# Test Cases Catalog — Phase 13 · Sprint 30: Release v1.1.0

**Sprint:** `P13-S30` (`claude/release-v1.1.0`)  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P13-S30-release-v1.1.0.md`

---

## 1. Test Cases Matrix

| Test ID                                              | Tier            | Scenario & Expected Outcome                                                                      | Location                                                                                                                                    |
| :--------------------------------------------------- | :-------------- | :----------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------ |
| **TC-P13S30-01**                                     | Tier 1 (Vitest) | `CHANGELOG.md` has a `[1.1.0] - 2026-12-12` entry above `[1.0.0]`, with Added and Fixed.         | `src/test/releaseV110.test.ts`                                                                                                              |
| **TC-P13S30-02**                                     | Tier 1          | The release body extracted for `v1.1.0` starts with the 1.1.0 notes and holds nothing of v1.0.0. | same                                                                                                                                        |
| **TC-P13S30-03**                                     | Tier 1          | The release body extracted for `v1.0.0` is still the v1.0.0 notes.                               | same                                                                                                                                        |
| **TC-VER-01..05, TC-PKG-03, TC-REL-01, TC-RC-01/02** | Tier 1          | Existing version checks now expect 1.1.0 in every manifest and the header badge.                 | `src/test/releaseVersioning.test.ts`, `windowsPackaging.test.ts`, `releaseBaselineValidation.test.ts`, `releaseCandidateValidation.test.ts` |

---

## 2. Notes

- Before the notes were added, TC-P13S30-01 and -02 failed and -03 passed; after, all pass.
- No skips, no real-time sleeps, no weakened assertions.
