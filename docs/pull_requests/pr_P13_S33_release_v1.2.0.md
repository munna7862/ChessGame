# Pull Request: Phase 13 · Sprint 33 — Release v1.2.0

**Branch:** `claude/youthful-wright-27iijc` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 33  
**Plan:** [P13-S33-release-v1.2.0.md](../../planning/sprints/P13-S33-release-v1.2.0.md)  
**Catalog Reference:** [test_cases_catalog_P13_S33.md](../testing/test_cases_catalog_P13_S33.md)  
**Pull Request:** #109 (https://github.com/munna7862/ChessGame/pull/109)  
**Coordination:** claimed in #69 (Claim 37)

---

## Summary

Before: every manifest, the header badge and the release notes said v1.1.0, though Computer vs Computer (#106), the Endgame Trainer (#108) and five bug fixes have merged since. `README.md` still named v1.0.0.

After: ChessForge is version 1.2.0 everywhere (npm, lockfile, Tauri, Cargo, header, About). `CHANGELOG.md` has a `[1.2.0]` entry, and `RELEASE_NOTES.md` opens with the v1.2.0 notes that the release workflow publishes as the release body. `README.md` names v1.2.0, links the latest release and lists the new mode and the trainer. Sprint 32's PR record now records its CI and merge.

How: version-only edits to the protected files, on the owner's go-ahead (recorded in the sprint plan); new tests check the extracted release bodies. No feature, dependency, tooling, capability, CSP or workflow change.

After merge: once the owner approves the public release text, the owner pushes the annotated tag `v1.2.0` on main, which runs `release.yml`. The installers stay unsigned, as before.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS (0 errors, 0 warnings)
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS (196 files, 1,433 tests; 3 new: `TC-P13S33-01` to `-03`)
- `npm run build`: PASS
- `cargo metadata`: the crate version is 1.2.0
- `node scripts/extract_release_notes.mjs --file RELEASE_NOTES.md --tag v1.2.0`: only the 1.2.0 section
- Before the notes were added, `TC-P13S33-01` and `-02` failed and `-03` passed.
- Playwright, run locally with the container's preinstalled Chromium: `app-launch.spec.ts` PASS. Full suite: 132 of 134 pass; `accessibility.spec.ts` TC-KBD-04 and TC-KBD-06 fail on `main` too with this browser, as in Sprints 31 and 32. CI is the E2E gate.

## Security & Desktop Safety

Version fields only. No capability, CSP, Tauri permission, dependency or workflow change.

## Definition of Done

- [x] Scope complete, as planned
- [x] Unit and integration tests green, no skips
- [x] Typecheck and lint clean
- [x] Security: no native or permission change
- [x] PO review of the changelog and release notes
- [x] Conventional commits on the branch
- [x] CI green on the final head (`a7f1a8b`); merged by the owner as `32100c9` on 2026-12-19
- [x] Owner pushed tag `v1.2.0`; the release workflow passed and published v1.2.0 on 2026-12-19 with the setup `.exe`, the `.msi` and `checksums.txt` (checksums verified)
