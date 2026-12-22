# Pull Request: Phase 14 · Sprint 04 — Behaving Like an Android App

**Branch:** `claude/p14-s04-android-behaviour` → `main`  
**Plan:** [P14-S04](../../planning/sprints/P14-S04-behaving-like-an-android-app.md)  
**Catalog:** [test_cases_catalog_P14_S04.md](../testing/test_cases_catalog_P14_S04.md)  
**Coordination:** Claim 43 on #69

---

## Summary

- **Back** closes the innermost thing first and then leaves the app running in the background.
- **Leaving the app** stops the clock and the engine and saves. The clock waits for a tap on return.
- **Saves are also files,** written at once, so Android can end the app at any time.
- **Exports** open the share sheet; copying and pasting go through the phone.
- **A plugin of our own** (about 130 lines of Java) takes the place of the official `filesystem` plugin, for the reason in the sprint plan.

## Review Log

Filled in below as reviews come in.
