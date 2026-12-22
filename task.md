# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 13 · Sprint 40: Release v1.4.0**  
Branch: `claude/p13-s40-release-v1.4.0`. Plan: `planning/sprints/P13-S40-release-v1.4.0.md` (merged in #117 as `a5382f1`). The owner said to build it on 2026-12-20 ("Yes, build it"). Owner decisions: the plan's recommendations. Sprints 37 to 39 merged as #114, #115 and #116; their logs are in their PR records.

---

## Sprint Tasks Breakdown

- [x] **DO-1363**: [DevOps Engineer] `1.4.0` in the four manifests, the header and the About dialog (version fields only).
- [x] **PO-1364**: [Product Owner] `CHANGELOG.md` `[1.4.0]`, v1.4.0 release notes, `README.md`, written from the PR records of Sprints 37 to 39.
- [x] **SDET-1365**: [SDET Architect] TC-P13S40-01 to -03 (`releaseV140.test.ts`); version tests and the launch smoke test expect 1.4.0.
- [x] **SM-1366**: [Scrum Master] Sprints 37 to 39 closed out in their PR records.
- [ ] **SM-1367**: [Scrum Master] Kira's review on #69 and own review rounds.
- [ ] **DO-1368**: [DevOps Engineer] CI green on the final head; merge.
- [ ] **PO-1369**: [Product Owner] CHK-40-01 on Windows by the owner, then the tag `v1.4.0` on the tested SHA (the owner's).

---

## Sprint Review Comments & Refinement Loop

**Own review round 1 (Claude, 2026-12-20)**

- [PO] -> [PO]: NON-BLOCKING - The plan called 116 to 141 MB the engine's own memory; it was measured for the whole Node.js process running the engine, as were Stockfish 10's 94 to 102 MB. **Fixed** in the notes ("a process running it"); recorded in the PR record.
- [SDET] -> [SDET]: NONE - The launch smoke test (TC-E2E-04) and two `Cargo.toml` regex checks also named 1.3.0; all updated.

**CHK-40-01 run here (Claude, 2026-12-20, at the owner's request, on `3667b03`)**

- [CDA] -> [SDE]: BLOCKING - A level set only in v1.3.0's Settings › Engine (saved as `engineDifficulty`, which v1.3.0 never read) did not carry over: v1.4.0 seeded its default from New Game's level only, so it showed Level 3. **Fixed** in a follow-up PR: with no New Game level stored, the Settings level seeds the default. TC-P13S40-04 fails without the fix; TC-P13S40-E2E-01 checks the upgrade in Chromium.
- [SDE] -> [SDE]: BLOCKING - TC-P13S39-E2E-02 measured the 500-game library at 101 to 109 ms in CI on `d250d60` (64 to 85 ms on earlier heads with the same library code), too close to the plan's 100 ms. **Fixed**: 25 rows on opening, 100 more per Show more.
- [SDET] -> [PO]: NOTE - The installed Windows app is still unchecked: CI compiles the installers, but no one has run them.

---

## Persona Handoff Status

- **Current Persona:** Scrum Master
- **Handoff Target:** Kira's review on #69, then merge; then CHK-40-01 and the tag by the owner
- **Sprint Status:** **IN REVIEW**

---

## Planning: Phase 14, ChessForge on Android Phones (2026-12-22)

Branch: `claude/p14-mobile-plan`. Documents only, asked for by the owner on 2026-12-22 (Claim 42 on #69). The owner said yes on 2026-12-22 to Sprints 1 to 6, each with an independent review before it merges (Claim 43).

- [x] **SDET-1401**: [SDET Architect] Measure today's app at four phone sizes in CI (runs 50968292474 and 50970111106; the temporary test is removed).
- [x] **SDE-1402**: [Dev Architect] Compare Capacitor, Tauri mobile, a web app and a native rewrite against current documentation.
- [x] **SM-1403**: [Scrum Master] Phase plan, first sprint plan and its test catalog; phase index.
- [x] **SM-1404**: [Scrum Master] Independent review by a separate Claude reviewer that did not write the plan: 5 blocking, 17 non-blocking and 6 suggestions, all answered in the plan.
- [x] **PO-1405**: [Product Owner] The owner's yes.
- [x] **PO-1406**: [Product Owner] Decisions 1 and 2: GitHub Releases first, GPL-3.0 (2026-12-22).

---

## Phase 14 · Sprint 01: Android Shell and Real Phone Check

Branch: `claude/p14-s01-android-shell`. Plan: `planning/sprints/P14-S01-android-shell-and-phone-check.md`. PR record: `docs/pull_requests/pr_P14_S01_android_shell.md`.

- [x] **DO-1411**: [DevOps Engineer] Capacitor 9 project, one version from `package.json`, public test key, `android.yml`.
- [x] **SDE-1412**: [Senior SDE] `src/platform/`, the wrapping header, the test app's measuring page, the page for an old WebView.
- [x] **SEC-1413**: [Security Officer] No permission, no backup, `docs/security-model.md` §12.
- [x] **SDET-1414**: [SDET Architect] TC-P14S01-01 to -08, E2E-01 and -02, APK checks and the emulator smoke test.
- [x] **SM-1415**: [Scrum Master] ADR-006, `AGENTS.md` and the other rule changes the plan names; packaging guide.
- [x] **SM-1416**: [Scrum Master] Independent review; fixes; CI green; merged as #121.
- [x] **PO-1417**: [Product Owner] CHK-P14-01 on the owner's phone: go, 106,786 positions a second (2026-12-22).

---

## Phase 14 · Sprint 02: Phone Play Screen

Branch: `claude/p14-s02-phone-play-screen`. Plan: `planning/sprints/P14-S02-phone-play-screen.md`. PR record: `docs/pull_requests/pr_P14_S02_phone_play_screen.md`.

- [x] **SDE-1421**: [Senior SDE] `usePhoneLayout`, first screen, move strip, bottom bar, More menu.
- [x] **SDET-1422**: [SDET Architect] TC-P14S02-01 to -06, E2E-01 to -08, phone reference screenshots.
- [x] **SM-1423**: [Scrum Master] Independent review; fixes; CI green; merged as #122.
- [ ] **PO-1424**: [Product Owner] CHK-P14-02 on the owner's phone (does not hold the merge).

---

## Phase 14 · Sprint 03: Dialogs and Touch

Branch: `claude/p14-s03-dialogs-and-touch`. Plan: `planning/sprints/P14-S03-dialogs-and-touch.md`. PR record: `docs/pull_requests/pr_P14_S03_dialogs_and_touch.md`.

- [x] **SDE-1431**: [Senior SDE] Dialogs that fill the screen, 48 px controls, library cards, long press for marks and arrows.
- [x] **SDET-1432**: [SDET Architect] TC-P14S03-01 to -04, E2E-01 to -08, dialog reference screenshots.
- [x] **SM-1433**: [Scrum Master] Independent review; fixes; CI green; merged as #123.
- [ ] **PO-1434**: [Product Owner] CHK-P14-03 on the owner's phone (does not hold the merge).

---

## Phase 14 · Sprint 04: Behaving Like an Android App

Branch: `claude/p14-s04-android-behaviour`. Plan: `planning/sprints/P14-S04-behaving-like-an-android-app.md`. PR record: `docs/pull_requests/pr_P14_S04_behaving_like_an_android_app.md`.

- [x] **SDE-1441**: [Senior SDE] Back, leaving and returning, saves in files, share sheet, clipboard, screen on.
- [x] **SEC-1442**: [Security Officer] Plugins and FileProvider listed in `docs/security-model.md` §12.
- [x] **SDET-1443**: [SDET Architect] TC-P14S04-01 to -11 and the emulator tests AND-01 to -04.
- [x] **SM-1444**: [Scrum Master] Independent review; fixes; CI green; merged as #124.
- [ ] **PO-1445**: [Product Owner] CHK-P14-04 on the owner's phone (does not hold the merge).

---

## Phase 14 · Sprint 05: Mobile Quality Gate

Branch: `claude/p14-s05-mobile-quality`. Plan: `planning/sprints/P14-S05-mobile-quality-gate.md`. PR record: `docs/pull_requests/pr_P14_S05_mobile_quality_gate.md`.

- [x] **SDE-1451**: [Senior SDE] Split-screen layout, large text, spoken moves, a phone's words, WebView 109 as the oldest.
- [x] **SDE-1452**: [Senior SDE] The long test and its battery plugin, in the test app only.
- [x] **SDET-1453**: [SDET Architect] TC-P14S05-01 to -05, E2E-01 to -08, the `phone` project, the emulator tests AND-01 to -05.
- [x] **SM-1454**: [Scrum Master] Independent review; fixes; CI green; merged as #125.
- [ ] **PO-1455**: [Product Owner] CHK-P14-05, the long test on the owner's phone (does not hold the merge).

---

## Phase 14 · Sprint 06: Release v1.5.0

Branch: `claude/p14-s06-release-v1.5.0`. Plan: `planning/sprints/P14-S06-release-v1.5.0.md`. PR record: `docs/pull_requests/pr_P14_S06_release_v1.5.0.md`.

- [x] **DO-1461**: [DevOps Engineer] `release.yml` builds, signs, checks and publishes the APK; `create_release_key.ps1`.
- [x] **SDE-1462**: [Senior SDE] Version 1.5.0; GPL-3.0; both licences and the notices in About.
- [x] **SDET-1463**: [SDET Architect] TC-P14S06-01 to -09, E2E-01, and the key and dry-run checks.
- [x] **SM-1464**: [Scrum Master] Changelog, release notes, README, signing and release steps.
- [ ] **SM-1465**: [Scrum Master] Independent review; fixes; CI green; merge.
- [ ] **PO-1466**: [Product Owner] The signing key with two copies, the two secrets, the fingerprint.
- [ ] **PO-1467**: [Product Owner] CHK-P14-01 to -05, a dry run on `main`, then the tag `v1.5.0`.
