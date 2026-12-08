# Phase 12: UI Studio Refresh & Interactive Polish

**Target Version:** `v1.1.0`  
**Prerequisites:** Phase 11 (`v1.0.0` release baseline) complete.

## Objective

Transform ChessForge's v1 functional interface into a cohesive, tactile, desktop-native chess studio that fits cleanly inside the default `1200×800` Windows viewport without sacrificing accessibility, strict layer decoupling, or the `< 150 MB` local-first performance budget.

## Outcome

ChessForge presents a zero-scroll studio workspace with unified SVG iconography, selectable app-wide light/dark surface themes, smooth pointer drag-and-drop, interactive move-history replay, right-click tactical annotations, and an optional local Stockfish evaluation bar.

## Scope

- Zero-scroll `1200×800` studio layout and right-rail command dock
- Relocation of `.hero-card` metrics/stack info into an **About ChessForge** modal
- Unified inline SVG icon system replacing Unicode emojis and inline header styles
- App-wide Surface Themes (`midnight-slate`, `walnut-study`, `obsidian-dark`, `daylight-paper`) backed by centralized design tokens
- Pointer drag-and-drop piece movement, arrival slide transitions, framed coordinate bezel, and square-anchored promotion picker
- Interactive move-history ply scrubbing (`|<`, `<`, `>`, `>|`) with read-only board preview
- Non-blocking accessible toast notifications
- Right-click board arrows & square highlights (`BL-1108`)
- Optional vertical Stockfish evaluation bar powered by the existing local WebWorker bridge
- Multi-resolution visual regression, WCAG contrast, reduced-motion, and `forced-colors` verification

## Architectural & Guardrail Constraints

- **Local-First & Zero Telemetry:** No external font CDNs, image URLs, icon packages requiring network access, or remote telemetry. All SVG icons, themes, and analysis run 100% locally.
- **Unidirectional Dependency Flow:** Presentation UI (`src/features/board`, `src/features/game`, `src/theme`) must not leak chess rule logic out of `src/domain/chess`. Board arrows, hover halos, and drag ghosts remain strictly transient UI state.
- **Single Authoritative State:** Historical ply scrubbing displays a read-only board snapshot derived from `moveHistory` without mutating `GameSessionController` state.
- **Backward-Compatible Persistence:** Any new `PersistedSettingsSchema` fields (`uiTheme`, `coordinateStyle`, `showEvalBar`, etc.) must define Zod defaults and preserve existing `v1.0.0` saved settings and active games seamlessly.
- **Accessibility Non-Regression:** Full keyboard navigation, visible focus rings, screen-reader live announcements, `prefers-reduced-motion`, and Windows High Contrast (`forced-colors: active`) must remain intact across every enhancement.

## Visual & Interaction Principles

1. **Board First:** The 64-square board and player clocks dominate the viewport (`min(68vh, 560px)` target sizing in `1200×800`).
2. **Grouped Hierarchy:** Replace flat wrapping button strips with clear primary gameplay actions, secondary session utilities, and uncluttered notation controls.
3. **Token Discipline:** Every surface, border, elevation, and semantic status color must flow through CSS custom properties in `src/theme/tokens.css` rather than hardcoded component hex/rgba values.
4. **Motion with Purpose:** Transitions communicate spatial origin/destination and feedback, never block authoritative input, and collapse cleanly under `reducedMotion`.

## Testing & Verification Strategy

- **Unit & Schema Tests (Vitest):** Zod settings schema backward compatibility, board coordinate/arrow geometry helpers, ply snapshot derivation, and theme contrast invariants (`themeContrastInvariants.test.ts`).
- **Component & Gesture Tests (RTL):** Pointer drag-and-drop, keyboard + click fallback parity, move-history transport scrubbing, toast auto-dismissal/announcements, and right-click arrow creation/clearing.
- **Desktop E2E & Visual Gates (Playwright):** Viewport fit checks at `1200×800`, `1440×900`, and `800×600`; theme switching across light/dark palettes; reduced-motion and high-contrast checks.

## Acceptance Criteria

- Default `1200×800` desktop window renders header, clocks, player panels, full board, primary controls, and move history with zero vertical page overflow.
- `.hero-card` no longer occupies the gameplay sidebar; app metadata is cleanly accessible via **About ChessForge**.
- All UI icons use consistent inline SVGs; zero emoji placeholders remain in primary chrome.
- At least 4 app-wide UI themes (including 1 high-contrast light theme) style all panels, modals, clocks, and controls consistently and pass WCAG contrast checks.
- Users can move pieces via click, keyboard, or smooth pointer drag-and-drop, scrub through any historical ply, draw right-click analysis arrows, and toggle the local evaluation bar.
- `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run test:e2e`, and `npm run build` pass with 0 errors and 0 skipped tests.

## Exit Criteria

ChessForge delivers a cohesive, studio-grade Windows desktop UI ready for `v1.1.0` feature integration and release packaging.

## Sprint Decomposition

1. **P12-S01:** Studio Layout, Command Rail & Hero Card Retirement
2. **P12-S02:** Unified SVG Iconography & App Surface Themes
3. **P12-S03:** Tactile Board Interaction, Drag-and-Drop & Piece Transitions
4. **P12-S04:** Move History Replay Scrubbing & Toast Feedback
5. **P12-S05:** Board Tactical Arrows, Square Highlights & Live Evaluation Bar
6. **P12-S06:** Visual Regression Suite, Accessibility Audit & UI Acceptance Gate
