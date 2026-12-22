# ChessForge v1.5.0 Release Notes

**Release Date:** December 22, 2026  
**Product Version:** `1.5.0`  
**Target Platforms:** Android 8 or newer; Windows 10 / Windows 11 (x64)

---

## What's New

### ChessForge on Android

- The whole game now runs on your phone: play a friend or Stockfish 19 by level or Elo, take hints, solve puzzles, train endgames, review games and keep them in the library.
- It works without a network, asks for no permission, and has no accounts, ads or tracking.
- The board takes the phone's full width, with both players, the moves and the main buttons on one screen, upright or on its side. Everything else is under **More**.
- Rest a finger on a square to mark it, or move on to another square to draw an arrow.
- When you leave the app, the clock stops and waits until you tap the board. Every move is saved at once.
- **Export PGN** opens Android's share sheet, so a game can go to any app, or to ChessForge on your computer.

### On Windows Too

- Screen readers now say the computer's moves.
- About shows the licences of ChessForge, Stockfish and the other software in the app.
- An export that could not be saved says so.

---

## Installing on Android

1. On the phone, download `ChessForge_1.5.0_android.apk` below and open it.
2. Android asks whether your browser or file app may install apps. Allow it, go back, and tap **Install**. You can take the permission away again afterwards.
3. Android may warn that it does not know the developer, because the app is not from Google Play.

If the installation is blocked:

- **On a Samsung phone,** Auto Blocker stops apps from outside the stores. Turn it off for the installation in **Settings**, **Security and privacy**, **Auto Blocker**.
- **In some countries** Android lets only developers whom Google has verified hand out apps, and ChessForge is not verified. It began with Brazil, Indonesia, Singapore and Thailand in September 2026.

If the app says that Android System WebView is too old, update **Android System WebView** and **Chrome** in the Play Store. Later versions install over this one and keep your games.

## Installing on Windows

- Download the setup `.exe` or the `.msi` below. As with earlier releases, the installers are not code signed, so Windows SmartScreen may warn on first launch.
- Installing over v1.4.0 keeps your settings, your library and an unfinished game.

You can check every download against `checksums.txt`.

## Licence

From this version on, ChessForge is free software under the GNU GPL v3: you may use, share and change it under that licence, and it comes with no warranty. The source of this version is at https://github.com/munna7862/ChessGame/tree/v1.5.0.

It includes Stockfish 19 under the same licence. Its source is at https://github.com/nmrugg/stockfish.js (version 19.0.2).

## Known Limitations

- The Android app was played through on emulators with Android 13 and 16. On Android 8 to 12 it starts once Android System WebView is version 109 or newer, and says so when it is not.
- Games stay on the device they were played on. Move one between phone and computer as a PGN file.
- There is no iPhone app.
- At the highest levels a phone thinks less far ahead than a computer in the same time, so the engine plays a little weaker there.
- Stockfish still runs single-threaded with a fixed hash size.
- The game library is kept with the app's other saved data; uninstalling the app deletes it. Export games you want to keep elsewhere.

---

# ChessForge v1.4.0 Release Notes

**Release Date:** December 20, 2026  
**Product Version:** `1.4.0`  
**Target Platform:** Windows 10 / Windows 11 (x64)

---

## What's New

### Stockfish 19 and Elo Opponents

- The engine is now **Stockfish 19** (Lite, WebAssembly), in place of Stockfish 10, and it still runs entirely on your computer.
- Choose an opponent by **Elo**, from 1350 to 3150, or keep using the eight levels. Both are in New Game and in Settings › Engine. The Elo is Stockfish's own engine rating, not a FIDE or online rating.
- **Levels 1 to 3 were retuned** to play about as well as before, since Stockfish 19 is much stronger at the same settings. Level 1 now and then plays a random move on purpose, because the engine cannot be set any weaker. Levels 4 to 8 play stronger than in v1.3.0.

### Move Hints

- Press **Hint** or **H** to see the best move for the side to move, as an arrow on the board and a card above the move list with a short explanation.
- The result dialog shows how many hints were used. Turn hints or their explanations off in Settings › Gameplay.

### Game Library

- Every game you finish is saved on your computer, up to 500 games. Star a game to keep it for good; when the library is full, the oldest unstarred game makes room.
- Open the library with the **Library** button or **Ctrl+L** to filter, sort, star and delete games, reopen one to review it, or export one game or all matching games as PGN.
- Computer vs Computer games are saved only if you turn that on in Settings › Gameplay.

