# Phase 12 · Sprint 05: Board Tactical Arrows, Square Highlights & Live Evaluation Bar

## Sprint Objective

Add right-click tactical board annotations (arrows and square highlights, `BL-1108`) and an optional vertical Stockfish evaluation bar powered by the local WebWorker engine bridge.

## Dependencies

Phase 12 · Sprint 04 complete.

## Scope

### Granular implementation tasks

1. Implement a transient UI annotation overlay (`BoardAnnotationOverlay.tsx`) rendered via crisp SVG over the board grid:
   - Right-click a square to toggle a square highlight ring/tint (`green` default; `Shift` = red, `Alt` = amber, `Ctrl` = cyan).
   - Right-click and drag between two squares to toggle a tapered tactical arrow (`from` -> `to`) with clean arrowheads.
   - Left-click anywhere on the board or pressing `Escape` clears temporary annotations; orientation flip rotates arrow/highlight coordinates automatically.
2. Create an `EvaluationBar.tsx` & `EvaluationBar.css` component alongside the board:
   - Displays smooth vertical White/Black advantage fill (`0%`–`100%` sigmoid scaling of centipawns, clamping `Mate in N` cleanly) and numeric label (`+1.4`, `-0.8`, `M3`).
   - Automatically flips orientation with the board and switches to high-contrast/reduced-motion friendly transitions.
3. Wire an optional, throttled local Stockfish evaluation hook (`usePositionEvaluation.ts`) reusing `EngineServiceImpl` when `settings.showEvalBar` is enabled (default `false` or toggleable in Settings & Dock, paused when engine opponent is actively searching to respect CPU/memory budgets).
4. Add `showEvalBar` boolean to `PersistedSettingsSchema` (`default: false`) and expose the toggle in `AppearanceSettingsSection` / `GameplaySettingsSection`.

## Expected Files / Areas

- `src/features/board/BoardAnnotationOverlay.tsx` & `.css` (new)
- `src/features/board/Board.tsx` & `useBoardAnnotations.ts` (new)
- `src/features/engine/EvaluationBar.tsx` & `.css` (new)
- `src/features/engine/usePositionEvaluation.ts` (new)
- `src/domain/persistence/schema.ts`
- `src/features/settings/components/AppearanceSettingsSection.tsx`
- `src/App.tsx` & `App.css`

## Testing & Verification

- Unit tests for centipawn-to-percentage clamping, mate score formatting, and arrow/highlight toggle + coordinate geometry.
- RTL tests for right-click highlight/arrow creation, left-click clearing, and `EvaluationBar` orientation flip & accessibility `aria-label`.
- Integration test using `MockEngineWorkerBridge` verifying evaluation request cancellation on rapid ply scrubbing and non-interference with `useEngineOpponent` moves.

## Acceptance Criteria

- [ ] Right-click highlights and right-click-drag arrows render accurately across both board orientations and clear on left-click.
- [ ] Optional vertical Evaluation Bar displays local Stockfish scores (`+cp` / `M#`) smoothly without blocking UI or exceeding CPU/memory budgets.
- [ ] Toggling `showEvalBar` persists cleanly in settings with backward-compatible defaults.

## Risks / Guardrails

Concurrent Stockfish searches between `useEngineOpponent` and `usePositionEvaluation` starving CPU or racing tokens; enforce single-search arbitration / tokenized cancellation so opponent move search always takes priority over background eval bar updates.

## Antigravity Execution Prompt

```text
You are the implementation agent for ChessForge, Phase 12, Sprint 05: Board Tactical Arrows, Square Highlights & Live Evaluation Bar.

OBJECTIVE:
Implement right-click board arrows/square highlights and an optional local Stockfish vertical evaluation bar beside the board.

BEFORE CODING:
1. Inspect Board.tsx, useEngineOpponent.ts, EngineServiceImpl.ts, MockEngineWorkerBridge.ts, and schema.ts.
2. Read AGENTS.md and planning/phases/12-phase-ui-studio-refresh.md.
3. Produce a concise implementation plan artifact.
4. Identify exact files/modules that will change.
5. Strictly preserve single-worker CPU throttling and tokenized cancellation.

IMPLEMENT:
1. Build useBoardAnnotations.ts and SVG BoardAnnotationOverlay.tsx supporting right-click square highlights and drag arrows (orientation-aware, cleared on left-click).
2. Build EvaluationBar.tsx with accessible score readout and smooth sigmoid centipawn/mate fill.
3. Build usePositionEvaluation.ts using existing local EngineServiceImpl with rapid-move debouncing/cancellation and opponent-turn priority.
4. Add showEvalBar setting (default false) to PersistedSettingsSchema and Settings UI.

TEST:
Run annotation geometry tests, RTL gesture tests, MockEngineWorkerBridge integration tests, typecheck, and lint.

ACCEPTANCE:
- [ ] Right-click arrows and highlights work across both orientations.
- [ ] Evaluation bar updates smoothly without interfering with Human vs Engine turns.
- [ ] Zero external network calls and full reduced-motion / high-contrast support.

GUARDRAILS:
Prevent contextmenu popup on board right-clicks when drawing annotations, while preserving normal context behavior outside the board.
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
