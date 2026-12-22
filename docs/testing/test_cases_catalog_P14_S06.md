# Test Cases Catalog — Phase 14 · Sprint 06: Release v1.5.0

**Sprint:** `P14-S06`  
**Owner:** SDET Architect  
**Reference:** [P14-S06-release-v1.5.0.md](../../planning/sprints/P14-S06-release-v1.5.0.md)

---

## 1. Test Cases Matrix

| Test ID              | Tier        | Scenario & Expected Outcome                                                                                                                          |
| :------------------- | :---------- | :--------------------------------------------------------------------------------------------------------------------------------------------------- |
| **TC-P14S06-01**     | Tier 4      | About names the licence, both sources and that there is no warranty; each text opens from the app's own file, is read once, and a failure says so.   |
| **TC-P14S06-02**     | Tier 1      | `CHANGELOG.md` has 1.5.0 above 1.4.0 with its headings.                                                                                              |
| **TC-P14S06-03**     | Tier 1      | The release body for `v1.5.0` is only its own notes, with how to install on both systems, the licence and the known limits.                          |
| **TC-P14S06-04**     | Tier 1      | Publishing needs the Android job; the key is on disk for one step only; without a key only a dry run goes on; every action is pinned to a commit.    |
| **TC-P14S06-05**     | Tier 1      | `checksums.txt` lists the APK.                                                                                                                       |
| **TC-P14S06-06**     | Tier 1      | The certificate file, once it is there, is a fingerprint and not the test key's.                                                                     |
| **TC-P14S06-07**     | Tier 1      | `LICENSE` is the GPL's whole text, and the manifests agree with it.                                                                                  |
| **TC-P14S06-08**     | Tier 1      | The notices name every npm package that ships.                                                                                                       |
| **TC-P14S06-E2E-01** | Tier 5      | In the built page, About opens both texts, and the dialog stays inside the window.                                                                   |
| **TC-P14S06-KEY-01** | Run by hand | `create_release_key.ps1` in Windows PowerShell and PowerShell 7 makes a key, refuses to replace it, and an APK signed with it passes `check_apk.sh`. |
| **TC-P14S06-KEY-02** | Run by hand | `check_apk.sh` refuses an APK signed with the test key where the owner's is expected, and the other way round.                                       |
| **TC-P14S06-DRY-01** | Run by hand | A dry run of `release.yml` ends green, with the installers and the APK as artifacts and nothing published.                                           |

The version tests (TC-VER, TC-REL) and the app launch test expect 1.5.0.

## 2. Owner's Checks

CHK-P14-01 to -05 in the [Android packaging guide](../release/android_packaging_guide.md), then section 5 of that guide for the key and the tag.
