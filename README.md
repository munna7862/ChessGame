# ChessForge

[![CI](https://github.com/munna7862/ChessGame/actions/workflows/ci.yml/badge.svg)](https://github.com/munna7862/ChessGame/actions/workflows/ci.yml)
[![Release Automation](https://github.com/munna7862/ChessGame/actions/workflows/release.yml/badge.svg)](https://github.com/munna7862/ChessGame/actions/workflows/release.yml)

ChessForge is an offline chess app for Windows and Android, built with React 19, TypeScript and Stockfish compiled to WebAssembly, in Tauri v2 on Windows and Capacitor 9 on Android. It has no backend, no accounts and no telemetry.

## Status

**v1.5.0** (December 2026). v1.5 brings the whole app to Android phones; v1.4 added Stockfish 19 with Elo opponents, move hints and a game library. See [CHANGELOG.md](CHANGELOG.md). Download from [Releases](https://github.com/munna7862/ChessGame/releases/latest): the Windows installer (`ChessForge_1.5.0_x64-setup.exe` or `.msi`) or the Android app (`ChessForge_1.5.0_android.apk`, Android 8 or newer). Each release includes `checksums.txt`.

## Features

- Full chess rules through `chess.js`: castling, en passant, promotion, check, checkmate, stalemate, threefold repetition, fifty-move rule and insufficient material.
- Human vs human on one screen, human vs Stockfish as White or Black, or Stockfish vs Stockfish with pause and move speed.
- Eight engine difficulty levels, mapped to Stockfish skill levels, or an opponent chosen by Elo (1350 to 3150 on Stockfish's engine rating scale). The engine runs in a Web Worker over UCI and never decides move legality; the domain layer does.
- Chess clocks with increment and low-time warnings.
- PGN import and export, FEN copy and paste, move history navigation, captured pieces.
- Local persistence with Zod-validated saves and recovery of an interrupted game.
- Board themes, sound effects, keyboard play and screen-reader move announcements.
- Training: a coordinate drill, blindfold mode, an endgame trainer with eight drills, and 600 tactics puzzles with a daily puzzle, practice by difficulty and theme, and saved streaks.

## Licence

Copyright © 2026 ChessForge Team. ChessForge is free software under the [GNU General Public License, version 3](LICENSE) (`GPL-3.0-only`). It comes with no warranty. The other software in the app and its licences: [third-party.txt](public/licences/third-party.txt).

## Credits

The standard pieces are by Colin M.L. Burnett (GPL-2.0-or-later). The opening names are from [Lichess's list](https://github.com/lichess-org/chess-openings), released under CC0.

The engine is [Stockfish](https://stockfishchess.org) 19 Lite in Nathan Rugg's [stockfish.js](https://github.com/nmrugg/stockfish.js), under the GNU GPL v3 (`public/vendor/stockfish/Copying.txt`).

The puzzles are a selection from the [Lichess puzzle database](https://database.lichess.org/#puzzles), released under CC0. `scripts/build_puzzle_set.mjs` rebuilds the set from the database file.

## Tech stack

- Tauri v2 (Rust shell, least-privilege capabilities), Microsoft Edge WebView2
- Capacitor 9 for Android ([building it](docs/release/android_packaging_guide.md))
- React 19, TypeScript, Vite
- `chess.js` 1.4, Stockfish 19 Lite (single-threaded WebAssembly, vendored; see `docs/engine/stockfish_vendor.md`), Zod
- Vitest, Testing Library, fast-check (property tests), Playwright
- ESLint, Prettier, `cargo test`, `cargo clippy`, GitHub Actions

## Run from source

Prerequisites (Windows 10/11): Node.js 20 or 24, the Rust MSVC toolchain (`rustup default stable-x86_64-pc-windows-msvc`), Visual Studio 2022 C++ Build Tools ("Desktop development with C++") and WebView2 (preinstalled on current Windows).

```powershell
npm install
npm run dev          # web UI only, http://localhost:1420
npm run tauri:dev    # desktop app
npm run tauri:build  # Windows .exe (NSIS) and .msi bundles
```

### Android (in development, Phase 14)

The Android app is the same web build inside Capacitor. CI builds it, so nothing extra is needed to try it: see the [Android packaging guide](docs/release/android_packaging_guide.md). To build it yourself: Node.js 24, Java 21 and the Android SDK, then `npm run android:sync` and `android\gradlew.bat -p android assembleDebug`.

## Tests

```powershell
npm run test            # Vitest: domain, component and property-based tests
npm run test:coverage
npm run test:e2e        # Playwright end-to-end suite (tests/e2e)
npm run test:e2e:report
npm run test:visual     # screenshot comparisons; Linux reference images, run in CI
npm run lint
npm run format:check
npm run typecheck
npm run build
```

The test pyramid and golden FEN fixtures are described in [docs/testing-strategy.md](docs/testing-strategy.md); locator rules are in the [E2E testing guide](docs/guides/e2e_testing_guide.md).

## CI

- **CI** (`ci.yml`, every push and pull request to `main`):
  - `frontend-checks`: format, lint, typecheck, unit tests, Vite build
  - `e2e-tests`: Playwright in headless Chromium, traces kept on failure
  - `desktop-windows-build`: `cargo test`, `cargo clippy -D warnings` and a release `cargo check` on Windows
- **Android** (`android.yml`, every push and pull request to `main`): builds the Android test app and a release-shaped app, checks both and plays a move in each on an emulator. The test app is kept for 30 days as the run's `ChessForge-Test` artifact.
- **Release Automation** (`release.yml`, on a `v*` tag or manual dry run): re-runs the checks, builds the NSIS and MSI bundles on Windows and publishes them to GitHub Releases with checksums.

See the [CI workflow guide](docs/guides/ci_workflow_guide.md) for details.

## Project structure

```
src/
  domain/          chess rules adapter, clock and persistence (no React)
  features/        board, game, engine, clock and settings features with their tests
  components/      shared UI components
  services/, hooks/, theme/
  App.tsx, main.tsx
src-tauri/         Rust shell, capabilities, tauri.conf.json, icons
tests/e2e/         Playwright specs
docs/              architecture, ADRs, security model, testing strategy, guides, release notes
planning/          11 phase plans and sprint specs
```

Dependencies flow one way: presentation (React) -> application services -> domain -> chess library adapter. See [docs/architecture.md](docs/architecture.md) and [docs/security-model.md](docs/security-model.md).

## Contributing

Work happens on `feature/*` branches through pull requests. The Definition of Done is green tests, zero TypeScript errors, and no `it.skip`, `@ts-ignore` or `eslint-disable`. Agent rules are in [AGENTS.md](AGENTS.md) and the [agent guardrails guide](docs/guides/agent_guardrails_guide.md).
