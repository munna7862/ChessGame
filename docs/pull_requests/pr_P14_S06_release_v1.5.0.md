# Pull Request: Phase 14 · Sprint 06 — Release v1.5.0

**Branch:** `claude/p14-s06-release-v1.5.0` → `main`  
**Plan:** [P14-S06](../../planning/sprints/P14-S06-release-v1.5.0.md)  
**Catalog:** [test_cases_catalog_P14_S06.md](../testing/test_cases_catalog_P14_S06.md)  
**Coordination:** Claim 43 on #69

---

## Summary

- **One tag, both systems:** `release.yml` also builds, signs, checks and publishes the Android app, and lists it in `checksums.txt`.
- **The owner's key:** made by a script on the owner's computer, used from two GitHub secrets, on disk for one step. A release without it stops in the first minute; an APK with another key is refused.
- **Licence:** ChessForge is under GPL-3.0 from now on, the owner's decision. About shows the licence, where both sources are, and the notices of the other software, on Windows too.
- **Version 1.5.0** with its changelog, release notes and README.

Merging publishes nothing. The tag does, and it is the owner's.

## Review Log

**Independent review (2026-12-22, `9a8bca7`)** by a separate Claude reviewer that did not write the code and was given only the branch and the plan: 2 blocking, 10 non-blocking, 9 suggestions.

- [Reviewer] -> [SDE]: BLOCKING - The standard chess pieces are Colin M.L. Burnett's, and nothing said so. **Fixed**: named in the notices and the README.
- [Reviewer] -> [SDE]: BLOCKING - The notices called all Rust crates MIT or Apache-2.0, brought none of their texts, and only linked the Apache License. **Fixed**: all 207 crates with their own texts, the five under MPL-2.0 with their source, and the Apache License in full.
- [Reviewer] -> [DO]: NON-BLOCKING - A tag of another version was published anyway. **Fixed**: it stops the release at the start.
- [Reviewer] -> [SDE]: NON-BLOCKING - While a clock ran, the focus jumped back to a dialog's first button ten times a second, an older fault. **Fixed** (TC-P14S06-09).
- [Reviewer] -> [DO]: NON-BLOCKING - When the key script failed it hid the reason, and could not be run again. **Fixed**.
- [Reviewer] -> [SDET]: NON-BLOCKING - TC-P14S06-04 and -05 let several faults pass. **Fixed**: each fault the review named now fails a test.
- [Reviewer] -> [DO]: NON-BLOCKING - An empty `checksums.txt` counted as verified. **Fixed**, and a release needs exactly one `.exe`, `.msi` and `.apk`.
- [Reviewer] -> [SM]: NON-BLOCKING - The notes left out where Android blocks such installs, and that Android 8 to 12 were not played on. **Fixed**.
- [Reviewer] -> [SDE]: NON-BLOCKING - No copyright line. **Fixed** in About and the README.
- [Reviewer] -> [SEC]: NON-BLOCKING - Any branch could have read the signing key. **Fixed**: it is a secret of a GitHub environment for `main` and `v*` tags only.
- [Reviewer] -> [All]: SUGGESTIONS - Taken: no cancelled release, clipboard history, how to paste, the command outside the table, the whole certificate compared, the release date set with the key, `Cargo.lock` committed, the package's description, the openings named. The Windows installer's description stays, since it is for Windows only.

## Verification

- **CI on the pull request's last commit** is the record for lint, types, tests, screenshots, the Windows build, the APK checks and the emulators. It merges only when all are green.
- **The key script** (TC-P14S06-KEY-01 and -02, run 51008657752, throwaway key): in Windows PowerShell it made a key, run again kept it and wrote the same text file, and refused a wrong password, a short one, one with a space and one with "ä"; a folder with a space and a relative one work. PowerShell 7 made a key too. An APK signed with it passes the check, and is refused as the test key's and for a shortened fingerprint.
- **The release without publishing** (TC-P14S06-DRY-01): its result is in the pull request's description.
- **Not done yet:** the owner's key, the phone checks and the tag.

## Owner's Steps Before the Tag

In the [Android packaging guide, section 5](../release/android_packaging_guide.md#5-releasing).
