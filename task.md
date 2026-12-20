# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 35: Layout Fixes and Visual Tests**  
Branch: `claude/youthful-wright-27iijc`. Follows Sprint 34 (Puzzle Mode), merged as #110 (`4bcc24c`) on 2026-12-20 with CI green on its final head (`cbf98d7`). Asked for by the owner on 2026-12-20 after a UI check of Computer vs Computer games. Plan: `planning/sprints/P13-S35-layout-fixes-and-visual-tests.md`.

---

## Sprint Tasks Breakdown

- [x] **DO-1334**: [DevOps Engineer] Sprint 34 closed out: #110 merged with CI green; its PR record is ticked.
- [x] **PO-1335**: [Product Owner] UI check on `main` at `4bcc24c`: Computer vs Computer games watched and every dialog measured at six window sizes. Seven defects confirmed (plan, "Confirmed Defects").
- [x] **SM-1338**: [Scrum Master] Sprint plan `planning/sprints/P13-S35-layout-fixes-and-visual-tests.md`; scope, out of scope and owner decisions.
- [x] **SM-1339**: [Scrum Master] Owner decisions: stepping back in Computer vs Computer, screenshot tests in this sprint, protected-file changes for them. All three approved as recommended on 2026-12-20; Claim 39 posted in #69.
- [x] **SDET-1370**: [SDET Architect] Author `docs/testing/test_cases_catalog_P13_S35.md` (`TC-P13S35-01` to `-06`, `-E2E-01` to `-05`, `-VIS-01` and `-02`) with fixtures S1, P1 and P2.
- [x] **DEV-1343**: [Dev Architect / Senior SDE] The move list scrolls only itself; the desktop layout fits the window (defect 1).
- [x] **DEV-1344**: [Dev Architect / Senior SDE] New Game dialog with a fixed header and footer, opening at its top; Settings tabs keep their height (defects 2 and 3).
- [x] **DEV-1345**: [Dev Architect / Senior SDE] Stepping back pauses a Computer vs Computer game; names and move counts in the result and resume dialogs (defects 4 to 7).
- [x] **DEV-1347**: [Dev Architect / Senior SDE] Player panels stay one line high: the name first, then the captured pieces on at most two rows (defect 8, found by the layout guards).
- [x] **SDET-1371**: [SDET Architect] Layout guards (`tests/e2e/layout-guards.spec.ts`): 10 of 17 fail against `main`'s source, all pass after the fixes; component tests `TC-P13S35-01` to `-07`; each fix undone in turn is caught.
- [x] **DEV-1346**: [Dev Architect / Senior SDE] Screenshot tests (`tests/e2e/visual/`, `playwright.visual.config.ts`), the `visual-tests` CI job in the pinned Playwright container and the `visual-baselines.yml` workflow. The 15 reference images were taken by the workflow on this branch (run 50600160756, commit `68ca07b`) and reviewed one by one.
- [x] **SEC-1335**: [Security Officer] Workflow review: actions pinned to the same major versions as before, image pinned to `v1.62.1-noble`; CI keeps `contents: read`; in `visual-baselines.yml` only the commit job can write, it runs none of the branch's code, accepts only PNG files, checks that the branch has not moved and refuses `main`; fork pull requests are ignored; branch names reach the shell only through environment variables.
- [x] **PO-1336**: [Product Owner] UX review from screenshots at the six window sizes, before and after. Fixed during review: with an earlier version of the player panel, the engine names shortened to "Stockfis…" at 1200×800; they are now shown in full there.
- [/] **DO-1335**: [DevOps Engineer] PR record `docs/pull_requests/pr_P13_S35_layout_fixes_and_visual_tests.md` written; reference images taken and reviewed; CI green and owner merge to follow.

---

## Sprint Review Comments & Refinement Loop

UI check, 2026-12-20, `main` at `4bcc24c` (details and measurements in the plan):

- [PO] -> [SDE]: BLOCKING - Every move or step through the history scrolls the whole page, because the move list uses `scrollIntoView` and the desktop sidebar is not bounded to the window. In Computer vs Computer after 30 plies the page scrolls by 151 px at 1200×800 (header, Pause and the top player off screen) and by 705 px at 1024×768 (the whole board off screen). In a two-player game at 1024×768, after two moves only 198 px of the board is still in view.
- [PO] -> [SDE]: BLOCKING - The New Game dialog hides Cancel and Start Game when it opens, at every size including 1920×1080. At 1366×768 and below (the default 1200×800 window included) it opens scrolled to Player 1 Name, with the title and Game Mode hidden above.
- [PO] -> [SDE]: BLOCKING - The Settings tabs are cut in half at the minimum window (800×600).
- [PO] -> [SDE]: NON-BLOCKING - Stepping back during a Computer vs Computer game returns to the live position at the next engine move.
- [PO] -> [SDE]: NON-BLOCKING - Engine names show their colour twice in the result and resume dialogs ("Stockfish (White) (White)").
- [PO] -> [SDE]: NON-BLOCKING - The resume dialog counts plies as moves ("21 moves played" for 21 plies); the result dialog says "1 plies".
- [SDET] -> [SDE]: BLOCKING - Found by `TC-P13S35-E2E-02` during implementation: at 1366×768, a long name, captured pieces, Check and the clock overflow the player panel. Black's captures wrap into a column five pieces high, the panel grows to 102 px, the page outgrows the window by 22 px, and the clock is pushed out of the panel. **Fixed** (DEV-1347): the panel is a two-column grid; the name is shown first, then the pieces wrap onto at most two rows, and only then does a long name shorten.
- [SDE] -> [SDET]: NON-BLOCKING - The first screenshot runs sometimes caught the New Game dialog's body scrolled by 25 to 49 px when a mode was clicked while the dialog was still sliding in. **Fixed** in the test: it waits for opening animations to finish, clicks by position and checks that the dialog body is at its top.
- [SEC] -> [DO]: BLOCKING - Independent review of the PR: every label added to a pull request starts `visual-baselines.yml`, and all those runs shared one concurrency group with `cancel-in-progress: true`, which GitHub applies before the jobs' `if`. Adding any other label while reference images were being taken would cancel that run, and nothing would be committed. **Fixed**: only dispatch runs and runs for the `update-visual-baselines` label share a group, one per branch; any other label's run gets a group of its own. The rest of the review (app code, tests, `ci.yml`, config) found no issues.
- [SDET] -> [SM]: NON-BLOCKING - No current test measures layout; the existing visual suite checks visibility and horizontal overflow only. Layout guards (layer A) would have caught the three blocking defects; screenshot tests (layer B) need protected-file changes.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** CI with the reference images, then the owner's review
- **Sprint Status:** **IN REVIEW** (fixes, layout guards, screenshot tests and reference images done; CI and merge pending)
