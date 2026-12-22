# Changelog

All notable changes to the **ChessForge** project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.5.0] - 2026-12-22

### Added

- **Android app:** ChessForge for phones with Android 8 or newer, from the same source as the Windows app and with everything in it. It is one signed APK that asks for no permission and never uses the network (P14-S01, P14-S06).
- **A phone's screen:** the board takes the phone's width, with both players, the moves and New Game, Undo and Hint around it on one screen, upright, on its side, on a folding phone and in half of a split screen. Everything else is in a More menu, and dialogs fill the screen with buttons at least 48 px high (P14-S02, P14-S03, P14-S05).
- **Touch:** rest a finger on a square to mark it, or move on to draw an arrow. A tap on a hint explains it (P14-S03).
- **A phone's ways:** Back closes what is in front, leaving the app stops the clock until you tap the board again, every move is saved at once, and exports open Android's share sheet (P14-S04).
- **Screen readers** say the computer's moves, on Windows too, and name castling and promotion (P14-S05).
- **Licence:** ChessForge is now free software under the GNU GPL version 3, the licence of its Stockfish engine. About shows the licence, where to get both sources, and the notices of the other software in the app, on Windows too (P14-S06).

### Changed

- A PGN or FEN export that could not be saved now says so.
- A new game says it is waiting instead of starting the clock when the app was left with a running clock, on phones only.

### Fixed

- While a clock ran, the keyboard focus jumped back to a dialog's first button ten times a second, so nothing else in it could be reached.
- A pawn's promotion was read out as a letter.

## [1.4.0] - 2026-12-20

### Added

- **Elo opponents:** play the computer at a Stockfish Elo from 1350 to 3150, in steps of 50 or from quick picks, beside the eight levels, in New Game (against the computer and Computer vs Computer) and in Settings › Engine, which keeps one default. The Elo is Stockfish's own engine rating (CCRL blitz scale), not a FIDE or online rating. The player panels, result and resume dialogs name it (P13-S37).
- **Move hints:** a Hint button and the H key show the engine's best move for the side to move as a dashed arrow and a hint card, with a short explanation of what the move does and what the engine expects. Hints are counted per game and side and shown in the result dialog. Settings › Gameplay turns hints and explanations on or off. There are no hints in Computer vs Computer, puzzles or drills (P13-S38).
- **Game library:** finished games are saved on the computer, up to 500 games, with the oldest unstarred game removed to make room and starred games always kept. The Library dialog (dock button or Ctrl+L) filters by result, mode, player, opening and date, sorts, stars and deletes games, reopens a game for review with a banner, and exports one game or every match as PGN. Imported and reopened games, puzzles and drills are not saved; Computer vs Computer games only when turned on in Settings › Gameplay. A library that cannot be read is kept until the user agrees to start a new one, and its text can be exported first (P13-S39).

### Changed

- **Stockfish 19:** the engine is now Stockfish 19 Lite (WebAssembly, GPL-3.0), in place of Stockfish 10. It is much stronger at the same settings, so Levels 1 to 3 were retuned to play about as well as before; Level 1 also plays a random legal move 6% of the time, since the engine cannot be set any weaker. Levels 4 to 8 keep their settings and play stronger (P13-S37).

### Fixed

- The engine no longer waits forever when asked to move in a position where the side to move is checkmated or stalemated.
- Starting a new game no longer leaves the evaluation bar stuck on "analysing".
- Starting a game from the current position against the computer keeps that computer's own level or Elo.

## [1.3.0] - 2026-12-20

### Added

- **Puzzles:** 600 tactics puzzles ship with the app, 200 each at Easy, Medium and Hard, chosen from the Lichess puzzle database (CC0) and playable offline. The Puzzles dialog shows solved, tried, current streak and best streak, a daily puzzle chosen by the local date, and practice by difficulty and theme. The app plays the other side's replies; a wrong move is taken back, and any move that gives checkmate counts. A puzzle bar offers Hint, Show solution, Next puzzle and Exit. A puzzle counts as solved only without a wrong move, hint or shown solution, and only its first result counts. The evaluation bar and engine lines are off during a puzzle (P13-S34).