### Fixes

- The engine no longer stops answering in a checkmate or stalemate position.
- The evaluation bar no longer stays on "analysing" after a new game.
- Starting a game from the current position keeps the computer's level or Elo.

---

## Installing

- Download the setup `.exe` or the `.msi` below and check it against `checksums.txt`.
- As with earlier releases, the installers are not code signed, so Windows SmartScreen may warn on first launch.
- Installing over v1.3.0 keeps your settings and an unfinished game. Your level becomes the engine default.
- ChessForge includes Stockfish 19, which is licensed under the GNU GPL v3.

## Known Limitations

- Stockfish still runs single-threaded with a fixed hash size; there is no setting for hash size or cores yet.
- The Stockfish 19 engine uses more memory than Stockfish 10. In our tests, a process running it used about 116 to 141 MB, against 94 to 102 MB with Stockfish 10.
- The game library is kept with the app's other saved data on this computer only; there is no separate backup, so export games you want to keep elsewhere.
- Custom piece packs are not supported yet.

---

# ChessForge v1.3.0 Release Notes

**Release Date:** December 20, 2026  
**Product Version:** `1.3.0`  
**Target Platform:** Windows 10 / Windows 11 (x64)

---

## What's New

### Puzzles

- **Puzzles** opens 600 tactics puzzles that ship with the app, so they work offline: 200 each at Easy, Medium and Hard, from the Lichess puzzle database (CC0).
- Play the **daily puzzle**, the same all day, or **practice** by difficulty and theme, such as mate in 2, forks or pins.
- The app plays the other side's replies. A wrong move is taken back so you can find the right one; any move that gives checkmate counts.
- The puzzle bar offers **Hint**, **Show solution**, **Next puzzle** and **Exit**. A puzzle counts as solved only without a wrong move, hint or shown solution.
- Your solved and tried counts, current streak and best streak are kept between launches. The evaluation bar and engine lines are hidden during a puzzle.

### Fixes

- The page no longer scrolls while moves are played. The move list scrolls on its own, and on desktop windows the app fits the window, so the header, board and controls stay in view.
- The New Game dialog always shows Cancel and Start Game, and opens at the top.
- The Settings tabs are shown in full in small windows.
- Stepping back through the moves of a Computer vs Computer game pauses it; Resume returns to the live position.
- Player panels stay one line high when many pieces have been captured.
- The result and resume dialogs no longer repeat an engine's colour, and count plies and moves correctly.

---

## Installing

- Download the setup `.exe` or the `.msi` below and check it against `checksums.txt`.
- As with earlier releases, the installers are not code signed, so Windows SmartScreen may warn on first launch.

## Known Limitations

- Stockfish still runs single-threaded with a fixed hash size; there is no setting for hash size or cores yet.
- Custom piece packs are not supported yet.

# ChessForge v1.2.0 Release Notes

**Release Date:** December 19, 2026  
**Product Version:** `1.2.0`  
**Target Platform:** Windows 10 / Windows 11 (x64)

---

## What's New

### Computer vs Computer

- Watch Stockfish play itself: choose **Computer vs Computer** in New Game and pick a level for each side.
- Pause and resume the game at any time, and choose how fast the engines move: Fast, Normal or Slow. Pausing also stops the clocks.
- When the game ends, review and export it like any other game. An engine game restored when the app starts waits, paused, until you resume it.

### Endgame Trainer

- **Endgame Training** opens eight drills: queen, rook, two bishops, and bishop and knight against a lone king; the key square and the opposition in king and pawn endings; and the Lucena and Philidor rook endings.
- Each drill is played against the engine at its strongest level. Win drills ask for checkmate; hold drills ask for a draw, or 20 moves without losing.
- A bar above the board shows the goal, with **Try again** and **Exit drill**. The result tells you whether you reached the goal and offers the next drill. Solved drills stay marked.
- The evaluation bar and engine lines are hidden during a drill, so they do not give the answer away.

### Fixes

- A timed game restored when the app starts keeps its saved clock times.
- A game started from a custom position keeps its moves when it is restored.
- PGN export from a position with Black to move numbers the moves correctly.
- Resign against the computer always resigns you, even while the engine is thinking.
- The move list of a game started from a position with Black to move shows Black's first move in the Black column, numbered from that position.

