# Pull Request: Phase 13 · Sprint 40 — Release v1.4.0

**Branch:** `claude/p13-s40-release-v1.4.0` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 40  
**Plan:** [P13-S40-release-v1.4.0.md](../../planning/sprints/P13-S40-release-v1.4.0.md) (merged in #117)  
**Catalog Reference:** [test_cases_catalog_P13_S40.md](../testing/test_cases_catalog_P13_S40.md)  
**Coordination:** #69

---

## Summary

- `1.4.0` in `package.json`, `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, the header badge and the About dialog. Version fields only, as authorized by the merged plan; no dependency, tooling, capability, CSP or workflow change.
- `CHANGELOG.md` `[1.4.0]` (Added, Changed, Fixed) and the v1.4.0 section of `RELEASE_NOTES.md`, written from the PR records of Sprints 37 to 39. `README.md` names v1.4.0.
- `src/test/releaseV140.test.ts` (TC-P13S40-01 to -03); the version tests and the launch smoke test expect 1.4.0.
- Sprints 37 to 39 closed out in their PR records.

**Owner decisions** (each the plan's recommendation): version 1.4.0; CHK-40-01 before the tag; measured engine memory in the notes; a note on the Levels 1 to 3 retune.

**Wording note:** the plan called 116 to 141 MB the engine's own memory. Those figures are for the whole Node.js process running the engine (an empty Node.js process is 41 MB), and Stockfish 10's 94 to 102 MB were measured the same way. The notes say "a process running it", which is what was measured.

## CHK-40-01 (the owner's, before the tag)

To be filled in by the owner on Windows, in a profile that can be thrown away, after this PR merges:

| Item                                                              | Result |
| :---------------------------------------------------------------- | :----- |
| Commit SHA built (`main`)                                         |        |
| Installer type (`.exe` or `.msi`)                                 |        |
| v1.3.0 unfinished game resumes after the upgrade                  |        |
| v1.3.0 non-default level shown in Settings › Engine after upgrade |        |
| A game against an Elo gets legal replies                          |        |
| A game against Level 1 or 2 gets legal replies                    |        |
| A hint shows                                                      |        |
| A finished game is in the library and reopens                     |        |
| Memory in Task Manager                                            |        |

The tag `v1.4.0` goes on that exact SHA. Any change to `main` after the check means a new check.

## Review log

In `task.md`.

## Definition of Done

- [x] Scope complete
- [ ] CI green, including E2E and screenshots
- [ ] Kira's review and own review rounds
- [ ] CHK-40-01 by the owner, then the tag (the owner's)