### Fixed

- The page no longer scrolls as moves are played: the move list scrolls on its own, and on desktop windows the app fits the window, so the header, board and controls stay in view (P13-S35).
- The New Game dialog keeps its title, Cancel and Start Game in view and opens at the top, on the selected game mode.
- The Settings tabs are no longer cut in half in an 800×600 window.
- Stepping back during a Computer vs Computer game pauses it; Resume returns to the live position.
- Player panels stay one line high when many pieces have been captured.
- The result and resume dialogs no longer repeat an engine's colour ("Stockfish (White) (White)") and count plies and moves correctly ("21 plies (11 moves)", "1 ply (1 move)").

## [1.2.0] - 2026-12-19

### Added

- **Computer vs Computer:** a third game mode in which Stockfish plays both sides, with its own level for each side. Pause and Resume, and a move speed of Fast, Normal or Slow (0.25 s, 1 s or 2 s before each move). Pausing also stops the clocks. The board takes no moves, and Undo, Offer Draw and Resign are hidden. A recovered engine game starts paused with its saved clock times (P13-S31).
- **Endgame Trainer:** eight drills in three groups: basic mates (queen, rook, two bishops, bishop and knight), pawn endings (the key square, the opposition) and rook endings (Lucena, Philidor). Each is an untimed game against the engine at level 8 from the drill's position, with a goal to win by checkmate or to hold the draw (a draw by the rules, or 20 moves without losing). A goal bar offers Try again and Exit drill; the result dialog says whether the goal was achieved and offers Next drill; solved drills stay marked. The evaluation bar, engine lines and draw offers are off during a drill (P13-S32).

### Fixed

- A recovered timed game keeps its saved clock times instead of starting again from the full time.
- A game started from a custom position keeps its moves when it is recovered.
- PGN export from a position with Black to move numbers the moves correctly (`1... Nb3 2. Re8#`).
- Resign in a game against the computer always resigns the user, even while the engine is thinking.
- The move list of a game started from a position numbers its moves from that position: with Black to move, Black's first move is shown in the Black column.

## [1.1.0] - 2026-12-12

### Added

- **Studio UI:** studio layout with an action dock and About dialog, one icon set, four interface themes, pointer drag-and-drop with slide animations, a framed board, anchored promotion choices, move history scrubbing and toast messages (Phase 12).
- **Board Markup:** arrows and square highlights; an optional evaluation bar.
- **Openings:** opening name and ECO code (BL-1102) and book moves for the position.
- **Engine Analysis:** multi-line analysis (BL-1104).
- **Game Review:** post-game review with an advantage graph and move-quality marks (BL-1106); review from a PGN's own evaluations; recorded clock times while stepping through a game.
- **Chess960:** domain rules and in-app play (BL-1101); load and start Chess960 positions by FEN.
- **Training:** coordinate drill and blindfold mode with hold-to-peek (BL-1109).
- **Annotated PGN:** variations, comments and NAGs on import, export and restart (BL-1103); side lines from a reviewed position, stepping, deleting and promoting side lines; editing comments and move marks; hidden comment commands with their arrows drawn and clock times shown.
- **PGN Export Options:** the review's evaluations and marks, plain comments without commands, and main line only.

### Fixed

- The opening label names the side line while it is shown.
- Native (Tauri, Cargo) and npm versions are aligned for the Windows build.

## [1.0.0] - 2026-08-20

### Added

- **FIDE-Compliant Chess Domain Engine:**
  - Complete move generation and validation covering all standard chess rules.
  - Full support for special moves: Kingside and Queenside Castling, En Passant captures, and Pawn Promotion (Queen, Rook, Bishop, Knight).
  - Draw detection rules: Stalemate, Threefold Repetition, 50-Move Rule, and Insufficient Material (K vs K, K+B vs K, K+N vs K, K+B vs K+B same color).
  - Check and Checkmate detection with visual board state indicators.