---

## Installing

- Download the setup `.exe` or the `.msi` below and check it against `checksums.txt`.
- As with earlier releases, the installers are not code signed, so Windows SmartScreen may warn on first launch.

## Known Limitations

- Stockfish still runs single-threaded with a fixed hash size; there is no setting for hash size or cores yet.
- Custom piece packs are not supported yet.

# ChessForge v1.1.0 Release Notes

**Release Date:** December 12, 2026  
**Product Version:** `1.1.0`  
**Target Platform:** Windows 10 / Windows 11 (x64)

---

## What's New

### Studio Look and Feel

- A new studio layout with an action dock, an About dialog, one icon set and four interface themes.
- Pointer drag-and-drop with slide animations, a framed board, and promotion choices shown at the promotion square.
- Scrub back through the move history, with short messages that confirm each action.
- Draw arrows and highlight squares on the board. The evaluation bar can be turned off.

### Openings

- The opening name and ECO code for the position on the board, and the book moves from it.

### Engine Analysis and Game Review

- Multi-line engine analysis.
- A post-game review with an advantage graph and ?!, ? and ?? marks in the move list.
- Review a game from the evaluations already written in its PGN, and see its recorded clock times while stepping through it.

### Chess960

- Play Chess960 with its castling rules, and load or start any Chess960 position by FEN.

### Training

- A coordinate training drill, and a blindfold mode with hold-to-peek.

### Annotated Games

- Imported side lines, comments and move marks (NAGs) are shown, kept on export and kept across a restart.
- Try moves from a reviewed position as side lines, step through them, delete them, or make one the main line.
- Add, change and remove comments and the marks ! ? !! ?? !? ?! on moves.
- PGN comment commands are hidden; their arrows are drawn on the board and their clock times are shown beside the moves.
- New export options: add the review's evaluations and marks, leave out comment commands, or keep only the main line.

### Fixes

- The opening label names the side line while it is shown.
- The Windows build uses matching native and npm versions.

---

## Installing

- Download the setup `.exe` or the `.msi` below and check it against `checksums.txt`.
- As with v1.0.0, the installers are not code signed, so Windows SmartScreen may warn on first launch.

## Known Limitations

- Stockfish still runs single-threaded with a fixed hash size; there is no setting for hash size or cores yet.
- Custom piece packs are not supported yet.

# ChessForge v1.0.0 Release Notes

**Release Date:** August 20, 2026  
**Product Version:** `1.0.0`  
**Target Platform:** Windows 10 / Windows 11 (x64)  
**License:** Open Source

---

## 1. Executive Summary

We are proud to announce the general availability of **ChessForge v1.0.0**, a modern, high-performance, 100% local-first chess desktop application built with **Tauri v2**, **React 19**, **TypeScript**, and an embedded **Stockfish 10 WASM** engine.

ChessForge is engineered from the ground up for chess enthusiasts, students, and serious players who demand a beautiful, responsive, privacy-respecting desktop application with zero cloud dependencies, zero telemetry, and instant startup times.

---

## 2. Key Features & Highlights

### 2.1 Pure FIDE Chess Rules Engine

- **100% FIDE Rules Compliance:** Comprehensive move generation and validation covering all standard chess rules.
- **Special Moves:** Full support for Kingside/Queenside castling, en passant captures, and pawn promotions (Queen, Rook, Bishop, Knight).
- **Automated Draw Detection:** Real-time evaluation of Stalemate, Threefold Repetition, 50-Move Rule, and Insufficient Material combinations.
- **Check & Checkmate Detection:** Instant visual notifications, audio cues, and game-over state announcements.

### 2.2 Embedded Stockfish AI Engine

- **Local WASM Worker:** Integrated Stockfish 10 WASM engine running in an isolated background WebWorker without freezing the UI.
- **8 Calibrated Skill Levels:** From Level 1 (Novice, ~800 Elo) to Level 8 (Master, ~2800+ Elo) with calibrated search depth and error rate scaling.
- **Live Evaluation Bar:** Real-time advantage score (centipawns or mate-in-N) with win-probability visual distribution.
- **Search Throttling & Fast Cancellation:** Tokenized UCI command queuing ensuring responsive cancellation when making rapid moves.

