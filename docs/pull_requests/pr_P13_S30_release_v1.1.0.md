# Pull Request: Phase 13 · Sprint 30 — Release v1.1.0

**Branch:** `claude/release-v1.1.0` → `main`  
**Phase / Sprint:** Phase 13 · Sprint 30  
**Catalog Reference:** [test_cases_catalog_P13_S30.md](docs/testing/test_cases_catalog_P13_S30.md)  
**Coordination:** claimed in #69 (Claim 34)

---

## Summary

Before: every manifest, the header badge and the release notes said v1.0.0, though 40 changes have merged since (#65 to #104).

After: ChessForge is version 1.1.0 everywhere (npm, lockfile, Tauri, Cargo, header, About), `CHANGELOG.md` has a `[1.1.0]` entry, and `RELEASE_NOTES.md` opens with the v1.1.0 notes that the release workflow publishes as the release body.

How: version-only edits, authorized in the sprint plan for the protected files; new tests check the extracted release body. No feature, dependency, tooling, capability, CSP or workflow change. The tag `v1.1.0` is pushed only after this merges and the owner approves the public release text.

---

## Automated Verification & Quality Gates (local)

- `npm run format:check`: PASS
- `npm run lint`: PASS
- `npm run typecheck` and `tsc -p tsconfig.e2e.json`: PASS
- `npm test`: PASS (191 files, 1,391 tests)
- `npm run build`: PASS
- `node scripts/extract_release_notes.mjs --tag v1.1.0`: only the 1.1.0 section
- `npm run test:e2e`: runs in CI