- **Stockfish AI Integration:**
  - Embedded Stockfish 10 WASM engine running in an isolated, non-blocking WebWorker.
  - 8 calibrated difficulty levels (Level 1 Novice to Level 8 Master) with tailored search depth and skill level mappings.
  - Real-time centipawn evaluation bar with dynamic win-chance visualization and mate-in-N detection.
  - Non-blocking search cancellation with tokenized UCI protocol synchronization.
- **Modern Interactive UI & Aesthetics:**
  - React 19 desktop presentation layer with 60fps board gestures, smooth piece dragging, and target square snapping.
  - 4 curated board themes: Classic Wood, Midnight Blue, Charcoal Slate, and Forest Moss.
  - Move audio feedback system (standard moves, captures, checks, game completion, illegal move alerts) with volume controls.
  - Legal move destination dots, capture target rings, and last-move highlights.
- **Fischer Dual Clocks & Game Modes:**
  - Dual chess clocks supporting Rapid (10+0, 15+10), Blitz (3+2, 5+0), Bullet (1+0, 2+1), and Classical (30+0) presets with custom Fischer increments.
  - Millisecond-accurate countdown with low-time warning visual indicators and audio ticks.
  - Game modes: Human vs Human (Local Pass-and-Play), Human vs Computer (White or Black), and Free Analysis Board.
- **PGN & FEN Interchange:**
  - Standard PGN export with Seven Tag Roster (Event, Site, Date, Round, White, Black, Result) and move text formatting.
  - PGN file import and clipboard parsing with SAN normalization.
  - FEN import dialog with runtime syntax and board legality validation.
  - Interactive move history list with forward/backward navigation and move jumping.
- **Local-First Session Persistence:**
  - Automatic game session saving to `localStorage` with versioned schema snapshots.
  - Zod runtime schema validation protecting against corrupted or malformed persisted data.
  - Robust migration engine with automatic recovery and fallback to pristine starting position on schema mismatch.
  - Settings persistence for user preferences (theme, sound volume, coordinate display, clock presets).
- **Accessibility & Keyboard Navigation:**
  - Full WCAG 2.1 AA compliance with screen reader announcements via ARIA live regions.
  - Complete keyboard navigation with `Tab`/`Enter`/`Space` board focus and arrow-key square navigation.
  - Quick-access Keyboard Shortcuts overlay (`?` or `F1`).
  - High-contrast visual cues and reduced-motion support.
- **Quality Engineering & Verification Suite:**
  - 117 automated test files spanning 960+ unit, property-based (fast-check), and integration tests.
  - 24 Playwright end-to-end desktop scenarios covering all core user journeys.
  - Adversarial chess regression corpus and golden FEN fixture suites.
  - Performance and memory benchmarks enforcing $< 150\text{ MB}$ footprint.

### Changed

- Updated application semantic version to `1.0.0` across `package.json`, `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, and UI presentation badges.
- Standardized product identification as **ChessForge** (`com.chessforge.app`).

### Security

- 100% offline, local-first execution with zero external telemetry or cloud dependencies.
- Strict Content Security Policy (CSP): `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' ipc: http://ipc.localhost;`.
- Least-privilege Tauri IPC capability allowlist restricted to core desktop window management.
- 0 vulnerabilities across all production dependencies (`npm audit` verified).

### Known Limitations

- **Single-Threaded WASM Engine:** Stockfish operates in a single-threaded WebWorker to guarantee zero UI degradation and maintain strict $< 150\text{ MB}$ memory footprint constraints on all Windows hardware.
- **Offline Local-Only Scope:** Network multiplayer and online matchmaking are intentionally omitted in v1.0.0 in adherence to the local-first desktop charter.
- **Standard FIDE Ruleset:** Specialized chess variants (e.g. Chess960 / Fischer Random, Crazyhouse, Three-Check) are not supported in the v1.0.0 release.
