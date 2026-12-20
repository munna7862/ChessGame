# Phase 13 · Sprint 38: Move Hints

## Sprint Objective

Add a **Hint** button to games: one click shows the engine's best move for the side to move, as an arrow on the board and in a small hint card. When the setting is on, hovering over (or focusing) the hint card shows a short explanation of the move. Hints are counted per game.

## Origin

Asked for by the owner on 2026-12-20: "one hint button, so that, when we click the hint button, it shows the next best move (on hover explanation, we can enable this based on game settings)".

## Dependencies

Sprint 37 (Stockfish 19): hints use the upgraded engine, and every search must say its own strength (Sprint 37, scope 5), so a hint never runs at an Elo opponent's limited strength. The hint code itself works with either engine.

## Order

Planned after Sprint 37 and before Sprint 39. The engine upgrade changes every engine feature, so the hint is built and tuned on the engine that ships. The game library (Sprint 39) records the hints used, which needs this sprint's count. Each plan lists what it needs, so the order can change if the owner prefers.

## Current State (verified on `main` at `549d358`)

- There is no hint in games. Puzzles have one (`PuzzleBar`, `onHint`): it highlights the square of the piece to move (`puzzleHintDrawings`, `App.tsx:885`), through the board's drawing layer (`PgnDrawings`: arrows and highlights).
- The engine's best lines can already be shown with the **Engine lines** setting (`engineLines`, 0 to 5) and the evaluation bar (`showEvalBar`). Both are off by default, and both keep running; a hint is a one-off answer for one position.
- One engine service is shared. The evaluation pauses while the opponent owns the engine (`usePositionEvaluation`, option `paused`), and searches are tokenized and cancelled when the position changes (ADR-003).
- `EngineSearchOptions` has `multiPv`, `depth`, `movetimeMs` and `skillLevel`; results give the best move, score or mate, and the principal variation (`EngineSearchInfo.pv`).
- The action dock's main row holds New Game, Undo, Offer Draw and Resign (`GameActionDock.tsx`, `game-action-dock-primary`) in a four-column grid (`.game-action-dock__primary`); three columns when Offer Draw is hidden (`hideDrawOffer`), one in Computer vs Computer (`hidePlayerActions`). Its labels do not wrap (`white-space: nowrap`).
- Board annotations draw arrows in four colours (`PGN_DRAWING_COLORS`: green, red, amber and cyan, `pgnCommentCommands.ts:12`), and they are saved in the PGN.
- Screen-reader announcements go through `setAnnouncement` to the board's polite live region (`Board.tsx:724`).
- Undo is blocked once the game is over (`handleUndo`, `App.tsx:1362`).
- Settings › Gameplay holds the board toggles (coordinates, legal moves, last move, evaluation bar) in `GameplaySettingsSection`.
- Stockfish gives a move and a score, never reasons. An explanation written by an AI model would need an online service, which the local-first rule forbids (AGENTS.md §1). So explanations come from rules the app can check itself (scope 6).

## Scope

1. **Hint button** in the dock's main row, after Undo, with a new lightbulb icon drawn like the others in `src/components/icons/AppIcons.tsx`, and the shortcut **H** (free today; `useGlobalShortcuts` uses Escape, ?, F1, U, F, Ctrl+Z, Ctrl+N, Ctrl+F, Ctrl+Shift+F, Ctrl+E, Ctrl+I and Ctrl+,). The Shortcuts dialog (`ShortcutsModal.tsx`) lists it. Shown when hints are on (setting) and the game is one of the user's own; disabled with a reason in its tooltip when a hint is not possible (scope 3). The main row's grid gets one more column (five, or four where Offer Draw is hidden); the layout guards check at 800×600 and 1025×700 that no button label in the row is clipped and the dock is no taller than before.
2. **Asking for a hint:** a full-strength search of the live position: `UCI_LimitStrength` off, Skill 20, MultiPV 2, up to 1.0 s and depth 18. While it runs, the button shows a spinner and the evaluation bar's search is paused. The hint is for the position it was asked for: if a move is played, a move is undone or the game ends before the answer, the search is cancelled and nothing is shown. In a timed game the user's clock keeps running while the hint is found (at most about 1 s), as it would while they think.
3. **When a hint is possible:** on the live position, with the game not over, in human vs human (for the side to move) and in human vs computer on the user's turn while the engine is not thinking. Not in Computer vs Computer, puzzles or endgame drills, which have their own help; not while reviewing earlier moves, exploring ("Try a move") or in a side line; and not while the promotion choice is open.
4. **Showing it:** an arrow on the board from and to the move's squares, through the board's drawing layer but in its own style, unlike any of the four annotation colours, and never saved into the PGN; and a hint card above the move list: "Hint: Nf3" with the evaluation after the move, from White's side as the evaluation bar shows it ("White +0.4", or "White mates in 3"). With only one legal move, the card says so ("the only legal move"). The hint stays until a move is played, the move is undone, the button is pressed again, or Escape. In blindfold mode only the card is shown.
5. **Explanation on hover:** with **Explain hints** on, hovering over or focusing the hint card shows a tooltip, and so does hovering over the Hint button while its hint is shown; it is also the card's accessible description, so a screen reader reads it. With the setting off, the card shows the move and evaluation only.
6. **What the explanation says.** A pure function in the domain layer, `explainMove(position, move, lines)`, builds up to three sentences from facts it checks with chess.js and the engine's two lines:
   - what the move does: checkmate; gives check; captures a piece (naming it); promotes; castles;
   - what it changes: moves a piece that was attacked and undefended to a safe square; attacks a piece worth more, or an undefended one;
     "Attacks" means a legal capture exists in the position, never chess.js's `isAttacked`/`attackers`, which count pinned pieces: with a white bishop on e2 pinned by a rook on e8, `isAttacked("b5", "w")` is true while `Bxb5` is illegal (checked with chess.js 1.4.0). "Safe" means no legal enemy capture on that square after the move; "undefended" means no legal recapture by its own side;
   - what the engine sees: a mate from the score, always naming the side ("White mates in 3"); when the side to move is the one being mated, the sentence says so ("Black mates in 4 at best; this move lasts longest"); otherwise the evaluation after the move, and how much better it is than the next-best move when both lines have centipawn scores and the gap is at least 1.0 pawn, and never when either line is a mate score ("clearly the best move: the next best, Bc4, is about 1.3 pawns worse");
   - the expected reply and follow-up: the next two moves of the principal variation in SAN ("Expected: ...e5 2.d4").
     Each fact is checked, never guessed: no sentence about plans or ideas the engine did not show.
