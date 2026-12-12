# Test Cases Catalog — Phase 12 · Sprint 05 (Part B): Optional Evaluation Bar

**Sprint:** `P12-S05` part B (`claude/p12-s05b-evaluation-bar`). Part A (board annotations) merged in #71.  
**Owner:** SDET Architect  
**Reference:** `planning/sprints/P12-S05-board-arrows-and-eval-bar.md` (tasks 2–4)

---

## 1. Test Cases Matrix

| Test ID                    | Tier                 | Scenario & Expected Outcome                                                                                                            | Location                                                          |
| :------------------------- | :------------------- | :------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------- |
| **TC-P12S05B-01**          | Tier 1 (Vitest)      | UCI scores (side to move) normalize to White's view for cp and mate, including mate 0; missing or NaN scores give null.                | `src/features/engine/__tests__/evaluationScore.test.ts`           |
| **TC-P12S05B-02**          | Tier 1               | White share: 50 for equal/unknown, symmetric around 50, clamped to 3–97 for cp, 100/0 for mates.                                       | same                                                              |
| **TC-P12S05B-03**          | Tier 1 (fast-check)  | Centipawn mapping is monotonic and stays inside the cp band for any integer score.                                                     | same                                                              |
| **TC-P12S05B-04**          | Tier 1               | Labels: `+1.4`, `-0.8`, `0.0` (also for tiny scores), `M3`, `-M2`.                                                                     | same                                                              |
| **TC-P12S05B-05**          | Tier 1               | Plain-language descriptions and side-to-move parsing from FEN.                                                                         | same                                                              |
| **TC-P12S05B-06**          | Tier 4 (RTL)         | `EvaluationBar` is a `meter` with `aria-valuenow`, `aria-valuetext` (incl. depth) and a fill height matching the value.                | `src/features/engine/__tests__/EvaluationBar.test.tsx`            |
| **TC-P12S05B-07**          | Tier 4               | Orientation flip moves White's side; label sits on the leading side.                                                                   | same                                                              |
| **TC-P12S05B-08**          | Tier 4               | Pending, paused (muted, explained) and reduced-motion states.                                                                          | same                                                              |
| **TC-P12S05B-09**          | Tier 3 (Mock bridge) | Hook does nothing while the setting is off (engine stays idle).                                                                        | `src/features/engine/__tests__/usePositionEvaluation.test.tsx`    |
| **TC-P12S05B-10**          | Tier 3               | Rapid scrubbing is debounced to one full-strength search for the settled position; info updates stream, best move marks it ready.      | same                                                              |
| **TC-P12S05B-11**          | Tier 3               | Position change cancels the in-flight search (STOP, engine ready at once) and its late output is ignored.                              | same                                                              |
| **TC-P12S05B-12**          | Tier 3               | Black-to-move scores are flipped to White's view (cp and mate).                                                                        | same                                                              |
| **TC-P12S05B-13**          | Tier 3               | Opponent priority: no search while paused; pausing frees the engine in the same commit and the opponent's search succeeds.             | same                                                              |
| **TC-P12S05B-14**          | Tier 3               | Checkmate and stalemate are scored locally (`mate 0` / `0.0`) without searching.                                                       | same                                                              |
| **TC-P12S05B-15**          | Tier 3               | Watchdog stops a search that never answers and keeps the depth reached.                                                                | same                                                              |
| **TC-P12S05B-16**          | Tier 3               | Worker crash mid-search reports `error`.                                                                                               | same                                                              |
| **TC-P12S05B-17**          | Tier 4 (App)         | Bar off by default; no engine work.                                                                                                    | `src/features/engine/__tests__/evaluationBarIntegration.test.tsx` |
| **TC-P12S05B-18**          | Tier 4 (App)         | Settings toggle shows the bar, persists `showEvalBar`, evaluates the start position, follows a board flip.                             | same                                                              |
| **TC-P12S05B-19**          | Tier 4 (App)         | Human vs Engine: eval search stopped on the engine's turn, opponent searches at its own skill, no error banner, bar resumes after.     | same                                                              |
| **TC-P12S05B-20 – 22**     | Tier 2 (Vitest)      | `showEvalBar` defaults to false, older saved settings stay valid, corrupt values sanitize to default, toggle persists across restarts. | `src/domain/persistence/__tests__/showEvalBarSetting.test.ts`     |
| **TC-P12S05B-23 – 24**     | Tier 3               | Stockfish bridge: a stopped search's late info/bestmove is never credited to the replacing search; an idle STOP swallows nothing.      | `src/features/engine/__tests__/StockfishWorkerBridge.test.ts`     |
| **TC-P12S05B-E2E-01 – 02** | Tier 5 (Playwright)  | Real Stockfish: toggle on, bar reaches `ready`, persists after reload; engine opponent still moves with the bar on.                    | `tests/e2e/evaluation-bar.spec.ts`                                |

---

## 2. Invariants & Guardrails

1. **Opponent priority:** the evaluation never searches while the opponent owns the engine and cancels its own search synchronously in effect cleanup, so `useEngineOpponent` always finds the engine `ready`.
2. **Single worker:** reuses the shared `EngineService`; no second Stockfish instance.
3. **Budget:** 300 ms debounce, 700 ms / depth 14 per search, watchdog at budget + 2.5 s.
4. **Backward compatible:** `showEvalBar` is optional in stored settings and defaults to `false`.
5. **No network:** local WebWorker engine only.
