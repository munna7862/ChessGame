# Phase 14 · Sprint 06: Release v1.5.0

**Status:** Approved by the owner on 2026-12-22 with [Phase 14](../phases/14-phase-android-app.md). Decisions 1 and 2, same day: GitHub Releases first, and the GPL-3.0 licence.

## Sprint Objective

One tag builds the Windows installers and a signed Android APK from the same commit and publishes them together. Everything up to that tag is ready; the key, the phone checks and the tag are the owner's.

## Current State (verified on Sprint 5's branch)

- `release.yml` builds and publishes only the Windows installers. The Android build shape for a release exists since Sprint 1, signed with the public test key.
- The repository is public without a licence, while the app includes Stockfish under GPL-3.0. The Windows installer's metadata says "All rights reserved".
- Nothing in the app shows Stockfish's licence or where its source is.
- `docs/security-model.md` says `Cargo.lock` is committed, but `.gitignore` leaves it out, so two builds of one commit can hold different crates.
- The npm packages, the Rust crates and the standard chess pieces in the app ask for their notices to go with it, and none do.

## Scope

1. **Version 1.5.0** in every place that carries it.
2. **Licence:** `LICENSE` (GPL-3.0), the package manifests, the installer's metadata and the README. About shows the licence, both source addresses, that there is no warranty, and the notices of the other software, on Windows too, without a network.
3. **`release.yml` builds, signs, checks and publishes the APK.** It stops in its first minute when the key is missing, and before publishing when the APK carries any key but the owner's. A dry run needs no key.
4. **`create_release_key.ps1`** makes the owner's key on the owner's computer.
5. **Documents:** changelog, release notes with Android's "unknown app" steps, README, and the signing and release steps in the Android packaging guide.

## Out of Scope

- Making or holding the key, setting GitHub secrets, pushing the tag: the owner's
- Google Play (Sprint 7, optional); signing the Windows installers

## Protected Files Changed

`package.json`, `package-lock.json`, `src-tauri/Cargo.toml` and `src-tauri/tauri.conf.json`: version, licence and copyright fields only. `.github/workflows/release.yml`, as the phase plan names. No dependency, capability or content security policy changes. `src-tauri/Cargo.lock` is committed as it resolves today, which is what CI built with.

## Expected Files

- New: `LICENSE`, `src-tauri/Cargo.lock`, `public/licences/third-party.txt`, `scripts/third_party_notices.mjs`, `scripts/android/create_release_key.ps1`, `src/components/Licences.tsx`
- Later, from the owner's key: `android/release-certificate.sha256`, one line that is public

## Acceptance Criteria

**Merge gate:**

- [ ] A dry run of `release.yml` on the branch builds both Windows installers and the APK.
- [ ] A key made by the script in Windows PowerShell signs an APK that the check accepts, and an APK with another key is refused.
- [ ] About shows both licences' texts in the built app without a network, on a phone and on Windows.
- [ ] Independent review done, findings fixed, all gates green.

**Before the tag (owner):**

- [ ] The key exists in two safe places, both secrets are in the GitHub environment `android-release`, which only `main` and `v*` tags may use, and `android/release-certificate.sha256` is merged.
- [ ] CHK-P14-01 to -05 are recorded, or the owner has said to release without the missing ones.
- [ ] A dry run on `main` passes with the owner's key.

**After the tag:** the owner installs the published APK and plays a game. A later build installs over it and keeps the games: the emulator test installs the app over itself on every pull request.

## Effort

1 to 2 hours for us, 45 minutes for the owner.
