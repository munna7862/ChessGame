# Pull Request: Phase 12 · Sprint 04 — Move History Replay Scrubbing & Toast Feedback

**Branch:** `claude/p12-s04-move-review-scrubbing-and-toasts` → `main`  
**Phase / Sprint:** Phase 12 · Sprint 04 (`P12-S04`)  
**Catalog Reference:** [test_cases_catalog_P12_S04.md](../testing/test_cases_catalog_P12_S04.md)  
**Coordination:** claimed in #69

---

## Summary

Before: the move list was display-only. Clicking a move did nothing, there was no way to step back through a game, and actions like Copy FEN only changed their own button label.

After: any move in the list (or the new `|< < > >|` controls, or Left/Right/Home/End inside the list) previews that exact position on the board. The board is read-only while reviewing, the status bar shows "Reviewing ply N of M" with a one-click **Jump to Live**, and a small accessible toast confirms Copy FEN, Copy PGN, PGN exported, FEN saved, Position loaded, PGN imported and Board flipped.

How:

1. **Pure ply snapshots** — `derivePositionAtPly(moveHistory, initialFen, plyIndex)` in `src/features/game/moveHistoryUtils.ts` rebuilds a read-only `Position`, last-move highlight and check square from `Move.afterFen` through `createChessAdapter`. No chess rules in the UI and no calls into `GameSessionController`.
2. **Review state in `App.tsx`** — keyed to `session id | move count | latest afterFen`, so any new move, undo, import, FEN load or reset drops back to live deterministically. If a new move lands during review (engine reply), the user gets an announcement and an info toast.
3. **`MoveHistoryPanel` transport** — toolbar, keyboard scrubbing, `aria-current="step"` on the reviewed move.
4. **Toasts** — `ToastProvider` / `ToastContainer` (`src/components/Toast.tsx`, `toastContext.ts`): always-mounted `role="status"` `aria-live="polite"` region, fixed position (no layout shift), auto-dismiss, close button, max 3 visible, reduced-motion support. `useToast()` is a no-op outside a provider so modals stay testable alone.

No dependency, tooling, Tauri, persistence-schema or workflow changes.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS (0 errors, 0 warnings)
- `npm run typecheck`: PASS
- `npm test`: PASS — 132 files / 1,070 tests (was 128 / 1,046), 0 skips
- `npm run build`: PASS
- `npm run test:e2e`: not run locally (Playwright browser download is blocked in this environment); the new spec `tests/e2e/move-review-and-toasts.spec.ts` runs in the CI `E2E Smoke Tests` job.

Known pre-existing failure: the `Windows Desktop Tauri Compilation` job fails on `main` since before this PR (`tauri` crate 2.13 vs `@tauri-apps/api` 2.11 version mismatch at the packaging step). Tracked for Kira's packaging review in #69; untouched here.

---

## Definition of Done

- [x] Scope implemented without unrelated changes
- [x] Unit, RTL (fake timers) and E2E tests added
- [x] Typecheck, lint, format, unit tests and build pass locally
- [x] Live game state stays authoritative during review
- [x] Docs: test catalog, this PR record, `task.md`
