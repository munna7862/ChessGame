# ADR-003: Stockfish WASM WebWorker Isolation & UCI Protocol

**Status:** Accepted  
**Date:** 2026-08-16  
**Author:** Dev Architect & Senior SDE / Chess Domain Architect  
**Deciders:** Dev Architect, Security Officer, SDET Architect

---

## 1. Context & Problem Statement

ChessForge includes an integrated AI opponent and real-time position evaluation engine. Stockfish is the gold standard chess engine, requiring significant CPU compute during deep search. If engine computation is poorly isolated:

1. Long-running minimax search will freeze the main JavaScript thread, dropping UI frame rates below 60fps and making the board unresponsive.
2. Uncontrolled CPU multithreading or memory allocations can cause host CPU thermal throttling or memory exhaustion on Windows machines.
3. Out-of-order engine responses (stale evaluations from earlier positions) can corrupt the active board state.

## 2. Decision

We mandate running **Stockfish compiled to WebAssembly (WASM)** inside a dedicated, sandboxed **WebWorker** using the Universal Chess Interface (UCI) protocol:

1. **Isolated Execution:** The WebWorker runs entirely off the main UI thread.
2. **Tokenized Search & Cancellation:** Every search request is tagged with a monotonic `searchToken` and FEN hash. When the user navigates or moves, a `stop` command is dispatched, the token is incremented, and any late engine messages matching older tokens are dropped immediately.
3. **Engine as Advisor:** Stockfish outputs proposed UCI moves (e.g. `bestmove e7e5`). The `EngineCoordinator` passes this proposal to the `ChessDomain`, which validates the move against the authoritative `GameSession` before committing it.
4. **Resource Constraints:** Stockfish is initialized with strict bounds: `Threads = 1` (default, user-configurable up to `max(1, cores - 1)`), and `Hash = 16` (16MB default, max 64MB).

```text
Stockfish WASM (WebWorker)
          │  UCI Protocol (info eval, bestmove)
          ▼
   EngineCoordinator (Application Layer)
          │  Validate with Token
          ▼
   Chess Domain (Authoritative GameSession)
          │  Commit Legal Move
          ▼
   React Presentation Layer
```

## 3. Considered Alternatives & Rejected Rationale

### Alternative A: Bundled Native Stockfish Binary via Rust Process Spawning

- **Description:** Bundling `stockfish.exe` and spawning it as a child OS process via Tauri Rust commands (`std::process::Command` / `tauri-plugin-shell`).
- **Why Rejected:** Spawning native child processes introduces platform architecture compilation hurdles (x64, ARM64, AVX2 vs BMI2 variants), requires broad Tauri process execution capabilities, and creates process orphan risks if the parent application crashes. Stockfish WASM runs consistently across all machines inside the sandboxed browser environment with zero OS security risks.

### Alternative B: Stockfish on Main UI Thread (Synchronous)

- **Description:** Running a lightweight JS chess engine synchronously on the main UI thread.
- **Why Rejected:** Directly violates the 60fps responsiveness mandate, causing stutter and UI freezes during move searches.

### Alternative C: Cloud-Based Engine Evaluation API (Lichess / Chess.com / Custom Server)

- **Description:** Offloading move calculation to a remote HTTP/WebSocket server.
- **Why Rejected:** Violates the core local-first, zero-cost, offline-first mandate of ChessForge v1.

## 4. Consequences & Trade-offs

- **Positive:**
  - Non-blocking 60fps UI performance at all times.
  - Zero OS child process management overhead.
  - Sandboxed execution with strict memory and CPU throttling bounds.
- **Negative / Neutral:**
  - WASM execution is approximately 10-20% slower than native AVX-512 binaries, which is completely negligible for typical desktop analysis depths (depth 12-18 takes ~100-300ms).

## 5. Amendment (P13-S37, 2026-12-20): Stockfish 19 Lite and Elo opponents

- **What the app actually ran until v1.3.0:** stockfish.js 10.0.2's **asm.js** build (`stockfish.js`, compiled to JavaScript with a fixed 32 MB heap). The `.wasm` files beside it were never loaded, so the app ran no WebAssembly despite this ADR's title.
- **Engine since Sprint 37:** Stockfish 19, the "lite, single-threaded" WebAssembly build from npm `stockfish` 19.0.2 (`stockfish-19-lite-single.js` and `.wasm`, about 1.9 MB, GPL-3.0), vendored in `public/vendor/stockfish/` with recorded SHA-256 values (`docs/engine/stockfish_vendor.md`). It is not an npm dependency.
- **No cross-origin isolation:** the single-threaded build needs no `SharedArrayBuffer` and no COOP/COEP headers. The CSP's existing `'wasm-unsafe-eval'` is the only permission it uses; no capability, header or permission was added.
- **Resource bounds, corrected:** `Threads` is fixed at 1 (the build ignores the option) and `Hash` at 16 MB. Section 2.4's "user-configurable up to `max(1, cores - 1)`" and "max 64 MB" describe no setting in the app and are superseded.
- **Strength per search:** each search states its own strength. An Elo opponent searches with `UCI_LimitStrength` on and `UCI_Elo` (1320 to 3190, Stockfish's CCRL blitz scale), with a depth limit at the depth where Stockfish fixes its weaker move (`eloPickDepth`) and at most 2 s. Every other search (evaluation bar, engine lines, level opponents, drills) runs with `UCI_LimitStrength` off.
- **Stopping:** the single-threaded build answers `stop` during a search, and handles `stop`, `setoption`, `position` and `go` sent together (checked in Node.js on 2026-12-20), so tokenized cancellation (section 2.2) is unchanged.