7. **Settings** (Settings › Gameplay): **Hints** (on by default) and **Explain hints** (on by default). Stored in `PersistedSettingsSchema` with defaults, so older settings load unchanged.
8. **Counting:** each hint shown adds one to the game's `hintsUsed` for the side it was for (`{ w, b }`, so two people sharing a board each get their own count). It lives in the game session's state, beside the moves, so that the end-of-game library save of Sprint 39 can read it after the active-game save is cleared. It is saved with the active game (optional field, defaults to 0 for each side) and survives a restart. The result dialog shows it when it is not zero: "Hints used: 2" against the computer, "Hints used: White 2, Black 0" between two people. Undo does not reduce it. PGN export does not write it (decision 4).
9. **Accessibility:** the button has a label and shortcut hint; the hint card is announced ("Hint: knight to f3") through `setAnnouncement` and the board's live region; the tooltip opens on focus and closes on Escape.

## Out of Scope

- Explanations from an AI model or any online service.
- Hints in puzzles (they keep their own), drills, Computer vs Computer, or for earlier positions while reviewing.
- A limit on hints per game, or a penalty.
- Showing more than the best move (the Engine lines setting already does that).

## Owner Decisions

1. **Hint shortcut:** **H** (recommended), or none.
2. **Defaults:** Hints on and Explain hints on (recommended), or both off until the user turns them on.
3. **Human vs human:** allow hints for the side to move (recommended), or only against the computer.
4. **Recording hints:** count them per game and per side, and show the count in the result dialog and, later, the game library (recommended); also write a PGN comment such as `{Hint used}` at the move; or not count them.

## Expected Files

- `src/domain/chess/moveExplanation.ts` (new) and its tests with golden FENs
- `src/features/engine/useMoveHint.ts` (new), `src/features/game/HintCard.tsx` and CSS (new), `GameActionDock.tsx` and `GameActionDock.css`, `App.tsx`, the board's drawing layer (hint arrow style), `src/features/board/useGlobalShortcuts.ts`, `src/features/board/ShortcutsModal.tsx`, `src/components/icons/AppIcons.tsx`
- `src/features/settings/components/GameplaySettingsSection.tsx`, settings context, `src/domain/persistence/schema.ts` (settings and `hintsUsed`)
- `src/features/game/GameResultModal.tsx`
- E2E: a hint against the computer with the real engine; layout guards at 800×600 and 1025×700 with the hint card and the five-button row; reference screenshots: every screen that shows the dock changes (most of the 15), plus a new one of the hint card, each checked by eye after the label `update-visual-baselines` takes them
- `docs/testing/test_cases_catalog_P13_S38.md`, `task.md`, PR record

## Acceptance Criteria

- [ ] Pressing Hint (or H) on the user's turn shows, within about 1.5 s, an arrow and a card with the engine's best move for the live position, at full strength, also in a game against an Elo opponent.
- [ ] A hint asked for one position never appears on another: moving, undoing or ending the game cancels it.
- [ ] The opponent's search is never delayed or weakened by a hint, and the evaluation bar resumes after it.
- [ ] Every sentence of an explanation is true for its position: the golden-FEN tests cover each kind of sentence and a position where none applies.
- [ ] Explain hints off: no tooltip. Hints off: no button and no shortcut.
- [ ] `hintsUsed` survives a restart, shows in the result dialog, and a v1.3.0 save loads with 0.
- [ ] Hints are unavailable in Computer vs Computer, puzzles, drills, game over and history review.
- [ ] The page still fits the window at 800×600, 1025×700 and above with the hint card shown, and no dock label is clipped (layout guards).
- [ ] The hint arrow cannot be confused with an annotation arrow and never appears in exported PGN.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, screenshot tests, build, Windows Tauri compilation.
