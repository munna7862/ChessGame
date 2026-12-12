# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 12 · Sprint 05 (Part A): Board Tactical Arrows & Square Highlights**  
Branch: `claude/p12-s05a-board-annotations` (claimed in coordination issue #69). Part B (evaluation bar) follows in its own PR.

---

## Sprint Tasks Breakdown

- [x] **SM-1205**: [Scrum Master] Sync `main` (`cb4b46d`, after #70), claim P12-S05 part A in #69, branch `claude/p12-s05a-board-annotations`.
- [x] **CDA-1205**: [Chess Domain Architect] Confirm annotations are UI-only and never reach the domain, persistence or engine layers.
- [x] **SDET-1209**: [SDET Architect] Author `docs/testing/test_cases_catalog_P12_S05A.md` (`TC-P12S05A-01` to `-12`, `E2E-01` to `-02`).
- [x] **DEV-1208**: [Dev Architect / Senior SDE] Implement `annotations.ts`, `useBoardAnnotations`, `BoardAnnotationOverlay` and right-button gesture handling in `Board.tsx` (`BL-1108`).
- [x] **SEC-1205**: [Security Officer] No IPC, capability, CSP or persistence changes.
- [x] **SDET-1210**: [SDET Architect] Local gates: format, lint, typecheck, `npm test`, build. E2E runs in CI (browser download blocked locally).
- [x] **PO-1205**: [Product Owner] Acceptance: right-click highlights, right-drag arrows, modifier colours, clear on left-click/Escape, orientation-aware.
- [x] **DO-1205**: [DevOps Engineer] PR record `docs/pull_requests/pr_P12_S05A_board_annotations.md`, push, open PR.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** CI + merge (`P12-S05` part A), then part B (`BL-1109`–`BL-1111`, evaluation bar)
- **Sprint Status:** **READY FOR PR**

---

## Sprint Review Comments & Refinement Loop

- `[CHESS_DOMAIN_ARCHITECT] -> [SDET_ARCHITECT]`: Annotation state is keyed to the position FEN, so moves, undo and history review clear it without effects. Status: **APPROVED**.
- `[DEV_ARCHITECT] -> [SDET_ARCHITECT]`: jsdom lacks `PointerEvent`; RTL tests use a test-local polyfill so `button` and modifier keys survive. Status: **APPROVED**.
- `[SDET_ARCHITECT] -> [PRODUCT_OWNER]`: All local gates green; no skips, no real-time sleeps. Status: **APPROVED**.
- `[PRODUCT_OWNER] -> [DEVOPS_ENGINEER]`: Overlay is pointer-transparent and `aria-hidden`; left-click play is unchanged. Status: **APPROVED**.
