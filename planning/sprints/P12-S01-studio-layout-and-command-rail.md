# Phase 12 · Sprint 01: Studio Layout, Command Rail & Hero Card Retirement

## Sprint Objective

Re-architect the main ChessForge workspace into a zero-scroll `1200×800` desktop studio layout by relocating `.hero-card` into an About modal and organizing controls into a structured right-rail command dock.

## Dependencies

Phase 11 (`v1.0.0` release baseline) complete.

## Scope

### Granular implementation tasks

1. Extract the `.hero-card` system metrics and architecture badges from `src/App.tsx` into a dedicated `AboutModal` component accessible from `Header`.
2. Rebalance `.main-content`, `.board-section`, and `.sidebar-section` in `src/App.css` so Top `PlayerPanel`, `Board` (`min(68vh, 560px)`), Bottom `PlayerPanel`, and right-rail panels fit inside `1200×800` with zero vertical overflow.
3. Replace the 11-button wrapping `.board-controls` strip below the board with a structured `GameActionDock` in `.sidebar-section`:
   - Primary row: `New Game`, `Undo`, `Offer Draw`, `Resign`
   - Secondary utility row / overflow menu: `Flip Board`, `Restart`, `Export PGN`, `Import PGN`, `FEN`, `Motion` toggle
4. Streamline `.board-status-bar` so check/result banners remain prominent without duplicating turn/move noise already visible in `PlayerPanel` and `MoveHistoryPanel`.
5. Preserve existing `data-testid` attributes for moved controls and update layout/app unit and E2E selectors cleanly.

## Expected Files / Areas

- `src/App.tsx`
- `src/App.css`
- `src/components/Header.tsx`
- `src/components/AboutModal.tsx` (new)
- `src/features/game/GameActionDock.tsx` & `GameActionDock.css` (new)
- `src/App.test.tsx` and affected Playwright E2E specs

## Testing & Verification

- Unit/RTL tests for `AboutModal` open/close/focus-trap and `GameActionDock` button states (`disabled` on game over, active/inactive states).
- Playwright viewport check confirming zero vertical page scroll at `1200×800` and clean responsive stacking below `1024px`.

## Acceptance Criteria

- [ ] `.hero-card` is no longer rendered in the main gameplay sidebar; app version and architecture metrics open via `AboutModal`.
- [ ] At `1200×800`, header, both player panels, full board, command dock, and move history fit without vertical page scroll.
- [ ] All existing game actions (`New Game`, `Undo`, `Flip`, `Restart`, `Resign`, `Offer Draw`, `PGN Import/Export`, `FEN`, `Motion`) remain keyboard-accessible and preserve functional behavior.

## Risks / Guardrails

Breaking existing E2E or RTL selectors when moving controls out of `.board-controls`; preserve `data-testid` hooks where feasible and update tests explicitly without weakening assertions.

## Antigravity Execution Prompt

```text
You are the implementation agent for ChessForge, Phase 12, Sprint 01: Studio Layout, Command Rail & Hero Card Retirement.

OBJECTIVE:
Re-architect the main ChessForge workspace into a zero-scroll 1200x800 desktop studio layout by relocating .hero-card into an AboutModal and grouping board controls into a right-rail GameActionDock.

BEFORE CODING:
1. Inspect src/App.tsx, src/App.css, src/components/Header.tsx, src/App.test.tsx, and Playwright E2E layout tests.
2. Read AGENTS.md and planning/phases/12-phase-ui-studio-refresh.md.
3. Produce a concise implementation plan artifact.
4. Identify exact files/modules that will change.
5. Do not modify chess domain rules or persistence schemas.

IMPLEMENT:
1. Create src/components/AboutModal.tsx containing the app version, local-first guardrails, and stack metadata previously in .hero-card, wired to Header.
2. Create GameActionDock in src/features/game/ grouping primary gameplay controls and secondary PGN/FEN/board utilities cleanly above MoveHistoryPanel.
3. Tune src/App.css grid/flex sizing so 1200x800 desktop viewports have zero vertical overflow while keeping responsive collapse below 1024px.
4. Streamline .board-status-bar to avoid redundant status noise while preserving check/checkmate/draw/resignation visibility.

TEST:
Run npm run typecheck, npm run lint, npm test, and Playwright layout checks at 1200x800 and 800x600.

ACCEPTANCE:
- [ ] .hero-card removed from gameplay sidebar and accessible via AboutModal.
- [ ] 1200x800 viewport fits without vertical page scrolling.
- [ ] All game controls and test IDs remain verified and green.

GUARDRAILS:
Do not skip or weaken existing tests. Maintain WCAG keyboard focus traps on AboutModal.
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
