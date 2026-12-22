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
- [ ] **PO-1406**: [Product Owner] Decisions 1 (where it is released) and 2 (licence), before Sprint 6.
