# GitHub Actions CI Workflow Guide

## 1. Overview & Architecture

ChessForge utilizes GitHub Actions for continuous integration (CI) to guarantee that every Pull Request and commit on `main` is deterministically tested, linted, typechecked, and verified across both web/browser and native Windows desktop compilation targets.

```mermaid
graph TD
    subgraph Trigger ["CI Workflow Triggers"]
        PR["Pull Request to main"]
        Push["Push to main"]
        Dispatch["workflow_dispatch (Manual)"]
    end

    subgraph Pipeline ["GitHub Actions Pipeline (.github/workflows/ci.yml)"]
        Job1["Job 1: frontend-checks (ubuntu-latest)<br/>• npm ci<br/>• Prettier format:check<br/>• ESLint lint<br/>• TypeScript typecheck<br/>• Vitest unit & invariant tests<br/>• Vite production build"]
        Job2["Job 2: e2e-tests (ubuntu-latest)<br/>• npm ci<br/>• Playwright Chromium setup<br/>• E2E smoke tests<br/>• Upload failure artifacts (if failure)"]
        Job4["Job 3: visual-tests (Playwright container v1.62.1-noble)<br/>• npm ci<br/>• Screenshot comparisons<br/>• Upload differences (if failure)"]
        Job3["Job 4: desktop-windows-build (windows-latest)<br/>• npm ci<br/>• Rust toolchain setup<br/>• npm run build<br/>• cargo test<br/>• cargo clippy (-D warnings)<br/>• cargo check --release"]
    end

    PR --> Job1
    PR --> Job2
    PR --> Job3
    PR --> Job4
    Push --> Job1
    Push --> Job2
    Push --> Job3
    Push --> Job4
    Dispatch --> Job1
    Dispatch --> Job2
    Dispatch --> Job3
    Dispatch --> Job4
```

---

## 2. CI Jobs Breakdown

### 2.1 Job 1: `frontend-checks`

- **Environment:** `ubuntu-latest` (fast Linux VM)
- **Node Version:** `22.x` (LTS) with npm caching
- **Execution Steps:**
  1. `actions/checkout@v4`: Shallow clone of the repository.
  2. `actions/setup-node@v4`: Setup Node.js runtime and cache `~/.npm`.
  3. `npm ci`: Deterministic dependency installation based strictly on `package-lock.json`.
  4. `npm run format:check`: Verifies code formatting with Prettier.
  5. `npm run lint`: Executes ESLint across all TypeScript and React components.
  6. `npm run typecheck`: Runs `tsc --noEmit` under `strict: true`.
  7. `npm run test`: Executes all Vitest unit, component, and property-based test suites.
  8. `npm run build`: Compiles production frontend bundle to `dist/`.

### 2.2 Job 2: `e2e-tests`

- **Environment:** `ubuntu-latest`
- **Execution Steps:**
  1. `actions/checkout@v4` & `actions/setup-node@v4` (cached).
  2. `npm ci`: Deterministic dependency installation.
  3. `npx playwright install --with-deps chromium`: Installs headless Chromium browser binaries and OS dependencies.
  4. `npm run test:e2e`: Runs all Playwright E2E smoke tests against Vite local webServer (`localhost:1420`).
  5. **Failure Diagnostic Upload:** If any test fails (`if: failure()`), `actions/upload-artifact@v4` uploads `playwright-report/` and `test-results/` (traces, screenshots, video replays) with a 7-day retention period.

### 2.3 Job 3: `visual-tests`

- **Environment:** `ubuntu-latest`, inside the container `mcr.microsoft.com/playwright:v1.62.1-noble`, which brings the browsers and fonts the reference images were taken with.
- **Execution Steps:**
  1. `actions/checkout@v4` & `actions/setup-node@v4` (cached), then `npm ci`.
  2. `npm run test:visual`: compares 15 screens with the reference images in `tests/e2e/visual/__screenshots__/`.
  3. **Failure Diagnostic Upload:** on failure, uploads `playwright-report/visual/` and `test-results/visual/` (expected, actual and difference images) as `visual-differences` for 7 days.
- **Reference images:** the separate workflow `visual-baselines.yml` (**Update Visual Baselines**) retakes them, from the Actions tab on a branch or when a pull request from this repository gets the label `update-visual-baselines`. Its first job takes the screenshots with read-only access; its second job, the only one that can write, runs none of the branch's code, checks that the branch has not moved, commits only PNG files and refuses `main`. One run at a time per branch; a run started by any other label is skipped and never cancels one in progress. See the [E2E testing guide](e2e_testing_guide.md#62-screenshot-comparison-tests).

### 2.4 Job 4: `desktop-windows-build`

- **Environment:** `windows-latest` (Native Windows runner)
- **Execution Steps:**
  1. `actions/checkout@v4` & `actions/setup-node@v4` (cached).
  2. `actions-rust-lang/setup-rust-toolchain@v1`: Installs stable Rust toolchain with `clippy` component and cargo caching.
  3. `npm ci`: Installs frontend dependencies.
  4. `npm run build`: Generates frontend bundle required by Tauri.
  5. `cargo test --manifest-path src-tauri/Cargo.toml`: Executes Rust unit and integration tests.
  6. `cargo clippy --manifest-path src-tauri/Cargo.toml -- -D warnings`: Enforces strict zero-warning Rust linting.
  7. `cargo check --manifest-path src-tauri/Cargo.toml --release`: Validates release compilation of the native Tauri Windows desktop backend.

### 2.5 The Android workflow (`android.yml`)

A separate workflow with read-only access and no secrets, on Node.js 24 because Capacitor's tool needs it:

- **Build and check the APKs:** the test app and a release-shaped app, then `scripts/android/check_apk.sh` on each. The test app is kept for 30 days as `ChessForge-Test`.
- **Play a move on an emulator:** `scripts/android/smoke.mjs` on each APK with the network off. Screenshots and the phone's log are kept for 14 days as `android-report-test` and `android-report-release`.

See the [Android packaging guide](../release/android_packaging_guide.md).

---

## 3. Security & Supply Chain Hardening

- **Principle of Least Privilege:** Top-level permissions are strictly declared as `permissions: contents: read`. The baseline CI workflow has zero write permissions to the repository. The only job with `contents: write` is the commit job of `visual-baselines.yml`, which runs no code from the branch.
- **Action Pinning:** All third-party GitHub Actions are pinned to official major versions:
  - `actions/checkout@v4`
  - `actions/setup-node@v4`
  - `actions-rust-lang/setup-rust-toolchain@v1`
  - `actions/upload-artifact@v4`
  - `actions/download-artifact@v4` (`visual-baselines.yml`)
- **Pinned Test Container:** the visual tests run in `mcr.microsoft.com/playwright:v1.62.1-noble`, matching the installed `@playwright/test` version.
- **Zero Secret Dependency:** The baseline CI pipeline executes without requiring any repository secrets, API tokens, or signing certificates.
- **Concurrency Management:** Redundant runs on outdated pull request commits are automatically cancelled using `concurrency` with `cancel-in-progress: true`.

---

## 4. Local Reproduction & Verification

Developers can run the full local validation sequence prior to pushing:

```powershell
# 1. Format & Lint
npm run format:check
npm run lint

# 2. Typecheck & Tests
npm run typecheck
npm run test

# 3. Frontend Bundle Build
npm run build

# 4. E2E Tests
npm run test:e2e

# 5. Rust / Tauri Verification (when Rust toolchain is installed)
cargo test --manifest-path src-tauri/Cargo.toml
cargo clippy --manifest-path src-tauri/Cargo.toml -- -D warnings
```
