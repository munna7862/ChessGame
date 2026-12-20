# Pull Request: Phase 13 · Sprint 38 — Move Hints

**Branch:** `claude/p13-s38-move-hints` → `main` (opened on top of Sprint 37's branch, rebased onto `main` once Sprint 37 merges)  
**Phase / Sprint:** Phase 13 · Sprint 38  
**Plan:** [P13-S38-move-hints.md](../../planning/sprints/P13-S38-move-hints.md) (merged in #113)  
**Catalog Reference:** [test_cases_catalog_P13_S38.md](../testing/test_cases_catalog_P13_S38.md)  
**Coordination:** claimed in #69 (Claim 41, Sprints 37 to 39)

---

## Summary

- **Hint button** in the dock's main row, after Undo, with a new lightbulb icon and the shortcut **H** (listed in the Shortcuts dialog). The row has five columns, or four where Offer Draw is hidden. It is shown in the user's own games with **Hints** on; when a hint is not possible, it is disabled and its tooltip says why: the game is over, reviewing an earlier move ("go to the last move"), the promotion choice is open, the game analysis is running, or it is the computer's move. Computer vs Computer, puzzles and drills have no Hint button.
- **Asking:** one full-strength search of the live position (Skill 20, `UCI_LimitStrength` off, MultiPV 2, up to 1 s and depth 18). The button shows a spinner and the evaluation bar and engine lines pause meanwhile. A hint asked for one position is dropped if a move is played or undone, the game ends, or a new game starts before the answer (`useMoveHint`, keyed by game and position).
- **Showing:** a dashed, outlined arrow in its own colour on the board (never one of the four annotation colours, never in the PGN; hidden in blindfold mode), and a **hint card** above the move list: "Hint: Nf3" with the evaluation after the move from White's side ("White +0.3", "White mates in 1") and "the only legal move" when it is. It stays until a move, Undo, the button again, the card's close button or Escape. The live region announces "Hint: knight to f3".
- **Explanation:** with **Explain hints** on, hovering over or focusing the card opens a tooltip (also the card's accessible description, closed by Escape), and the Hint button's tooltip shows the same text while its hint is shown. The sentences come from `explainMove` (domain layer): what the move does (checkmate, check, capture, promotion, castling), what it changes (an attacked, undefended piece moved to a safe square; an attack on a more valuable or undefended piece, judged by legal captures, so pinned pieces never count), and what the engine sees (a mate naming the side, the evaluation and expected reply, a "clearly the best move" gap of at least 1.0 pawn only between two centipawn scores).
- **Settings › Gameplay:** Hints and Explain hints, both on by default (Explain hints is disabled while Hints is off). Older settings load with both on.
- **Counting:** each hint shown adds one to the game's `hintsUsed` for its side. It is saved with the active game (optional field; v1.3.0 saves load with none), survives recovery, is not reduced by Undo, and starts at zero in a new game. The result dialog shows "Hints used: 2" against the computer and "Hints used: White 2, Black 0" between two people, only when above zero. PGN export does not write it.
- `cancelThinking` (Sprint 37's fix) no longer cancels other searches, so a hint is stopped only by its own hook.

**Owner decisions** (the owner asked on 2026-12-20 for Sprints 37 to 39 in order; each takes the plan's recommendation):

1. Shortcut **H**.
2. Hints and Explain hints on by default.
3. Hints in human vs human, for the side to move.
4. Hints counted per game and side, shown in the result dialog and later the game library; no PGN comment.

## Tests

| Case                  | Where                                                                                                  |
| :-------------------- | :----------------------------------------------------------------------------------------------------- |
| TC-P13S38-01 to -03   | `src/domain/chess/__tests__/moveExplanation.test.ts` (golden FENs checked with chess.js)               |
| TC-P13S38-04 to -12   | `src/features/game/__tests__/moveHints.test.tsx` (the app with a mock engine; card, dock, counts)      |
| TC-P13S38-E2E-01, -02 | `tests/e2e/move-hints.spec.ts` (real engine; layout at 800×600, 1025×700, 1200×800 and 1920×1080)      |
| TC-P13S38-VIS         | `tests/e2e/visual/app.visual.ts`: hint card with its tooltip, Settings › Gameplay; dock screens update |

## AI-Assisted & Multi-Agent Verification Checklist

- [x] Clean diff: Sprint 38 scope only.
- [x] No test bypass: no skips, no softened assertions.
- [x] Strict types: no `any`, no `@ts-ignore`.
- [x] Local-first: the explanation is computed in the app; no network.
- [x] Protected files: none changed.

## Automated Verification & Quality Gates (local)

| Gate                 | Command                                                | Result                                                                            |
| :------------------- | :----------------------------------------------------- | :-------------------------------------------------------------------------------- |
| Format               | `npm run format:check`                                 | Pass                                                                              |
| Lint                 | `npm run lint`                                         | Pass, 0 warnings                                                                  |
| Typecheck and build  | `npm run build` (`tsc -b`), `tsc -p tsconfig.e2e.json` | Pass                                                                              |
| Unit and integration | `npx vitest run`                                       | 210 files, 1,598 tests passed                                                     |
| E2E and screenshots  | CI                                                     | Run in CI: Playwright's browser could not be downloaded in the build environment. |

## Security & Desktop Safety

No capability, CSP, header or permission change.

## Definition of Done

- [x] Scope complete
- [x] Unit, integration and component tests green locally
- [x] Typecheck and lint clean
- [ ] CI green, including E2E and screenshots
- [ ] Kira's review and two own review rounds
