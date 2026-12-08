# Phase 12 · Sprint 04: Move History Replay Scrubbing & Toast Feedback

## Sprint Objective

Enable interactive move-by-move board replay scrubbing in `MoveHistoryPanel` and add a lightweight, accessible toast notification system for instant action feedback.

## Dependencies

Phase 12 · Sprint 03 complete.

## Scope

### Granular implementation tasks

1. Add a pure helper (`derivePositionAtPly(moveHistory, initialFen, plyIndex)`) in `src/features/game/moveHistoryUtils.ts` that reconstructs a read-only `BoardPosition` + `lastMove` highlight for any historical ply without mutating `GameSessionController`.
2. Wire `activePlyIndex` and `onSelectMove` in `src/App.tsx` and add transport buttons (`|<` Start, `<` Previous, `>` Next, `>|` Live) plus `ArrowLeft` / `ArrowRight` / `Home` / `End` scrubbing inside `MoveHistoryPanel.tsx`.
3. Display a clear `"Reviewing ply N — Jump to Live"` indicator banner when inspecting history (`isReviewingHistory === true`), and enforce read-only board guardrails while reviewing past moves (or auto-jump to live on new engine move with clear notice).
4. Create a reusable, accessible `ToastProvider` / `ToastContainer` (`src/components/Toast.tsx` & `Toast.css`) with `role="status"` / `aria-live="polite"`, auto-dismiss timer, manual close button, and reduced-motion support.
5. Trigger crisp toast confirmations for `Copy FEN`, `Copy PGN`, `PGN Exported`, `Position Loaded`, and `Board Flipped`.

## Expected Files / Areas

- `src/features/game/moveHistoryUtils.ts`
- `src/features/game/MoveHistoryPanel.tsx` & `MoveHistoryPanel.css`
- `src/App.tsx`
- `src/components/Toast.tsx` & `Toast.css` (new)
- `src/features/game/FenModal.tsx` & `PgnExportModal.tsx`

## Testing & Verification

- Unit tests for `derivePositionAtPly` (start position `ply = -1`, mid-game captures/castling/en passant/promotions, custom initial FEN).
- RTL tests for `MoveHistoryPanel` transport buttons, clicking any SAN cell, keyboard scrubbing, and read-only board guard during review.
- RTL tests using `vi.useFakeTimers()` (no real-time sleeps) verifying toast appearance, dismissal, and accessible live-region announcements.

## Acceptance Criteria

- [ ] Clicking any move in `MoveHistoryPanel` or using `|< < > >|` updates the board preview to that exact historical ply.
- [ ] Board prevents accidental illegal edits while reviewing historical plies and offers a one-click `Jump to Live` return.
- [ ] Toast notifications announce `FEN copied`, `PGN exported`, and similar actions non-intrusively without layout shift.

## Risks / Guardrails

Desynchronization between historical preview and live `GameSessionController` state when an engine response arrives or a new game starts; reset `reviewPlyIndex` to live (`null`) deterministically on new moves, undo, import, or reset. Zero `setTimeout` sleeps in tests (`vi.useFakeTimers()` only).

## Antigravity Execution Prompt

```text
You are the implementation agent for ChessForge, Phase 12, Sprint 04: Move History Replay Scrubbing & Toast Feedback.

OBJECTIVE:
Wire interactive historical ply scrubbing in MoveHistoryPanel with transport controls and add an accessible Toast notification system.

BEFORE CODING:
1. Inspect src/features/game/MoveHistoryPanel.tsx, moveHistoryUtils.ts, GameSessionController.ts, and src/App.tsx.
2. Read AGENTS.md and planning/phases/12-phase-ui-studio-refresh.md.
3. Produce a concise implementation plan artifact.
4. Identify exact files/modules that will change.
5. Never mutate GameSessionController state during history preview.

IMPLEMENT:
1. Add pure ply snapshot reconstruction in moveHistoryUtils.ts supporting standard and custom-FEN games.
2. Wire activePlyIndex, onSelectMove, and |< < > >| transport controls in MoveHistoryPanel.tsx and App.tsx with a "Return to Live" banner.
3. Build Toast.tsx / Toast.css and trigger feedback on FEN copy, PGN export/import, and quick actions.

TEST:
Run MoveHistoryPanel unit/RTL tests, Toast fake-timer tests, typecheck, and lint.

ACCEPTANCE:
- [ ] Users can scrub forward/backward through any move in the game.
- [ ] Live game state remains authoritative and protected during historical review.
- [ ] Toasts are accessible, non-blocking, and tested with fake timers.

GUARDRAILS:
Do not use real-time sleeps in tests. Keep chess position reconstruction routed through the domain ChessGame adapter.
```

## Sprint Definition of Done

- [ ] Scope implemented without unrelated changes.
- [ ] Tests added or updated for changed behavior.
- [ ] Typecheck passes.
- [ ] Lint passes.
- [ ] Relevant tests pass.
- [ ] Build passes when applicable.
- [ ] Acceptance criteria verified.
- [ ] Git diff reviewed.
- [ ] Documentation updated when behavior or architecture changed.
- [ ] Sprint can be handed to the next sprint without hidden manual steps.
