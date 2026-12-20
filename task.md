# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 35: Layout Fixes and Visual Tests**  
Branch: `claude/youthful-wright-27iijc`. Follows Sprint 34 (Puzzle Mode), merged as #110 (`4bcc24c`) on 2026-12-20 with CI green on its final head (`cbf98d7`). Asked for by the owner on 2026-12-20 after a UI check of Computer vs Computer games. Plan: `planning/sprints/P13-S35-layout-fixes-and-visual-tests.md`.

---

## Sprint Tasks Breakdown

- [x] **DO-1334**: [DevOps Engineer] Sprint 34 closed out: #110 merged with CI green; its PR record is ticked.
- [x] **PO-1335**: [Product Owner] UI check on `main` at `4bcc24c`: Computer vs Computer games watched and every dialog measured at six window sizes. Seven defects confirmed (plan, "Confirmed Defects").
- [x] **SM-1338**: [Scrum Master] Sprint plan `planning/sprints/P13-S35-layout-fixes-and-visual-tests.md`; scope, out of scope and owner decisions.
- [ ] **SM-1339**: [Scrum Master] Owner decisions: stepping back in Computer vs Computer, screenshot tests in this sprint, protected-file changes for them. Claim posted in #69 after approval.
- [x] **SDET-1370**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S35.md` (`TC-P13S35-01` to `-06`, `-E2E-01` to `-05`, `-VIS-01` and `-02`) with fixtures S1, P1 and P2.
- [ ] **DEV-1343**: [Dev Architect / Senior SDE] The move list scrolls only itself; the desktop layout fits the window (defect 1).
- [ ] **DEV-1344**: [Dev Architect / Senior SDE] New Game dialog with a fixed header and footer, opening at its top; Settings tabs keep their height (defects 2 and 3).
- [ ] **DEV-1345**: [Dev Architect / Senior SDE] Stepping back pauses a Computer vs Computer game; names and move counts in the result and resume dialogs (defects 4 to 7).
- [ ] **SDET-1371**: [SDET Architect] Layout guards (`tests/e2e/layout-guards.spec.ts`), each shown to fail on `main`; component and app tests; mutation checks.
- [ ] **DEV-1346**: [Dev Architect / Senior SDE] If approved: the `visual` Playwright project, reference images taken in the pinned Playwright container, the CI job and the manual reference-image workflow.
- [ ] **SEC-1335**: [Security Officer] If layer B is approved: review the workflow changes (pinned actions and image, write access only in the reference-image workflow, which refuses `main`). Otherwise confirm that no protected file changed.
- [ ] **PO-1336**: [Product Owner] UX review from screenshots at the six window sizes, before and after.
- [ ] **DO-1335**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S35_layout_fixes_and_visual_tests.md`; CI green; owner merge.

---

## Sprint Review Comments & Refinement Loop

UI check, 2026-12-20, `main` at `4bcc24c` (details and measurements in the plan):

- [PO] -> [SDE]: BLOCKING - Every move or step through the history scrolls the whole page, because the move list uses `scrollIntoView` and the desktop sidebar is not bounded to the window. In Computer vs Computer after 30 plies the page scrolls by 151 px at 1200×800 (header, Pause and the top player off screen) and by 705 px at 1024×768 (the whole board off screen). In a two-player game at 1024×768, after two moves only 198 px of the board is still in view.
- [PO] -> [SDE]: BLOCKING - The New Game dialog hides Cancel and Start Game when it opens, at every size including 1920×1080. At 1366×768 and below (the default 1200×800 window included) it opens scrolled to Player 1 Name, with the title and Game Mode hidden above.
- [PO] -> [SDE]: BLOCKING - The Settings tabs are cut in half at the minimum window (800×600).
- [PO] -> [SDE]: NON-BLOCKING - Stepping back during a Computer vs Computer game returns to the live position at the next engine move.
- [PO] -> [SDE]: NON-BLOCKING - Engine names show their colour twice in the result and resume dialogs ("Stockfish (White) (White)").
- [PO] -> [SDE]: NON-BLOCKING - The resume dialog counts plies as moves ("21 moves played" for 21 plies); the result dialog says "1 plies".
- [SDET] -> [SM]: NON-BLOCKING - No current test measures layout; the existing visual suite checks visibility and horizontal overflow only. Layout guards (layer A) would have caught the three blocking defects; screenshot tests (layer B) need protected-file changes.

---

## Persona Handoff Status

- **Current Persona:** Scrum Master
- **Handoff Target:** Owner decisions on the plan, then implementation
- **Sprint Status:** **PLANNED** (awaiting the owner's decisions)
