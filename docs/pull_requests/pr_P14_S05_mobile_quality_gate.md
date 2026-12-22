# Pull Request: Phase 14 · Sprint 05 — Mobile Quality Gate

**Branch:** `claude/p14-s05-mobile-quality` → `main`  
**Plan:** [P14-S05](../../planning/sprints/P14-S05-mobile-quality-gate.md)  
**Catalog:** [test_cases_catalog_P14_S05.md](../testing/test_cases_catalog_P14_S05.md)  
**Coordination:** Claim 43 on #69

---

## Summary

- **Split screen:** the board and the buttons are in sight in half a phone's screen.
- **Large text:** at 130% nothing leaves its button and nothing scrolls sideways.
- **Screen readers:** the computer's moves are spoken, on Windows too, and on a phone no name speaks of keys or a desktop.
- **Android 12's WebView 91:** the source used functions that it does not have, among others for the Back button. A lint rule now names them.
- **The tests:** a `phone` project in Playwright, and emulators with Android 16, 12 and 8 that turn, fold and split the window and enlarge the text.
- **The long test** in the test app: 30 minutes of analysis with speed, battery, heat and memory, for the owner's phone.

## Review Log
