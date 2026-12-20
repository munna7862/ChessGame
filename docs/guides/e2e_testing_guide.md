# Playwright & E2E Testing Guide

**Document Version:** 1.0.0  
**Target:** Tier 5 E2E Webview & Browser Automation  
**Applies To:** Developers, SDETs, CI/CD Pipelines

---

## 1. Overview

ChessForge employs **Playwright** for Tier 5 End-to-End (E2E) UI testing to validate the full application presentation layer in a real browser environment simulating the desktop webview (WebView2 on Windows).

### Architecture Integration

```
Playwright Runner (Chromium / Webview)
       │
       ▼ (HTTP / WebServer)
Vite Dev Server (localhost:1420)
       │
       ▼
React 19 Presentation Layer ──► Decoupled Domain
```

---

## 2. Test Scripts & Execution Commands

| Command                                         | Purpose                              | When to Use                                    |
| :---------------------------------------------- | :----------------------------------- | :--------------------------------------------- |
| `npm run test:e2e`                              | Runs all E2E test suites headlessly  | Local pre-commit verification & CI pipelines   |
| `npm run test:e2e:ui`                           | Opens interactive Playwright UI mode | Interactive test debugging & step-through      |
| `npm run test:e2e:report`                       | Serves the HTML test report          | Inspecting detailed pass/fail traces & metrics |
| `npx playwright test --debug`                   | Opens Playwright Inspector           | Stepping through test locators line-by-line    |
| `npx playwright show-trace <path-to-trace.zip>` | Opens trace analyzer                 | Forensic analysis of recorded failure traces   |

---

## 3. Configuration & Startup Strategy

The configuration is centrally managed in `playwright.config.ts`:

- **Automatic WebServer:** Playwright automatically checks if `http://localhost:1420` is running. If not, it executes `npm run dev` and waits for port readiness before starting tests.
- **Port Reuse:** In local environments (`reuseExistingServer: !process.env.CI`), Playwright attaches to an existing dev server to optimize test startup latency.
- **Strict Timeouts:** Global test timeout is bounded to 30 seconds; locator expect timeout is 5 seconds.
- **Browser Scope:** Targets Chromium (matching Windows WebView2 / Chromium engine).

---

## 4. Failure Artifacts & Diagnostic Collection

To prevent transient failure ambiguity, Playwright is configured with automated diagnostic artifact retention:

1. **Screenshots (`screenshot: 'only-on-failure'`):** High-resolution PNG captures of the window state at the exact moment of failure.
2. **Trace Archives (`trace: 'retain-on-failure'`):** Complete DOM snapshots, console logs, network traffic, and action timelines recorded into `test-results/`.
3. **Video Recording (`video: 'retain-on-failure'`):** Frame-by-frame webm video recording of the failing test session.
4. **HTML Report (`reporter: 'html'`):** Self-contained interactive report generated in `playwright-report/`.

### Inspecting Failure Diagnostics

```bash
# View the HTML test summary report
npm run test:e2e:report

# Inspect an individual failure trace file
npx playwright show-trace test-results/<test-name>/trace.zip
```

---

## 5. Authoring New E2E Tests

1. Place all E2E spec files under `tests/e2e/` with the `.spec.ts` suffix.
2. Always import test identifiers from `tests/e2e/helpers/test-constants.ts` or follow the `docs/testing/e2e_identifiers_policy.md` convention.
3. Locate elements using `page.getByTestId(...)` or `page.getByRole(...)`. Never bind locators to dynamic CSS styling classes.
4. Keep tests independent and idempotent — use `test.beforeEach` to navigate to the initial application state.

---

## 6. Layout Guards and Screenshot Tests (P13-S35)

Two kinds of tests guard the layout.

### 6.1 Layout guards

[`tests/e2e/layout-guards.spec.ts`](../../tests/e2e/layout-guards.spec.ts) measures the page instead of comparing pictures, so it needs no reference images and runs with `npm run test:e2e` on any machine. At six window sizes it checks that:

- the page fits the window and does not scroll when a move is played or the history is stepped through;
- the header, playback bar, player panels, board and newest move stay in view;
- each dialog opens at its top with every control reachable;
- player panels stay one line high with nothing drawn outside them;
- nothing scrolls sideways.

Long games come from [`tests/e2e/helpers/layoutFixtures.ts`](../../tests/e2e/helpers/layoutFixtures.ts), which writes a saved game to `localStorage` before the app loads. A restored Computer vs Computer game starts paused, so no test waits for the engine.

### 6.2 Screenshot comparison tests

[`tests/e2e/visual/app.visual.ts`](../../tests/e2e/visual/app.visual.ts) compares 15 screens with reference images in `tests/e2e/visual/__screenshots__/`. It has its own config, [`playwright.visual.config.ts`](../../playwright.visual.config.ts), so `npm run test:e2e` and `npx playwright test` never run it.

| Command                      | Purpose                                                 |
| :--------------------------- | :------------------------------------------------------ |
| `npm run test:visual`        | Compares the screens with the reference images          |
| `npm run test:visual:update` | Retakes the images that changed (in the container only) |

- **Linux only.** The app uses the system's fonts, so the images are only comparable on the machine image they were taken on: the official Playwright container `mcr.microsoft.com/playwright:v1.62.1-noble`. Its version must match `@playwright/test` in `package.json`. On Windows or macOS the comparison reports differences that are not real.
- **Repeatable screens.** Each screen starts from a fixed saved game or the start position, with no engine search running. The date is fixed to 20 December 2026, the time zone is UTC, motion is reduced, animations and the text caret are off, and the version badge and toasts are hidden (`tests/e2e/visual/screenshot.css`).
- **Updating the images.** When a change to the UI is intended, run the **Update Visual Baselines** workflow on the branch from the Actions tab, or add the label `update-visual-baselines` to its pull request. The workflow retakes the images in the container and commits them to that branch, never to `main`; review the images in the pull request like any other change. Its commit does not start CI by itself: push again, or run CI on the branch.
- **Running in the container yourself** (Docker, from the repository root):

```bash
docker run --rm -v "$PWD":/work -w /work mcr.microsoft.com/playwright:v1.62.1-noble bash -c "npm ci && npm run test:visual"
```