### 2.3 Fischer Dual Clocks & Game Modes

- **Game Modes:**
  - **Human vs Human:** Local pass-and-play match on a single screen.
  - **Human vs Computer:** Play as White or Black against Stockfish AI.
  - **Free Analysis Board:** Set up positions, explore variations, and analyze moves.
- **Fischer Dual Clocks:** Time controls with custom base times and increments:
  - Bullet (1+0, 2+1)
  - Blitz (3+2, 5+0)
  - Rapid (10+0, 15+10)
  - Classical (30+0)
- **Time Warnings:** Visual pulsating alerts and audio ticks when remaining time drops below 30 seconds.

### 2.4 PGN & FEN Interchange

- **PGN Export:** Complete Seven Tag Roster metadata formatting with standard algebraic notation move history.
- **PGN Import:** Clipboard and text import with resilient error handling and SAN parsing.
- **FEN Management:** Copy current position FEN to clipboard or paste custom FEN strings with instant board layout validation.
- **Interactive Move Tree:** Step forward/backward through move history, jump to specific moves, or reset to opening.

### 2.5 Modern Presentation & Sensory Polish

- **Rich Themes:** Curated board themes including Classic Wood, Midnight Blue, Charcoal Slate, and Forest Moss.
- **Sound Effects:** High-quality audio feedback for standard moves, captures, checks, game endings, and invalid moves with full volume control.
- **60 FPS Fluid Gestures:** Smooth piece dragging, target square indicators, legal move destination rings, and last-move highlights.

### 2.6 Offline-First Persistence & Recovery

- **Zero Cloud Architecture:** 100% of game states and settings persist locally to browser/app storage.
- **Zod Schema Validation:** Safe schema checking prevents application crashes from malformed persisted states.
- **Auto-Recovery:** Automatic fallback to pristine initial position if storage corruption is detected.

### 2.7 Accessibility & Usability (WCAG 2.1 AA)

- **Full Keyboard Navigation:** Tab, Enter, Space, and Arrow-key board navigation.
- **Screen Reader Announcements:** ARIA live regions announce every move, capture, check, and game result.
- **Quick Shortcuts Overlay:** Press `?` or `F1` to reveal keyboard commands.
- **High Contrast Support:** Clear visual indicators for piece focus, legal moves, and check alerts.

---

## 3. System Requirements

| Specification          | Minimum Requirement                      | Recommended                 |
| :--------------------- | :--------------------------------------- | :-------------------------- |
| **Operating System**   | Windows 10 (64-bit) Version 1903+        | Windows 11 (64-bit)         |
| **Processor**          | Dual-Core 1.5 GHz x64                    | Quad-Core 2.0 GHz+ x64      |
| **Memory (RAM)**       | 2 GB System RAM (< 150 MB App Footprint) | 4 GB+ System RAM            |
| **Storage**            | 100 MB Available Disk Space              | 250 MB Available Disk Space |
| **Display Resolution** | $800 \times 600$ minimum window size     | $1920 \times 1080$ Full HD  |
| **Network**            | **None (100% Offline)**                  | None                        |

---

## 4. Known Technical Limitations

1. **Single-Threaded Stockfish WASM:** In order to maintain strict memory bounds ($< 150\text{ MB}$) and ensure zero UI thread degradation across low-power Windows devices, the embedded Stockfish engine executes in a single-threaded WebWorker.
2. **Standard FIDE Rules Scope:** Chess variants such as Chess960 (Fischer Random), Antichess, or Crazyhouse are not supported in the v1.0.0 release.
3. **Local-Only Multiplayer:** Online multiplayer matchmaking and networked lobbies are outside the scope of ChessForge's local-first architecture.

---

## 5. Getting Started

### Launching the Application

- Install ChessForge via the Windows installer (`ChessForge-Setup-1.0.0.exe`).
- Launch ChessForge from the Desktop shortcut or Start Menu.
- Select your desired game mode (Human vs Human or Human vs Computer) and clock settings from the top toolbar to start playing immediately.

### Quick Keyboard Shortcuts

- `?` or `F1`: Open keyboard shortcuts cheat sheet.
- `Escape`: Close open dialogs or deselect active piece.
- `Arrow Left` / `Arrow Right`: Navigate backward/forward in move history.
- `Space` / `Enter`: Select active square or execute move.
