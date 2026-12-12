# Task Tracking: ChessForge Sprint Lifecycle

## Active Sprint

**Phase 12 · Sprint 04: Move History Replay Scrubbing & Toast Feedback**  
Branch: `claude/p12-s04-move-review-scrubbing-and-toasts` (claimed in coordination issue #69)

---

## Sprint Tasks Breakdown

- [x] **SM-1204**: [Scrum Master] Sync `main` (`bc9ff6f`, after #68), claim P12-S04 in #69, branch `claude/p12-s04-move-review-scrubbing-and-toasts`.
- [x] **CDA-1204**: [Chess Domain Architect] Confirm historical previews are rebuilt from `Move.afterFen` via `createChessAdapter` and never mutate `GameSessionController`.
- [x] **SDET-1207**: [SDET Architect] Author `docs/testing/test_cases_catalog_P12_S04.md` (`TC-P12S04-01` to `-23`, `E2E-01` to `-03`).
- [x] **DEV-1207**: [Dev Architect / Senior SDE] Implement `derivePositionAtPly`, transport + keyboard scrubbing in `MoveHistoryPanel`, read-only review mode with Jump to Live in `App.tsx`, and `ToastProvider` with action toasts.
- [x] **SEC-1204**: [Security Officer] No IPC, capability, CSP or persistence changes; toast text is static app copy (no untrusted HTML).
- [x] **SDET-1208**: [SDET Architect] Local gates: format, lint, typecheck, `npm test` (132 files / 1,070 tests), build. E2E runs in CI (browser download blocked locally).
- [x] **PO-1204**: [Product Owner] Acceptance: scrubbing to any ply, read-only guard with one-click Jump to Live, non-intrusive accessible toasts.
- [x] **DO-1204**: [DevOps Engineer] PR record `docs/pull_requests/pr_P12_S04_move_review_scrubbing_and_toasts.md`, push, open PR.

---

## Persona Handoff Status

- **Current Persona:** DevOps Engineer
- **Handoff Target:** CI + merge (`P12-S04`)
- **Sprint Status:** **READY FOR PR**

---

## Sprint Review Comments & Refinement Loop

- `[CHESS_DOMAIN_ARCHITECT] -> [SDET_ARCHITECT]`: Review snapshots use the domain adapter only; review state is keyed to the authoritative history so any history change returns to live. Status: **APPROVED**.
- `[DEV_ARCHITECT] -> [SDET_ARCHITECT]`: `react-refresh/only-export-components` warning fixed by moving the toast context and hook into `toastContext.ts`. Status: **APPROVED**.
- `[SDET_ARCHITECT] -> [PRODUCT_OWNER]`: All local gates green; no skips, no real-time sleeps. Status: **APPROVED**.
- `[PRODUCT_OWNER] -> [DEVOPS_ENGINEER]`: Review indicator sits in the existing status bar (no layout shift); toasts are fixed-position. Status: **APPROVED**.
