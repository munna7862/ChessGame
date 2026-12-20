# Pull Request: Phase 13 · Sprint 36 — Release v1.3.0

**Branch:** `claude/youthful-wright-27iijc` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 36  
**Plan:** [P13-S36-release-v1.3.0.md](../../planning/sprints/P13-S36-release-v1.3.0.md)  
**Catalog Reference:** [test_cases_catalog_P13_S36.md](../testing/test_cases_catalog_P13_S36.md)  
**Pull Request:** #112 (https://github.com/munna7862/ChessGame/pull/112)  
**Coordination:** claimed in #69 (Claim 40)

---

## Summary

Before: every manifest, the header badge and the release notes said v1.2.0, though Puzzles (#110) and the layout fixes (#111) have merged since.

After: ChessForge is version 1.3.0 everywhere (npm, lockfile, Tauri, Cargo, header, About). `CHANGELOG.md` has a `[1.3.0]` entry, and `RELEASE_NOTES.md` opens with the v1.3.0 notes that the release workflow publishes as the release body. `README.md` names v1.3.0. Sprint 35's PR record now records its CI and merge.

How: version-only edits to the protected files, on the owner's go-ahead (recorded in the sprint plan); new tests check the extracted release bodies. No feature, dependency, tooling, capability, CSP or workflow change. The reference screenshots are unchanged: the screenshot tests hide the version badge.

After merge: once the owner approves the public release text, the owner pushes the annotated tag `v1.3.0` on main, which runs `release.yml`. The installers stay unsigned, as before.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS (0 errors, 0 warnings)
- `npm run typecheck`: PASS
- `npm test`: PASS (205 files, 1,510 tests; 3 new: `TC-P13S36-01` to `-03`)
- `npm run build`: PASS
- `cargo metadata`: the crate version is 1.3.0
- `node scripts/extract_release_notes.mjs --file RELEASE_NOTES.md --tag v1.3.0`: only the 1.3.0 section
- Before the notes were added, `TC-P13S36-01` and `-02` failed and `-03` passed.
- Playwright, run locally with the container's preinstalled Chromium: `app-launch.spec.ts` 5 of 5 pass, including the v1.3.0 badge. CI runs the full E2E suite and the screenshot tests.

## Security & Desktop Safety

Version fields only. No capability, CSP, Tauri permission, dependency or workflow change.

## Definition of Done

- [x] Scope complete, as planned
- [x] Unit and integration tests green, no skips
- [x] Typecheck and lint clean
- [x] Security: no native or permission change
- [x] PO review of the changelog and release notes
- [x] Conventional commits on the branch
- [x] CI green on the final head (`474ff79`); merged by the owner as `549d358` on 2026-12-20
- [x] Owner pushed tag `v1.3.0`; the release workflow passed and published v1.3.0 on 2026-12-20 with the setup `.exe`, the `.msi` and `checksums.txt` (checksums verified, MSI product version 1.3.0, release text identical to the notes)
