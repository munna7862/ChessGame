# Windows Tauri version alignment

Scope: P11-S02 packaging regression on Phase 12. PR #71 exact workflow 48922394551 failed installer packaging: Rust Tauri 2.13.0 vs npm API 2.11.1. Frontend and E2E jobs succeeded. This is an isolated dependency alignment, coordinated in issue #69.

- Set the npm API and CLI to the official available 2.13.0 releases and update the npm lockfile.
- Restrict the Rust runtime to the corresponding 2.13 minor series, without modifying native capabilities, signing, artifacts/release workflows, or UI.
- Verify the package versions, web typecheck/build, and the actual hosted Windows packaging step. A successful Linux build is not a Windows installer result.
