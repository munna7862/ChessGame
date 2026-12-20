# Phase 13 · Sprint 40: Release v1.4.0

## Sprint Objective

Prepare ChessForge v1.4.0 for publication: one version across every manifest, a changelog entry and release notes for everything merged since v1.3.0 (#114, #115 and #116), so the tag `v1.4.0` runs `release.yml` and publishes the right notes. Before the tag, the owner plays the installed Windows build once, since no one has played an installed build since Stockfish 19 replaced Stockfish 10.

## Origin

Release chosen by the owner on 2026-12-20 ("Plan the v1.4.0 release"), after Sprint 39 (Game Library) merged as #116 (`ff3cba4`) with CI green on its final head (`4a93fa0`) and on `main`. No new features.

## Authorization of Protected Files

This plan asks for the same authorization as v1.1.0, v1.2.0 and v1.3.0: a version-only change to the Tier 1 files `package.json` and `package-lock.json` (the root `version` fields), the Tier 2 file `src-tauri/tauri.conf.json` (`version` only), and `src-tauri/Cargo.toml` (`version` only). No dependency, tooling, capability, CSP or workflow change. The owner's merge of this plan is that authorization for Sprint 40's build.

## Version

`1.4.0`: a minor release under Semantic Versioning. It adds features without breaking saved data: a v1.3.0 save loads unchanged (`elo`, `hintsUsed` and `imported` are optional fields; the stored engine strength is seeded from the v1.3.0 difficulty key; the game library is a new key).

## Changes Since v1.3.0

- #114 (P13-S37): Stockfish 19 Lite (WASM) replaces Stockfish 10. Opponents by Elo (1350 to 3150, Stockfish's own scale) beside the eight levels, in New Game and Settings › Engine, with one stored default. Levels 1 to 3 were retuned so they play about as well as in v1.3.0 (Level 1 mixes in 6% random legal moves; Stockfish 19 has nothing below Skill 0). Fixes: a search of a mated or stalemated side no longer hangs; New Game no longer leaves the evaluation bar "analysing".
- #115 (P13-S38): Move hints: a Hint button and the H key, a dashed arrow and a hint card with a short explanation, Settings › Gameplay switches, and hints counted per game in the result dialog.
- #116 (P13-S39): Game library: finished games are saved locally (up to 500 games and 1.5 million characters; starred games are never removed), with filters, sort, star, delete, reopen for review with a banner, PGN export of one game or all matches, Ctrl+L, and a damaged library kept until the user agrees.
- #113 (plans) changed no app code.

## Owner Decisions

Each lists the recommended answer first. Sprint 40 takes the recommendation unless the owner says otherwise when merging this plan.

1. **Version:** `1.4.0` (recommended), or `2.0.0` because the engine changed. A major version is not needed: no save, setting or file format breaks.
2. **Windows play check (CHK-40-01) before the tag** (recommended; the alternative, tagging first and checking after, risks publishing an installer no one has played). On `main` after the Sprint 40 merge, the owner records the full commit SHA, runs `npm run tauri:build` there (CI's Windows job builds the installers but does not keep them), and checks, in a Windows user profile that can be thrown away:
   - **Upgrade:** with the installed v1.3.0 build, start a game, play a few moves and leave it unfinished, and set a level other than the default in Settings › Engine. Install the v1.4.0 build over it with the same installer type (`.exe` or `.msi`). The unfinished game is offered and resumes as it was, and Settings › Engine shows the same level.
   - **New play:** one game against an Elo and one against Level 1 or 2 get legal replies; a hint shows; a finished game appears in the library and reopens.
   - **Memory:** the app's memory in Task Manager, noted.
   - **Record:** the SHA, the installer type and the results go in the Sprint 40 PR record. The owner tags exactly that SHA. If anything merges to `main` after the check, or a fix is needed, the check runs again on the new SHA before the tag (Kira's review of #117).
3. **Memory note:** release notes state measured figures rather than a promise (recommended): the Stockfish 19 engine uses about 116 to 141 MB on its own (Node.js, CHK-03 of Sprint 37), more than Stockfish 10's 94 to 102 MB. The v1.0.0 notes' "< 150 MB" figure is not repeated.
4. **Levels note:** release notes say Levels 1 to 3 were retuned to play about as before and that Level 1 sometimes plays a random move (recommended), so a player who notices it knows it is on purpose.

## Scope

1. `1.4.0` in `package.json`, `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, the header badge and the About dialog's default.
2. `CHANGELOG.md` `[1.4.0]` entry (Added, Changed, Fixed) and a `# ChessForge v1.4.0 Release Notes` section at the top of `RELEASE_NOTES.md`, which `scripts/extract_release_notes.mjs` turns into the release body. The notes include Installing (unsigned, SmartScreen), the GPL-3.0 licence of the bundled Stockfish 19 (`docs/engine/stockfish_vendor.md`), and Known Limitations (single-threaded engine with a fixed hash; the library is kept in the app's local storage with its other saved data, so it stays on that computer and has no separate backup; Elo is Stockfish's scale, not FIDE or online ratings).
3. Version tests and the launch E2E updated; new `src/test/releaseV140.test.ts`: the release body for `v1.4.0` holds only the new notes, and the v1.3.0, v1.2.0, v1.1.0 and v1.0.0 bodies are unchanged.
4. `README.md` status names v1.4.0 and lists the three features.
5. Sprints 37 to 39 closed out: their PR records tick CI green, the reviews and the merges; CHK-05 of Sprint 37 points to CHK-40-01.
6. The reference screenshots need no update: the screenshot tests hide the version badge, and the About dialog is not among the screens.
7. **Stop before the tag.** After the PR is green and merged, CHK-40-01 is the owner's. Only after it passes and the owner approves the public text does the owner push the annotated tag `v1.4.0` on the commit CHK-40-01 recorded, which runs the release workflow. The installers stay unsigned, as before.

## Out of Scope

- Any feature or behaviour change; a bug found in CHK-40-01 gets its own fix PR before the tag.
- Signing the installers.
- Pushing the tag or publishing the release (the owner's step).

## Expected Files

- `package.json`, `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`
- `src/components/Header.tsx`, `src/components/AboutModal.tsx`
- `CHANGELOG.md`, `RELEASE_NOTES.md`, `README.md`
- `src/test/releaseVersioning.test.ts`, `src/test/windowsPackaging.test.ts`, `src/test/releaseBaselineValidation.test.ts`, `src/test/releaseCandidateValidation.test.ts`, `src/App.test.tsx`, `src/test/releaseV140.test.ts` (new), `tests/e2e/app-launch.spec.ts`
- `docs/testing/test_cases_catalog_P13_S40.md`, `docs/pull_requests/pr_P13_S40_release_v1.4.0.md`, `docs/pull_requests/pr_P13_S37_stockfish_19_elo.md`, `docs/pull_requests/pr_P13_S38_move_hints.md`, `docs/pull_requests/pr_P13_S39_game_library.md`, `task.md`

## Acceptance Criteria

- [ ] Every manifest, the header and the About dialog say 1.4.0.
- [ ] The extracted release body for `v1.4.0` is the 1.4.0 section only; the v1.3.0, v1.2.0, v1.1.0 and v1.0.0 bodies are unchanged.
- [ ] The notes name the three features, the Levels 1 to 3 retune, the measured engine memory and the Stockfish licence, and claim nothing the sprints did not ship.
- [ ] All gates green: format, lint, typecheck, `npm test`, Playwright E2E, screenshot tests, build, Windows Tauri compilation.
- [ ] Kira's review on #69 and two own review rounds, logged in `task.md`.
- [ ] CHK-40-01 passed by the owner before the tag, upgrade from v1.3.0 included, with the tested SHA and installer type recorded; the tag is on that SHA.

## Execution Prompt

Follow `AGENTS.md`. Work on a `claude/...` branch, never `main`; no force-push; PR starts as a draft. Change only the files above, versions only in the protected files. Write the notes from the merged PR records of Sprints 37 to 39, not from memory. Run every gate locally that runs here, and the rest in CI. Do not push a tag or publish a release.
