# Pull Request: Steady the Fool's mate analysis E2E (TC-P13S03-E2E-01)

**Branch:** `claude/p13-fix-analysis-e2e` → `main`  
**Coordination:** #69 (flake noted in 7645129785 and 7645457722)

## Summary

Before: TC-P13S03-E2E-01 also asserted that Black has no blunders. Each position gets its own 300 ms search, so on a slow runner a shallow search can mark 1...e5, and the test failed on every try within such a job (#81, #83), while passing on main and on re-runs.

After: the test still checks with real Stockfish that 2. g4 is marked a blunder with a best move and that selecting it opens review, and now checks that the mating 2...Qh4# is not marked (it is the engine's own best move, which is never marked). Exact per-side counts stay covered by the deterministic `moveClassification` and mock-engine tests.

Test and catalog wording only; no product code changes.
