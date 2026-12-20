# Vendored Stockfish Engine

ChessForge bundles one chess engine build in `public/vendor/stockfish/`. The worker loads it from `/vendor/stockfish/stockfish-19-lite-single.js` (`src/features/engine/StockfishWorkerBridge.ts`), and the script fetches its `.wasm` from the same folder.

## Source

| Field         | Value                                                                                             |
| :------------ | :------------------------------------------------------------------------------------------------ |
| Package       | npm `stockfish` (Nathan Rugg's stockfish.js), version **19.0.2**, published 2026-12-10            |
| Engine        | Stockfish 19, "lite, single-threaded" WebAssembly build (`id name Stockfish 19 Lite WASM`)        |
| Network       | `nn-61e7af4bb97d.nnue` (small network by sscg13), built into the `.wasm`                          |
| Licence       | GPL-3.0 (`Copying.txt`, copied from the package)                                                  |
| Tarball       | `https://registry.npmjs.org/stockfish/-/stockfish-19.0.2.tgz` (161 MB; five builds)               |
| npm integrity | `sha512-07S8KS41u7LbhlI3cgdl//zeJtBk9/ul3Q2FId9gWXNRXCoNn3D+iURp8DxYDEZtXhrx8lk6MeZR/jg46/eKIA==` |

The package is **not** a dependency in `package.json`: only these three files are vendored.

## Files

| File                            | Bytes     | SHA-256                                                            |
| :------------------------------ | :-------- | :----------------------------------------------------------------- |
| `stockfish-19-lite-single.js`   | 28,360    | `2ecba87750dc4dbd47085c1975610980f0cedba87ebab2e47a91f43ba5c3404c` |
| `stockfish-19-lite-single.wasm` | 1,845,971 | `ee4f115bdb2d32cadf96cada104a05b5ec257d7ad6f57582190b49bc71f096de` |
| `Copying.txt`                   | 35,821    | `0b383d5a63da644f628d99c33976ea6487ed89aaa59f0b3257992deac1171e6b` |

`src/test/stockfishVendor.test.ts` checks these values, so a changed engine file fails CI.

## Updating

1. `npm pack stockfish@<version>` in an empty folder.
2. Update the version and integrity in `scripts/vendor_stockfish.mjs` and this file, after checking the integrity against `npm view stockfish@<version> dist.integrity`.
3. `node scripts/vendor_stockfish.mjs <path/to/stockfish-<version>.tgz>` from the repository root. It makes no network request, checks the tarball's integrity, copies the files and prints their SHA-256 values.
4. Update the table above and `src/test/stockfishVendor.test.ts`.
5. If the script name changes, update the worker path. The `.js` finds its `.wasm` by replacing `.js` with `.wasm` in its own URL, so the two names must match.
6. Check the Elo pick-depth formula (`eloPickDepth` in `src/features/engine/difficulty.ts`) against the new version's `src/search.h`, and run CHK-01 of `docs/testing/test_cases_catalog_P13_S37.md`.
