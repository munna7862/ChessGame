# Phase 12 · Sprint 03: Tactile Board Interaction, Drag-and-Drop & Piece Transitions

## Sprint Objective

Upgrade the chessboard interaction model with smooth pointer drag-and-drop, directional piece arrival transitions, an optional framed coordinate bezel, and a square-anchored pawn promotion picker.

## Dependencies

Phase 12 · Sprint 02 complete.

## Scope

### Granular implementation tasks

1. Implement pointer-event drag-and-drop (`onPointerDown`, `onPointerMove`, `onPointerUp`, `onPointerCancel`) in `Board.tsx`, `Square.tsx`, and `useBoardInteraction.ts`:
   - Dragging a legal piece renders a smooth cursor-following piece ghost, dims the origin square piece, and highlights the hovered destination square.
   - Dropping on a legal target executes the move; dropping off-board or on an illegal square snaps back cleanly while preserving click-to-move and keyboard navigation parity.
2. Add directional origin-to-destination CSS transform slide transition for click/keyboard/engine moves (`lastMove.from` -> `lastMove.to` delta), disabled automatically when `reducedMotion` is active.
3. Add a framed outer coordinate bezel option (`coordinateStyle: "inside" | "framed"`, persisted in `PersistedSettingsSchema` with default `"inside"`) and subtle inner board bevel/frame depth in `Board.css`.
4. Anchor `PromotionDialog.tsx` to the promotion square's file column (expanding inward from rank 8 or rank 1 depending on orientation) with keyboard arrow/Escape support preserved.

## Expected Files / Areas

- `src/features/board/Board.tsx` & `Board.css`
- `src/features/board/Square.tsx`
- `src/features/board/Piece.tsx` & `Piece.css`
- `src/features/board/PromotionDialog.tsx` & `PromotionDialog.css`
- `src/features/board/useBoardInteraction.ts` & `types.ts`
- `src/domain/persistence/schema.ts` & `GameplaySettingsSection.tsx`

## Testing & Verification

- RTL gesture tests simulating pointer drag-and-drop (valid drop, capture drop, illegal snap-back, disabled engine-turn guard, promotion trigger).
- Verify click-to-move and Arrow-key + Enter keyboard flow remain 100% intact.
- Verify `reducedMotion` disables slide transitions and drag scale animations.

## Acceptance Criteria

- [ ] Pieces can be moved via smooth pointer drag-and-drop in addition to click-to-move and keyboard controls.
- [ ] Click/engine moves animate smoothly from origin square to destination square unless `reducedMotion` is enabled.
- [ ] Framed coordinate bezel option renders crisp rank/file labels outside the 64 squares without altering board aspect ratio (`1 / 1`).
- [ ] `PromotionDialog` aligns visually with the promotion square's file and supports full keyboard selection.

## Risks / Guardrails

Pointer capture conflicts with click handlers or text selection; ensure clean threshold detection (`> 4px` drag distance) so normal clicks never trigger accidental drag-cancel states, and never delay authoritative domain moves on animation completion.

## Antigravity Execution Prompt

```text
You are the implementation agent for ChessForge, Phase 12, Sprint 03: Tactile Board Interaction, Drag-and-Drop & Piece Transitions.

OBJECTIVE:
Add pointer-based drag-and-drop, directional piece slide transitions, an optional framed coordinate bezel, and a square-anchored promotion picker to the chessboard.

BEFORE CODING:
1. Inspect Board.tsx, Board.css, Square.tsx, Piece.tsx, PromotionDialog.tsx, and useBoardInteraction.ts.
2. Read AGENTS.md and planning/phases/12-phase-ui-studio-refresh.md.
3. Produce a concise implementation plan artifact.
4. Identify exact files/modules that will change.
5. Keep chess rule validation strictly inside src/domain/chess.

IMPLEMENT:
1. Add pointer drag-and-drop with floating drag ghost and legal drop-square highlight while keeping click-to-move and keyboard navigation intact.
2. Compute from->to coordinate delta for smooth arrival transitions on non-drag moves, respecting reducedMotion.
3. Add coordinateStyle ("inside" | "framed") setting and outer bezel styling in Board.css.
4. Anchor PromotionDialog to the promotion square file/rank.

TEST:
Run Board/Square/PromotionDialog RTL suites, E2E move tests, typecheck, and lint.

ACCEPTANCE:
- [ ] Drag-and-drop, click, and keyboard moves all work reliably.
- [ ] Animations honor reducedMotion and never block authoritative state.
- [ ] Framed bezel and anchored promotion picker render cleanly on both orientations.

GUARDRAILS:
Do not break data-testid="board-square-*" selectors or keyboard Arrow navigation.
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
