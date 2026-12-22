# Pull Request: Phase 14 · Sprint 02 — Phone Play Screen

**Branch:** `claude/p14-s02-phone-play-screen` → `main`  
**Plan:** [P14-S02](../../planning/sprints/P14-S02-phone-play-screen.md)  
**Catalog:** [test_cases_catalog_P14_S02.md](../testing/test_cases_catalog_P14_S02.md)  
**Coordination:** Claim 43 on #69

---

## Summary

- **One screen:** board, players, clocks, moves and the main buttons fit without scrolling at seven phone sizes, upright and on its side. The board takes the phone's width, or its height on its side.
- **Move strip, bottom bar and More menu** replace the header and the dock on a phone. More reuses `GameActionDock`, so an action added there reaches both layouts.
- **The Windows app is unchanged:** the phone layout starts below its smallest window, and every phone style hangs on one class.
- **`useMoveNavigation`** now holds the stepping rules that were inside `MoveHistoryPanel`; the panel behaves as before.

## Review Log

Filled in below as reviews come in.
