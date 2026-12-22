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

To follow.

## Owner's Steps Before the Tag

In the [Android packaging guide, section 5](../release/android_packaging_guide.md#5-releasing).
